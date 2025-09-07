import { motion } from 'framer-motion';
import { Users, CheckCircle, XCircle, Clock, Shield } from 'lucide-react';

interface ValidatorGridProps {
  validators?: {
    active: number;
    total: number;
    list: Array<{
      address: string;
      isActive: boolean;
      isOnline: boolean;
      clientVersion: string;
      stakingAmount: string;
      totalRewards: string;
      fraudProofsSubmitted: string;
    }>;
  };
}

export function ValidatorGrid({ validators }: ValidatorGridProps) {
  if (!validators) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const getStatusIcon = (isActive: boolean, isOnline: boolean) => {
    if (!isActive) return <XCircle className="h-4 w-4 text-red-500" />;
    if (isOnline) return <CheckCircle className="h-4 w-4 text-green-500" />;
    return <Clock className="h-4 w-4 text-yellow-500" />;
  };

  const getStatusText = (isActive: boolean, isOnline: boolean) => {
    if (!isActive) return 'Inactive';
    if (isOnline) return 'Online';
    return 'Offline';
  };

  const getStatusColor = (isActive: boolean, isOnline: boolean) => {
    if (!isActive) return 'text-red-600 bg-red-100';
    if (isOnline) return 'text-green-600 bg-green-100';
    return 'text-yellow-600 bg-yellow-100';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-lg shadow-sm p-6 border border-gray-200"
    >
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center">
          <Users className="h-6 w-6 text-blue-600 mr-3" />
          <h2 className="text-lg font-semibold text-gray-900">Validators</h2>
        </div>
        <div className="text-sm text-gray-600">
          {validators.active} of {validators.total} active
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {validators.list.map((validator, index) => (
          <motion.div
            key={validator.address}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: index * 0.1 }}
            className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center">
                <Shield className="h-5 w-5 text-blue-500 mr-2" />
                <span className="text-sm font-medium text-gray-900">
                  Validator #{index + 1}
                </span>
              </div>
              <div className={`flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(validator.isActive, validator.isOnline)}`}>
                {getStatusIcon(validator.isActive, validator.isOnline)}
                <span className="ml-1">{getStatusText(validator.isActive, validator.isOnline)}</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs text-gray-500">
                Address: {validator.address.slice(0, 6)}...{validator.address.slice(-4)}
              </div>
              
              <div className="text-xs text-gray-500">
                Client: {validator.clientVersion}
              </div>

              <div className="grid grid-cols-2 gap-2 mt-3">
                <div>
                  <div className="text-xs text-gray-500">Staked</div>
                  <div className="text-sm font-semibold text-gray-900">
                    {parseFloat(validator.stakingAmount).toFixed(2)} ETH
                  </div>
                </div>
                <div>
                  <div className="text-xs text-gray-500">Rewards</div>
                  <div className="text-sm font-semibold text-gray-900">
                    {parseFloat(validator.totalRewards).toFixed(2)} ETH
                  </div>
                </div>
              </div>

              <div className="mt-2">
                <div className="text-xs text-gray-500">Fraud Proofs</div>
                <div className="text-sm font-semibold text-gray-900">
                  {validator.fraudProofsSubmitted}
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {validators.list.length === 0 && (
        <div className="text-center py-8">
          <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-500">No validators found</p>
        </div>
      )}
    </motion.div>
  );
}
