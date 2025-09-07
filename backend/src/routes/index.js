const express = require('express');
const { logger } = require('../utils/logger');
const { getMonitoringService } = require('../services/monitoring');

const router = express.Router();

// System status endpoint
router.get('/api/system/status', async (req, res) => {
  try {
    const monitoringService = getMonitoringService();
    const status = await monitoringService.getSystemStatus();
    res.json(status);
  } catch (error) {
    logger.error('Failed to get system status:', error);
    res.status(500).json({ error: 'Failed to get system status' });
  }
});

// Validator performance endpoint
router.get('/api/validators/:address/performance', async (req, res) => {
  try {
    const { address } = req.params;
    const monitoringService = getMonitoringService();
    const performance = await monitoringService.getValidatorPerformance(address);
    res.json(performance);
  } catch (error) {
    logger.error('Failed to get validator performance:', error);
    res.status(500).json({ error: 'Failed to get validator performance' });
  }
});

// Maintenance schedule endpoint
router.get('/api/maintenance/schedule', async (req, res) => {
  try {
    const monitoringService = getMonitoringService();
    const schedule = await monitoringService.getMaintenanceSchedule();
    res.json(schedule);
  } catch (error) {
    logger.error('Failed to get maintenance schedule:', error);
    res.status(500).json({ error: 'Failed to get maintenance schedule' });
  }
});

// Economic metrics endpoint
router.get('/api/economic/metrics', async (req, res) => {
  try {
    const monitoringService = getMonitoringService();
    const metrics = await monitoringService.getEconomicMetrics();
    res.json(metrics);
  } catch (error) {
    logger.error('Failed to get economic metrics:', error);
    res.status(500).json({ error: 'Failed to get economic metrics' });
  }
});

// Historical data endpoint
router.get('/api/historical', async (req, res) => {
  try {
    const { timeframe = '24h' } = req.query;
    const monitoringService = getMonitoringService();
    const data = await monitoringService.getHistoricalData(timeframe);
    res.json(data);
  } catch (error) {
    logger.error('Failed to get historical data:', error);
    res.status(500).json({ error: 'Failed to get historical data' });
  }
});

// Emergency alert endpoint
router.post('/api/alerts/emergency', async (req, res) => {
  try {
    const { type, data } = req.body;
    const monitoringService = getMonitoringService();
    await monitoringService.triggerEmergencyAlert(type, data);
    res.json({ success: true });
  } catch (error) {
    logger.error('Failed to trigger emergency alert:', error);
    res.status(500).json({ error: 'Failed to trigger emergency alert' });
  }
});

module.exports = { setupRoutes: (app) => app.use(router) };
