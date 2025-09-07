import { motion } from 'framer-motion';
import { AlertTriangle, AlertCircle, Info, CheckCircle, X } from 'lucide-react';

interface AlertPanelProps {
  alerts?: Array<{
    id: string;
    type: string;
    severity: string;
    message: string;
    timestamp: string;
    isActive: boolean;
  }>;
}

export function AlertPanel({ alerts }: AlertPanelProps) {
  if (!alerts) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-3/4"></div>
          </div>
        </div>
      </div>
    );
  }

  const getAlertIcon = (type: string, severity: string) => {
    if (type === 'EMERGENCY' || severity === 'HIGH') {
      return <AlertTriangle className="h-4 w-4 text-red-500" />;
    }
    if (severity === 'MEDIUM') {
      return <AlertCircle className="h-4 w-4 text-yellow-500" />;
    }
    if (severity === 'LOW') {
      return <Info className="h-4 w-4 text-blue-500" />;
    }
    return <CheckCircle className="h-4 w-4 text-green-500" />;
  };

  const getAlertColor = (type: string, severity: string) => {
    if (type === 'EMERGENCY' || severity === 'HIGH') {
      return 'border-red-200 bg-red-50';
    }
    if (severity === 'MEDIUM') {
      return 'border-yellow-200 bg-yellow-50';
    }
    if (severity === 'LOW') {
      return 'border-blue-200 bg-blue-50';
    }
    return 'border-green-200 bg-green-50';
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'HIGH':
        return 'text-red-600 bg-red-100';
      case 'MEDIUM':
        return 'text-yellow-600 bg-yellow-100';
      case 'LOW':
        return 'text-blue-600 bg-blue-100';
      default:
        return 'text-green-600 bg-green-100';
    }
  };

  const activeAlerts = alerts.filter(alert => alert.isActive);
  const emergencyAlerts = activeAlerts.filter(alert => alert.type === 'EMERGENCY');
  const warningAlerts = activeAlerts.filter(alert => alert.severity === 'MEDIUM' || alert.severity === 'HIGH');

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm p-6 border border-gray-200"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <AlertTriangle className="h-6 w-6 text-red-600 mr-3" />
          <h2 className="text-lg font-semibold text-gray-900">Alerts</h2>
        </div>
        <div className="flex items-center space-x-2">
          {emergencyAlerts.length > 0 && (
            <div className="px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">
              {emergencyAlerts.length} Emergency
            </div>
          )}
          {warningAlerts.length > 0 && (
            <div className="px-2 py-1 bg-yellow-100 text-yellow-800 text-xs font-medium rounded-full">
              {warningAlerts.length} Warning
            </div>
          )}
        </div>
      </div>

      {activeAlerts.length === 0 ? (
        <div className="text-center py-8">
          <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
          <p className="text-gray-500">No active alerts</p>
          <p className="text-sm text-gray-400 mt-1">System is operating normally</p>
        </div>
      ) : (
        <div className="space-y-3">
          {activeAlerts.slice(0, 5).map((alert, index) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`border rounded-lg p-4 ${getAlertColor(alert.type, alert.severity)}`}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3">
                  {getAlertIcon(alert.type, alert.severity)}
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getSeverityColor(alert.severity)}`}>
                        {alert.severity}
                      </span>
                      <span className="text-xs text-gray-500">
                        {new Date(alert.timestamp).toLocaleTimeString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-900">{alert.message}</p>
                  </div>
                </div>
                <button className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X className="h-4 w-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {activeAlerts.length > 5 && (
        <div className="mt-4 text-center">
          <button className="text-sm text-blue-600 hover:text-blue-800 font-medium">
            View {activeAlerts.length - 5} more alerts
          </button>
        </div>
      )}

      {/* Alert Statistics */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <div className="text-gray-500">Total Alerts</div>
            <div className="font-semibold text-gray-900">{alerts.length}</div>
          </div>
          <div>
            <div className="text-gray-500">Active</div>
            <div className="font-semibold text-gray-900">{activeAlerts.length}</div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
