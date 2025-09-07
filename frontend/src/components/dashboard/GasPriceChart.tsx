import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface GasPriceChartProps {
  data?: {
    current: number;
    average: number;
    max: number;
    min: number;
    history: Array<{
      timestamp: string;
      price: number;
    }>;
  };
}

export function GasPriceChart({ data }: GasPriceChartProps) {
  if (!data) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const getTrendIcon = () => {
    if (data.current > data.average) return <TrendingUp className="h-4 w-4 text-red-500" />;
    if (data.current < data.average) return <TrendingDown className="h-4 w-4 text-green-500" />;
    return <Minus className="h-4 w-4 text-gray-500" />;
  };

  const getTrendColor = () => {
    if (data.current > data.average) return 'text-red-600';
    if (data.current < data.average) return 'text-green-600';
    return 'text-gray-600';
  };

  const getTrendText = () => {
    if (data.current > data.average) return 'Above average';
    if (data.current < data.average) return 'Below average';
    return 'At average';
  };

  // Simple chart data preparation
  const chartData = data.history.slice(-12); // Last 12 data points
  const maxPrice = Math.max(...chartData.map(d => d.price));
  const minPrice = Math.min(...chartData.map(d => d.price));
  const priceRange = maxPrice - minPrice || 1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm p-6 border border-gray-200"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <TrendingUp className="h-6 w-6 text-orange-600 mr-3" />
          <h2 className="text-lg font-semibold text-gray-900">Gas Price Trend</h2>
        </div>
        <div className={`flex items-center text-sm font-medium ${getTrendColor()}`}>
          {getTrendIcon()}
          <span className="ml-1">{getTrendText()}</span>
        </div>
      </div>

      {/* Current Gas Price */}
      <div className="mb-6">
        <div className="text-3xl font-bold text-gray-900 mb-2">
          {data.current} gwei
        </div>
        <div className="text-sm text-gray-600">
          Current gas price
        </div>
      </div>

      {/* Simple Chart */}
      <div className="mb-6">
        <div className="h-32 flex items-end space-x-1">
          {chartData.map((point, index) => {
            const height = ((point.price - minPrice) / priceRange) * 100;
            return (
              <motion.div
                key={index}
                initial={{ height: 0 }}
                animate={{ height: `${height}%` }}
                transition={{ delay: index * 0.05 }}
                className="bg-blue-500 rounded-t flex-1 min-w-0"
                style={{ minHeight: '4px' }}
              />
            );
          })}
        </div>
        <div className="flex justify-between text-xs text-gray-500 mt-2">
          <span>{chartData[0]?.timestamp ? new Date(chartData[0].timestamp).toLocaleTimeString() : ''}</span>
          <span>{chartData[chartData.length - 1]?.timestamp ? new Date(chartData[chartData.length - 1].timestamp).toLocaleTimeString() : ''}</span>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900">
            {data.average}
          </div>
          <div className="text-xs text-gray-500">Average</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900">
            {data.max}
          </div>
          <div className="text-xs text-gray-500">Maximum</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-gray-900">
            {data.min}
          </div>
          <div className="text-xs text-gray-500">Minimum</div>
        </div>
      </div>

      {/* Recommendation */}
      <div className="mt-4 p-3 bg-gray-50 rounded-lg">
        <div className="text-sm font-medium text-gray-900 mb-1">
          Recommendation
        </div>
        <div className="text-xs text-gray-600">
          {data.current > 100 ? 
            'Gas prices are very high. Consider waiting for better rates.' :
            data.current > 50 ?
            'Gas prices are elevated. Monitor for better opportunities.' :
            'Gas prices are reasonable. Good time to transact.'
          }
        </div>
      </div>
    </motion.div>
  );
}
