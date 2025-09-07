const { logger } = require('../utils/logger');
const { redisClient } = require('../database/redis');

class ValidatorMonitor {
  constructor() {
    this.validators = new Map();
    this.maintenanceWindows = new Map();
  }

  async initialize() {
    try {
      // Load initial validator data
      await this.loadValidatorData();
      logger.info('ValidatorMonitor initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize ValidatorMonitor:', error);
      throw error;
    }
  }

  async loadValidatorData() {
    // Mock validator data for demo
    const mockValidators = [
      {
        address: '0x1234567890123456789012345678901234567890',
        isActive: true,
        isOnline: true,
        clientVersion: 'client-v1.0.0',
        stakingAmount: '1.0',
        totalRewards: '0.5',
        fraudProofsSubmitted: 2,
        lastHeartbeat: new Date().toISOString()
      },
      {
        address: '0x2345678901234567890123456789012345678901',
        isActive: true,
        isOnline: true,
        clientVersion: 'client-v1.0.0',
        stakingAmount: '1.5',
        totalRewards: '0.8',
        fraudProofsSubmitted: 1,
        lastHeartbeat: new Date().toISOString()
      },
      {
        address: '0x3456789012345678901234567890123456789012',
        isActive: true,
        isOnline: false,
        clientVersion: 'client-v1.0.0',
        stakingAmount: '2.0',
        totalRewards: '1.2',
        fraudProofsSubmitted: 3,
        lastHeartbeat: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString() // 2 hours ago
      }
    ];

    for (const validator of mockValidators) {
      this.validators.set(validator.address, validator);
    }

    // Store in Redis
    await redisClient.setex('valida:validators', 300, JSON.stringify(Array.from(this.validators.values())));
  }

  async checkValidatorStatus() {
    try {
      const validators = Array.from(this.validators.values());
      const now = new Date();
      const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

      for (const validator of validators) {
        const lastHeartbeat = new Date(validator.lastHeartbeat);
        
        // Update online status based on heartbeat
        validator.isOnline = lastHeartbeat > oneHourAgo;
        
        // Simulate random validator going offline occasionally
        if (Math.random() < 0.1) { // 10% chance
          validator.isOnline = false;
          validator.lastHeartbeat = new Date(now.getTime() - Math.random() * 2 * 60 * 60 * 1000).toISOString();
        }
      }

      // Store updated data
      await redisClient.setex('valida:validators', 300, JSON.stringify(validators));
      
      // Update internal map
      for (const validator of validators) {
        this.validators.set(validator.address, validator);
      }

      logger.debug('Validator status checked');
    } catch (error) {
      logger.error('Failed to check validator status:', error);
    }
  }

  async checkMaintenanceWindows() {
    try {
      // Mock maintenance windows
      const mockMaintenance = [
        {
          id: '1',
          validator: '0x1234567890123456789012345678901234567890',
          start: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours from now
          end: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(), // 4 hours from now
          reason: 'Client update'
        },
        {
          id: '2',
          validator: '0x2345678901234567890123456789012345678901',
          start: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours from now
          end: new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString(), // 26 hours from now
          reason: 'Hardware maintenance'
        }
      ];

      await redisClient.setex('valida:maintenance', 300, JSON.stringify(mockMaintenance));
      logger.debug('Maintenance windows checked');
    } catch (error) {
      logger.error('Failed to check maintenance windows:', error);
    }
  }

  async getValidatorStatus() {
    try {
      const cached = await redisClient.get('valida:validators');
      if (cached) {
        const validators = JSON.parse(cached);
        return {
          active: validators.filter(v => v.isActive).length,
          total: validators.length,
          list: validators
        };
      }

      return {
        active: Array.from(this.validators.values()).filter(v => v.isActive).length,
        total: this.validators.size,
        list: Array.from(this.validators.values())
      };
    } catch (error) {
      logger.error('Failed to get validator status:', error);
      return { active: 0, total: 0, list: [] };
    }
  }

  async getValidatorPerformance(validatorAddress) {
    try {
      const validator = this.validators.get(validatorAddress);
      if (!validator) {
        throw new Error('Validator not found');
      }

      return {
        id: '1',
        isActive: validator.isActive,
        isOnline: validator.isOnline,
        totalRewards: validator.totalRewards,
        totalSubsidies: '0.0',
        profitability: '0.5',
        fraudProofsSubmitted: validator.fraudProofsSubmitted,
        maintenanceHistory: [],
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Failed to get validator performance:', error);
      throw error;
    }
  }

  async getMaintenanceSchedule() {
    try {
      const cached = await redisClient.get('valida:maintenance');
      if (cached) {
        return JSON.parse(cached);
      }

      return [];
    } catch (error) {
      logger.error('Failed to get maintenance schedule:', error);
      return [];
    }
  }

  async getValidatorHistory(timeframe = '24h') {
    try {
      const hours = this.parseTimeframe(timeframe);
      const cutoffTime = new Date(Date.now() - (hours * 60 * 60 * 1000));
      
      // Mock historical data
      const history = [];
      for (let i = 0; i < 24; i++) {
        history.push({
          timestamp: new Date(Date.now() - (i * 60 * 60 * 1000)).toISOString(),
          activeValidators: Math.floor(Math.random() * 3) + 8, // 8-10 validators
          onlineValidators: Math.floor(Math.random() * 2) + 7, // 7-8 online
          totalStaked: (Math.random() * 5 + 10).toFixed(2) // 10-15 ETH
        });
      }
      
      return history;
    } catch (error) {
      logger.error('Failed to get validator history:', error);
      return [];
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
}

module.exports = { ValidatorMonitor };
