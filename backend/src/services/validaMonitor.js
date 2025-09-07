const { ethers } = require('ethers');
const { logger } = require('../utils/logger');
const { redisClient } = require('../database/redis');
const { ValidaCoreABI } = require('../contracts/abis');

class ValidaMonitor {
  constructor() {
    this.provider = null;
    this.validaCore = null;
    this.contractAddress = process.env.VALIDA_CORE_ADDRESS;
    this.rpcUrl = process.env.RPC_URL;
  }

  async initialize() {
    try {
      // Initialize provider
      this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
      
      // Initialize contract
      this.validaCore = new ethers.Contract(
        this.contractAddress,
        ValidaCoreABI,
        this.provider
      );

      logger.info('ValidaMonitor initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize ValidaMonitor:', error);
      throw error;
    }
  }

  async updateSystemHealth() {
    try {
      // Get system health from contract
      const healthData = await this.validaCore.getSystemStatus();
      
      // Process health data
      const health = {
        activeValidators: healthData.health.activeValidators.toString(),
        totalStaked: ethers.formatEther(healthData.health.totalStaked),
        gasPrice: healthData.health.gasPrice.toString(),
        insuranceFundBalance: ethers.formatEther(healthData.health.insuranceFundBalance),
        isEmergencyMode: healthData.health.isEmergencyMode,
        healthScore: healthData.health.healthScore.toString(),
        lastUpdate: new Date(parseInt(healthData.health.lastUpdate) * 1000).toISOString(),
        maintenanceWindows: healthData.maintenanceWindows.toString(),
        totalSubsidies: ethers.formatEther(healthData.totalSubsidies),
        isHealthy: healthData.isHealthy
      };

      // Store in Redis
      await redisClient.setex('valida:system:health', 300, JSON.stringify(health));
      
      // Store historical data
      await this.storeHealthHistory(health);

      logger.debug('System health updated:', health);
      return health;

    } catch (error) {
      logger.error('Failed to update system health:', error);
      throw error;
    }
  }

  async getSystemHealth() {
    try {
      // Try to get from cache first
      const cached = await redisClient.get('valida:system:health');
      if (cached) {
        return JSON.parse(cached);
      }

      // If not cached, fetch from contract
      return await this.updateSystemHealth();
    } catch (error) {
      logger.error('Failed to get system health:', error);
      throw error;
    }
  }

  async getIncentiveMetrics() {
    try {
      const incentives = await this.validaCore.dynamicIncentives();
      const incentiveAddress = await incentives.getAddress();
      
      const incentiveContract = new ethers.Contract(
        incentiveAddress,
        require('../contracts/abis/DynamicIncentivesABI'),
        this.provider
      );

      const [healthScore, isEmergencyMode, avgGasPrice, insuranceFundRatio] = 
        await incentiveContract.getEconomicHealthMetrics();

      return {
        healthScore: healthScore.toString(),
        isEmergencyMode,
        avgGasPrice: avgGasPrice.toString(),
        insuranceFundRatio: insuranceFundRatio.toString(),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Failed to get incentive metrics:', error);
      throw error;
    }
  }

  async getValidatorPerformance(validatorAddress) {
    try {
      const performance = await this.validaCore.getValidatorPerformance(validatorAddress);
      
      return {
        id: performance.id.toString(),
        isActive: performance.isActive,
        isOnline: performance.isOnline,
        totalRewards: ethers.formatEther(performance.totalRewards),
        totalSubsidies: ethers.formatEther(performance.totalSubsidies),
        profitability: performance.profitability.toString(),
        fraudProofsSubmitted: performance.fraudProofsSubmitted.toString(),
        maintenanceHistory: performance.maintenanceHistory.map(h => h.toString()),
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Failed to get validator performance:', error);
      throw error;
    }
  }

  async storeHealthHistory(health) {
    try {
      const key = `valida:history:health:${Date.now()}`;
      await redisClient.setex(key, 86400 * 7, JSON.stringify(health)); // Keep for 7 days
      
      // Clean up old entries (keep only last 1000)
      const pattern = 'valida:history:health:*';
      const keys = await redisClient.keys(pattern);
      if (keys.length > 1000) {
        const sortedKeys = keys.sort();
        const keysToDelete = sortedKeys.slice(0, keys.length - 1000);
        if (keysToDelete.length > 0) {
          await redisClient.del(...keysToDelete);
        }
      }
    } catch (error) {
      logger.error('Failed to store health history:', error);
    }
  }

  async getHealthHistory(timeframe = '24h') {
    try {
      const hours = this.parseTimeframe(timeframe);
      const cutoffTime = Date.now() - (hours * 60 * 60 * 1000);
      
      const pattern = 'valida:history:health:*';
      const keys = await redisClient.keys(pattern);
      
      const history = [];
      for (const key of keys) {
        const timestamp = parseInt(key.split(':').pop());
        if (timestamp >= cutoffTime) {
          const data = await redisClient.get(key);
          if (data) {
            history.push(JSON.parse(data));
          }
        }
      }
      
      return history.sort((a, b) => new Date(a.lastUpdate) - new Date(b.lastUpdate));
    } catch (error) {
      logger.error('Failed to get health history:', error);
      throw error;
    }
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

  async checkEmergencyConditions() {
    try {
      const health = await this.getSystemHealth();
      
      const alerts = [];
      
      if (health.isEmergencyMode) {
        alerts.push({
          type: 'EMERGENCY',
          severity: 'HIGH',
          message: 'System in emergency mode - active validators below threshold',
          data: { activeValidators: health.activeValidators }
        });
      }
      
      if (parseInt(health.healthScore) < 50) {
        alerts.push({
          type: 'HEALTH',
          severity: 'MEDIUM',
          message: 'System health score critically low',
          data: { healthScore: health.healthScore }
        });
      }
      
      if (parseFloat(health.insuranceFundBalance) < 1) {
        alerts.push({
          type: 'ECONOMIC',
          severity: 'MEDIUM',
          message: 'Insurance fund balance critically low',
          data: { balance: health.insuranceFundBalance }
        });
      }
      
      return alerts;
    } catch (error) {
      logger.error('Failed to check emergency conditions:', error);
      throw error;
    }
  }

  async getSystemMetrics() {
    try {
      const health = await this.getSystemHealth();
      const incentives = await this.getIncentiveMetrics();
      
      return {
        system: health,
        economic: incentives,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Failed to get system metrics:', error);
      throw error;
    }
  }
}

module.exports = { ValidaMonitor };
