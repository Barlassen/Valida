const cron = require('node-cron');
const { ethers } = require('ethers');
const axios = require('axios');
const { logger } = require('../utils/logger');
const { redisClient } = require('../database/redis');
const { ValidaMonitor } = require('./validaMonitor');
const { GasPriceMonitor } = require('./gasPriceMonitor');
const { ValidatorMonitor } = require('./validatorMonitor');
const { AlertService } = require('./alertService');

class MonitoringService {
  constructor() {
    this.validaMonitor = new ValidaMonitor();
    this.gasPriceMonitor = new GasPriceMonitor();
    this.validatorMonitor = new ValidatorMonitor();
    this.alertService = new AlertService();
    
    this.isRunning = false;
    this.monitoringInterval = null;
  }

  async start() {
    if (this.isRunning) {
      logger.warn('Monitoring service is already running');
      return;
    }

    logger.info('Starting Valida monitoring service...');

    try {
      // Initialize monitors
      await this.validaMonitor.initialize();
      await this.gasPriceMonitor.initialize();
      await this.validatorMonitor.initialize();
      await this.alertService.initialize();

      // Start monitoring loops
      this.startHealthMonitoring();
      this.startGasPriceMonitoring();
      this.startValidatorMonitoring();
      this.startMaintenanceMonitoring();
      this.startAlertProcessing();

      this.isRunning = true;
      logger.info('Monitoring service started successfully');

    } catch (error) {
      logger.error('Failed to start monitoring service:', error);
      throw error;
    }
  }

  async stop() {
    if (!this.isRunning) {
      logger.warn('Monitoring service is not running');
      return;
    }

    logger.info('Stopping monitoring service...');

    // Clear intervals
    if (this.monitoringInterval) {
      clearInterval(this.monitoringInterval);
    }

    // Stop cron jobs
    cron.getTasks().forEach(task => task.destroy());

    this.isRunning = false;
    logger.info('Monitoring service stopped');
  }

  startHealthMonitoring() {
    // Monitor system health every 5 minutes
    cron.schedule('*/5 * * * *', async () => {
      try {
        await this.validaMonitor.updateSystemHealth();
        logger.debug('System health updated');
      } catch (error) {
        logger.error('Failed to update system health:', error);
      }
    });

    logger.info('Health monitoring started (every 5 minutes)');
  }

  startGasPriceMonitoring() {
    // Monitor gas prices every 2 minutes
    cron.schedule('*/2 * * * *', async () => {
      try {
        await this.gasPriceMonitor.updateGasPrices();
        logger.debug('Gas prices updated');
      } catch (error) {
        logger.error('Failed to update gas prices:', error);
      }
    });

    logger.info('Gas price monitoring started (every 2 minutes)');
  }

  startValidatorMonitoring() {
    // Monitor validators every 30 seconds
    cron.schedule('*/30 * * * * *', async () => {
      try {
        await this.validatorMonitor.checkValidatorStatus();
        logger.debug('Validator status checked');
      } catch (error) {
        logger.error('Failed to check validator status:', error);
      }
    });

    logger.info('Validator monitoring started (every 30 seconds)');
  }

  startMaintenanceMonitoring() {
    // Monitor maintenance windows every 10 minutes
    cron.schedule('*/10 * * * *', async () => {
      try {
        await this.validatorMonitor.checkMaintenanceWindows();
        logger.debug('Maintenance windows checked');
      } catch (error) {
        logger.error('Failed to check maintenance windows:', error);
      }
    });

    logger.info('Maintenance monitoring started (every 10 minutes)');
  }

  startAlertProcessing() {
    // Process alerts every 15 seconds
    cron.schedule('*/15 * * * * *', async () => {
      try {
        await this.alertService.processAlerts();
        logger.debug('Alerts processed');
      } catch (error) {
        logger.error('Failed to process alerts:', error);
      }
    });

    logger.info('Alert processing started (every 15 seconds)');
  }

  async getSystemStatus() {
    try {
      const health = await this.validaMonitor.getSystemHealth();
      const gasPrices = await this.gasPriceMonitor.getCurrentGasPrices();
      const validators = await this.validatorMonitor.getValidatorStatus();
      const alerts = await this.alertService.getActiveAlerts();

      return {
        health,
        gasPrices,
        validators,
        alerts,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Failed to get system status:', error);
      throw error;
    }
  }

  async getValidatorPerformance(validatorAddress) {
    try {
      return await this.validatorMonitor.getValidatorPerformance(validatorAddress);
    } catch (error) {
      logger.error('Failed to get validator performance:', error);
      throw error;
    }
  }

  async getMaintenanceSchedule() {
    try {
      return await this.validatorMonitor.getMaintenanceSchedule();
    } catch (error) {
      logger.error('Failed to get maintenance schedule:', error);
      throw error;
    }
  }

  async getEconomicMetrics() {
    try {
      const gasPrices = await this.gasPriceMonitor.getCurrentGasPrices();
      const incentives = await this.validaMonitor.getIncentiveMetrics();
      
      return {
        gasPrices,
        incentives,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      logger.error('Failed to get economic metrics:', error);
      throw error;
    }
  }

  async triggerEmergencyAlert(type, data) {
    try {
      await this.alertService.triggerEmergencyAlert(type, data);
      logger.info(`Emergency alert triggered: ${type}`);
    } catch (error) {
      logger.error('Failed to trigger emergency alert:', error);
      throw error;
    }
  }

  async getHistoricalData(timeframe = '24h') {
    try {
      const healthHistory = await this.validaMonitor.getHealthHistory(timeframe);
      const gasPriceHistory = await this.gasPriceMonitor.getGasPriceHistory(timeframe);
      const validatorHistory = await this.validatorMonitor.getValidatorHistory(timeframe);

      return {
        health: healthHistory,
        gasPrices: gasPriceHistory,
        validators: validatorHistory,
        timeframe
      };
    } catch (error) {
      logger.error('Failed to get historical data:', error);
      throw error;
    }
  }
}

// Singleton instance
let monitoringService = null;

async function startMonitoring() {
  if (!monitoringService) {
    monitoringService = new MonitoringService();
  }
  await monitoringService.start();
  return monitoringService;
}

function getMonitoringService() {
  if (!monitoringService) {
    throw new Error('Monitoring service not initialized');
  }
  return monitoringService;
}

module.exports = {
  startMonitoring,
  getMonitoringService,
  MonitoringService
};
