import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, Shield, AlertTriangle } from 'lucide-react';

interface EconomicMetricsProps {
  metrics?: {
    healthScore: string;
    isEmergencyMode: boolean;
    avgGasPrice: string;
    insuranceFundRatio: string;
  };
}

export function EconomicMetrics({ metrics }: EconomicMetricsProps) {
  if (!metrics) {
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

  const healthScore = parseInt(metrics.healthScore);
  const avgGasPrice = parseInt(metrics.avgGasPrice);
  const insuranceRatio = parseInt(metrics.insuranceFundRatio);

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

  const getGasPriceStatus = (price: number) => {
    if (price > 100) return { status: 'High', color: 'text-red-600 bg-red-100' };
    if (price > 50) return { status: 'Elevated', color: 'text-yellow-600 bg-yellow-100' };
    return { status: 'Normal', color: 'text-green-600 bg-green-100' };
  };

  const getInsuranceStatus = (ratio: number) => {
    if (ratio < 50) return { status: 'Low', color: 'text-red-600 bg-red-100' };
    if (ratio < 80) return { status: 'Moderate', color: 'text-yellow-600 bg-yellow-100' };
    return { status: 'Healthy', color: 'text-green-600 bg-green-100' };
  };

  const gasPriceStatus = getGasPriceStatus(avgGasPrice);
  const insuranceStatus = getInsuranceStatus(insuranceRatio);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm p-6 border border-gray-200"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <DollarSign className="h-6 w-6 text-green-600 mr-3" />
          <h2 className="text-lg font-semibold text-gray-900">Economic Metrics</h2>
        </div>
        {metrics.isEmergencyMode && (
          <div className="flex items-center px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Emergency Mode
          </div>
        )}
      </div>

      {/* Health Score */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-600">Economic Health Score</span>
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

      {/* Gas Price Metrics */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-600">Average Gas Price</span>
          <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${gasPriceStatus.color}`}>
            {gasPriceStatus.status}
          </div>
        </div>
        <div className="text-2xl font-bold text-gray-900 mb-1">
          {avgGasPrice} gwei
        </div>
        <div className="text-sm text-gray-500">
          {avgGasPrice > 100 ? 
            'Very high - consider waiting' :
            avgGasPrice > 50 ?
            'Elevated - monitor for better rates' :
            'Normal - good time to transact'
          }
        </div>
      </div>

      {/* Insurance Fund Ratio */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-medium text-gray-600">Insurance Fund Ratio</span>
          <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${insuranceStatus.color}`}>
            {insuranceStatus.status}
          </div>
        </div>
        <div className="text-2xl font-bold text-gray-900 mb-1">
          {insuranceRatio}%
        </div>
        <div className="text-sm text-gray-500">
          {insuranceRatio < 50 ? 
            'Low - consider adding funds' :
            insuranceRatio < 80 ?
            'Moderate - monitor closely' :
            'Healthy - well funded'
          }
        </div>
      </div>

      {/* Emergency Mode Warning */}
      {metrics.isEmergencyMode && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="p-4 bg-red-50 border border-red-200 rounded-lg"
        >
          <div className="flex items-center">
            <AlertTriangle className="h-5 w-5 text-red-600 mr-2" />
            <div>
              <div className="text-sm font-medium text-red-800">
                Emergency Mode Active
              </div>
              <div className="text-xs text-red-600 mt-1">
                Economic incentives have been increased to maintain security
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Recommendations */}
      <div className="mt-6 pt-4 border-t border-gray-200">
        <div className="text-sm font-medium text-gray-900 mb-2">
          Recommendations
        </div>
        <div className="space-y-2 text-xs text-gray-600">
          {healthScore < 60 && (
            <div className="flex items-center">
              <Shield className="h-3 w-3 mr-2 text-yellow-500" />
              Monitor system health closely
            </div>
          )}
          {avgGasPrice > 100 && (
            <div className="flex items-center">
              <TrendingUp className="h-3 w-3 mr-2 text-red-500" />
              Consider waiting for lower gas prices
            </div>
          )}
          {insuranceRatio < 50 && (
            <div className="flex items-center">
              <DollarSign className="h-3 w-3 mr-2 text-yellow-500" />
              Add funds to insurance pool
            </div>
          )}
          {healthScore >= 80 && avgGasPrice <= 50 && insuranceRatio >= 80 && (
            <div className="flex items-center">
              <Shield className="h-3 w-3 mr-2 text-green-500" />
              System operating optimally
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
