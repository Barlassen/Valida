const { logger } = require('../utils/logger');
const { redisClient } = require('../database/redis');

class AlertService {
  constructor() {
    this.alerts = new Map();
    this.alertTypes = {
      EMERGENCY: 'emergency',
      WARNING: 'warning',
      INFO: 'info',
      SUCCESS: 'success'
    };
  }

  async initialize() {
    try {
      // Load existing alerts
      await this.loadAlerts();
      logger.info('AlertService initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize AlertService:', error);
      throw error;
    }
  }

  async loadAlerts() {
    // Mock alerts for demo
    const mockAlerts = [
      {
        id: '1',
        type: 'EMERGENCY',
        severity: 'HIGH',
        message: 'System in emergency mode - active validators below threshold',
        data: { activeValidators: 3, threshold: 5 },
        isActive: true,
        timestamp: new Date().toISOString()
      },
      {
        id: '2',
        type: 'WARNING',
        severity: 'MEDIUM',
        message: 'Gas prices elevated - consider waiting for better rates',
        data: { gasPrice: 150, normalPrice: 20 },
        isActive: true,
        timestamp: new Date(Date.now() - 30 * 60 * 1000).toISOString()
      },
      {
        id: '3',
        type: 'INFO',
        severity: 'LOW',
        message: 'Maintenance window scheduled for validator 0x1234...',
        data: { validator: '0x1234...', startTime: '2024-01-01T10:00:00Z' },
        isActive: true,
        timestamp: new Date(Date.now() - 60 * 60 * 1000).toISOString()
      }
    ];

    for (const alert of mockAlerts) {
      this.alerts.set(alert.id, alert);
    }

    // Store in Redis
    await redisClient.setex('valida:alerts', 300, JSON.stringify(Array.from(this.alerts.values())));
  }

  async processAlerts() {
    try {
      // Simulate new alerts occasionally
      if (Math.random() < 0.1) { // 10% chance
        await this.generateRandomAlert();
      }

      // Clean up old alerts
      await this.cleanupOldAlerts();

      logger.debug('Alerts processed');
    } catch (error) {
      logger.error('Failed to process alerts:', error);
    }
  }

  async generateRandomAlert() {
    const alertTypes = ['WARNING', 'INFO', 'SUCCESS'];
    const randomType = alertTypes[Math.floor(Math.random() * alertTypes.length)];
    
    const alert = {
      id: Date.now().toString(),
      type: randomType,
      severity: randomType === 'WARNING' ? 'MEDIUM' : 'LOW',
      message: this.generateRandomMessage(randomType),
      data: {},
      isActive: true,
      timestamp: new Date().toISOString()
    };

    this.alerts.set(alert.id, alert);
    await redisClient.setex('valida:alerts', 300, JSON.stringify(Array.from(this.alerts.values())));
    
    logger.alert(alert.type, alert.severity, alert.message, alert.data);
  }

  generateRandomMessage(type) {
    const messages = {
      WARNING: [
        'Gas prices are above normal levels',
        'Validator response time is slower than usual',
        'Network congestion detected'
      ],
      INFO: [
        'New validator registered',
        'Maintenance completed successfully',
        'System health improved'
      ],
      SUCCESS: [
        'Fraud proof submitted successfully',
        'Validator coordination completed',
        'System operating optimally'
      ]
    };

    const typeMessages = messages[type] || ['System update'];
    return typeMessages[Math.floor(Math.random() * typeMessages.length)];
  }

  async cleanupOldAlerts() {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const alertsToRemove = [];

    for (const [id, alert] of this.alerts) {
      const alertTime = new Date(alert.timestamp);
      if (alertTime < oneDayAgo && alert.type !== 'EMERGENCY') {
        alertsToRemove.push(id);
      }
    }

    for (const id of alertsToRemove) {
      this.alerts.delete(id);
    }

    if (alertsToRemove.length > 0) {
      await redisClient.setex('valida:alerts', 300, JSON.stringify(Array.from(this.alerts.values())));
    }
  }

  async triggerEmergencyAlert(type, data) {
    try {
      const alert = {
        id: Date.now().toString(),
        type: 'EMERGENCY',
        severity: 'HIGH',
        message: `Emergency: ${type}`,
        data: data || {},
        isActive: true,
        timestamp: new Date().toISOString()
      };

      this.alerts.set(alert.id, alert);
      await redisClient.setex('valida:alerts', 300, JSON.stringify(Array.from(this.alerts.values())));
      
      logger.alert('EMERGENCY', 'HIGH', alert.message, alert.data);
      
      // Send notifications (in real implementation)
      await this.sendNotifications(alert);
      
    } catch (error) {
      logger.error('Failed to trigger emergency alert:', error);
      throw error;
    }
  }

  async sendNotifications(alert) {
    // Mock notification sending
    logger.info('Sending notifications for alert:', {
      id: alert.id,
      type: alert.type,
      severity: alert.severity
    });

    // In real implementation, this would:
    // - Send Discord/Telegram messages
    // - Send email notifications
    // - Send mobile push notifications
    // - Update dashboard in real-time
  }

  async getActiveAlerts() {
    try {
      const cached = await redisClient.get('valida:alerts');
      if (cached) {
        const alerts = JSON.parse(cached);
        return alerts.filter(alert => alert.isActive);
      }

      return Array.from(this.alerts.values()).filter(alert => alert.isActive);
    } catch (error) {
      logger.error('Failed to get active alerts:', error);
      return [];
    }
  }

  async resolveAlert(alertId) {
    try {
      const alert = this.alerts.get(alertId);
      if (alert) {
        alert.isActive = false;
        alert.resolvedAt = new Date().toISOString();
        
        await redisClient.setex('valida:alerts', 300, JSON.stringify(Array.from(this.alerts.values())));
        logger.info('Alert resolved:', alertId);
      }
    } catch (error) {
      logger.error('Failed to resolve alert:', error);
      throw error;
    }
  }

  async getAlertStatistics() {
    try {
      const alerts = Array.from(this.alerts.values());
      const activeAlerts = alerts.filter(alert => alert.isActive);
      const emergencyAlerts = activeAlerts.filter(alert => alert.type === 'EMERGENCY');
      const warningAlerts = activeAlerts.filter(alert => alert.type === 'WARNING');
      
      return {
        total: alerts.length,
        active: activeAlerts.length,
        emergency: emergencyAlerts.length,
        warning: warningAlerts.length,
        resolved: alerts.length - activeAlerts.length
      };
    } catch (error) {
      logger.error('Failed to get alert statistics:', error);
      return { total: 0, active: 0, emergency: 0, warning: 0, resolved: 0 };
    }
  }
}

module.exports = { AlertService };
