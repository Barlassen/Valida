import { motion } from 'framer-motion';
import { Activity, AlertTriangle, CheckCircle, Clock } from 'lucide-react';

interface SystemHealthCardProps {
  health?: {
    activeValidators: string;
    totalStaked: string;
    gasPrice: string;
    insuranceFundBalance: string;
    isEmergencyMode: boolean;
    healthScore: string;
    lastUpdate: string;
    isHealthy: boolean;
  };
}

export function SystemHealthCard({ health }: SystemHealthCardProps) {
  if (!health) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-8 bg-gray-200 rounded w-1/2 mb-4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-gray-200 rounded"></div>
            <div className="h-3 bg-gray-200 rounded w-3/4"></div>
          </div>
        </div>
      </div>
    );
  }

  const healthScore = parseInt(health.healthScore);
  const isHealthy = health.isHealthy;
  const isEmergency = health.isEmergencyMode;

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-green-600';
    if (score >= 60) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getHealthBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-100';
    if (score >= 60) return 'bg-yellow-100';
    return 'bg-red-100';
  };

  const getHealthIcon = (score: number, isEmergency: boolean) => {
    if (isEmergency) return AlertTriangle;
    if (score >= 80) return CheckCircle;
    if (score >= 60) return Clock;
    return AlertTriangle;
  };

  const HealthIcon = getHealthIcon(healthScore, isEmergency);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm p-6 border border-gray-200"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Activity className="h-6 w-6 text-blue-600 mr-3" />
          <h2 className="text-lg font-semibold text-gray-900">System Health</h2>
        </div>
        <div className={`flex items-center px-3 py-1 rounded-full text-sm font-medium ${
          isEmergency 
            ? 'bg-red-100 text-red-800' 
            : isHealthy 
            ? 'bg-green-100 text-green-800'
            : 'bg-yellow-100 text-yellow-800'
        }`}>
          <HealthIcon className="h-4 w-4 mr-1" />
          {isEmergency ? 'Emergency' : isHealthy ? 'Healthy' : 'Warning'}
        </div>
      </div>

      {/* Health Score */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">Health Score</span>
          <span className={`text-2xl font-bold ${getHealthColor(healthScore)}`}>
            {healthScore}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <motion.div
            className={`h-3 rounded-full ${getHealthBgColor(healthScore).replace('bg-', 'bg-')}`}
            initial={{ width: 0 }}
            animate={{ width: `${healthScore}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Active Validators</span>
            <span className="text-lg font-semibold text-gray-900">
              {health.activeValidators}
            </span>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Total Staked</span>
            <span className="text-lg font-semibold text-gray-900">
              {parseFloat(health.totalStaked).toFixed(2)} ETH
            </span>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Gas Price</span>
            <span className="text-lg font-semibold text-gray-900">
              {health.gasPrice} gwei
            </span>
          </div>
        </div>
        
        <div className="bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-600">Insurance Fund</span>
            <span className="text-lg font-semibold text-gray-900">
              {parseFloat(health.insuranceFundBalance).toFixed(2)} ETH
            </span>
          </div>
        </div>
      </div>

      {/* Status Messages */}
      {isEmergency && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg"
        >
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
            <span className="text-sm font-medium text-red-800">
              Emergency Mode: Active validators below threshold
            </span>
          </div>
        </motion.div>
      )}

      {!isEmergency && healthScore < 60 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg"
        >
          <div className="flex items-center">
            <Clock className="h-5 w-5 text-yellow-600 mr-2" />
            <span className="text-sm font-medium text-yellow-800">
              Warning: System health below optimal levels
            </span>
          </div>
        </motion.div>
      )}

      {/* Last Update */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm text-gray-500">
          <span>Last updated</span>
          <span>{new Date(health.lastUpdate).toLocaleTimeString()}</span>
        </div>
      </div>
    </motion.div>
  );
}
