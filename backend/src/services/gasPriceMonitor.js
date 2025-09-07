const axios = require('axios');
const { logger } = require('../utils/logger');
const { redisClient } = require('../database/redis');

class GasPriceMonitor {
  constructor() {
    this.gasPriceSources = [
      'https://api.etherscan.io/api?module=gastracker&action=gasoracle&apikey=YourApiKeyToken',
      'https://ethgasstation.info/api/ethgasAPI.json',
      'https://api.blocknative.com/gasprice'
    ];
    this.currentGasPrice = 20; // Default to 20 gwei
    this.gasPriceHistory = [];
  }

  async initialize() {
    try {
      // Load initial gas price
      await this.updateGasPrices();
      logger.info('GasPriceMonitor initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize GasPriceMonitor:', error);
      throw error;
    }
  }

  async updateGasPrices() {
    try {
      let gasPrice = null;
      
      // Try multiple sources
      for (const source of this.gasPriceSources) {
        try {
          gasPrice = await this.fetchGasPriceFromSource(source);
          if (gasPrice) break;
        } catch (error) {
          logger.warn(`Failed to fetch gas price from ${source}:`, error.message);
        }
      }

      if (!gasPrice) {
        logger.warn('All gas price sources failed, using cached value');
        const cached = await redisClient.get('valida:gas:current');
        gasPrice = cached ? parseInt(cached) : 20;
      }

      this.currentGasPrice = gasPrice;
      
      // Store current gas price
      await redisClient.setex('valida:gas:current', 300, gasPrice.toString());
      
      // Store in history
      const gasPriceData = {
        price: gasPrice,
        timestamp: new Date().toISOString(),
        source: 'aggregated'
      };
      
      this.gasPriceHistory.push(gasPriceData);
      
      // Keep only last 1000 entries
      if (this.gasPriceHistory.length > 1000) {
        this.gasPriceHistory = this.gasPriceHistory.slice(-1000);
      }
      
      // Store history in Redis
      await redisClient.setex('valida:gas:history', 3600, JSON.stringify(this.gasPriceHistory));
      
      logger.debug(`Gas price updated: ${gasPrice} gwei`);
      return gasPrice;

    } catch (error) {
      logger.error('Failed to update gas prices:', error);
      throw error;
    }
  }

  async fetchGasPriceFromSource(source) {
    try {
      if (source.includes('etherscan')) {
        return await this.fetchFromEtherscan(source);
      } else if (source.includes('ethgasstation')) {
        return await this.fetchFromEthGasStation(source);
      } else if (source.includes('blocknative')) {
        return await this.fetchFromBlockNative(source);
      }
      return null;
    } catch (error) {
      logger.warn(`Failed to fetch from ${source}:`, error.message);
      return null;
    }
  }

  async fetchFromEtherscan(url) {
    const response = await axios.get(url, { timeout: 5000 });
    const data = response.data;
    
    if (data.status === '1' && data.result) {
      return parseInt(data.result.ProposeGasPrice);
    }
    return null;
  }

  async fetchFromEthGasStation(url) {
    const response = await axios.get(url, { timeout: 5000 });
    const data = response.data;
    
    if (data.fast) {
      return Math.round(data.fast / 10); // Convert to gwei
    }
    return null;
  }

  async fetchFromBlockNative(url) {
    const response = await axios.get(url, { 
      timeout: 5000,
      headers: {
        'Authorization': process.env.BLOCKNATIVE_API_KEY || 'test-key'
      }
    });
    const data = response.data;
    
    if (data.price) {
      return Math.round(data.price / 1e9); // Convert to gwei
    }
    return null;
  }

  async getCurrentGasPrices() {
    try {
      // Try to get from cache first
      const cached = await redisClient.get('valida:gas:current');
      if (cached) {
        this.currentGasPrice = parseInt(cached);
      }

      const history = this.gasPriceHistory;
      const prices = history.map(h => h.price);
      
      return {
        current: this.currentGasPrice,
        average: this.calculateAverage(prices),
        max: Math.max(...prices),
        min: Math.min(...prices),
        history: history.slice(-24) // Last 24 hours
      };
    } catch (error) {
      logger.error('Failed to get current gas prices:', error);
      return {
        current: this.currentGasPrice,
        average: this.currentGasPrice,
        max: this.currentGasPrice,
        min: this.currentGasPrice,
        history: []
      };
    }
  }

  async getGasPriceHistory(timeframe = '24h') {
    try {
      const hours = this.parseTimeframe(timeframe);
      const cutoffTime = new Date(Date.now() - (hours * 60 * 60 * 1000));
      
      const history = this.gasPriceHistory.filter(h => 
        new Date(h.timestamp) >= cutoffTime
      );
      
      return history;
    } catch (error) {
      logger.error('Failed to get gas price history:', error);
      return [];
    }
  }

  calculateAverage(prices) {
    if (prices.length === 0) return 0;
    return Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length);
  }

  parseTimeframe(timeframe) {
    const timeframes = {
      '1h': 1,
      '6h': 6,
      '24h': 24,
      '7d': 168,
      '30d': 720
    };
    return timeframes[timeframe] || 24;
  }

  async getGasPriceRecommendation() {
    try {
      const gasPrices = await this.getCurrentGasPrices();
      const current = gasPrices.current;
      
      let recommendation = 'normal';
      let message = 'Gas prices are normal';
      
      if (current > 100) {
        recommendation = 'high';
        message = 'Gas prices are very high, consider waiting';
      } else if (current > 50) {
        recommendation = 'medium';
        message = 'Gas prices are elevated';
      } else if (current < 10) {
        recommendation = 'low';
        message = 'Gas prices are low, good time to transact';
      }
      
      return {
        recommendation,
        message,
        currentPrice: current,
        averagePrice: gasPrices.average
      };
    } catch (error) {
      logger.error('Failed to get gas price recommendation:', error);
      return {
        recommendation: 'unknown',
        message: 'Unable to determine gas price recommendation',
        currentPrice: this.currentGasPrice,
        averagePrice: this.currentGasPrice
      };
    }
  }
}

module.exports = { GasPriceMonitor };
