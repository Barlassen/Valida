import { useState, useEffect } from 'react';
import Head from 'next/head';
import { motion } from 'framer-motion';
import { 
  Activity, 
  Shield, 
  Users, 
  TrendingUp, 
  AlertTriangle,
  CheckCircle,
  Clock,
  DollarSign
} from 'lucide-react';
import { SystemHealthCard } from '../components/dashboard/SystemHealthCard';
import { ValidatorGrid } from '../components/dashboard/ValidatorGrid';
import { GasPriceChart } from '../components/dashboard/GasPriceChart';
import { MaintenanceSchedule } from '../components/dashboard/MaintenanceSchedule';
import { AlertPanel } from '../components/dashboard/AlertPanel';
import { EconomicMetrics } from '../components/dashboard/EconomicMetrics';
import { useWebSocket } from '../hooks/useWebSocket';
import { useSystemData } from '../hooks/useSystemData';

export default function Dashboard() {
  const [isConnected, setIsConnected] = useState(false);
  const { systemData, loading, error } = useSystemData();
  const { lastMessage } = useWebSocket();

  useEffect(() => {
    if (lastMessage) {
      // Handle real-time updates
      console.log('Received update:', lastMessage);
    }
  }, [lastMessage]);

  const stats = [
    {
      title: 'Active Validators',
      value: systemData?.validators?.active || 0,
      icon: Users,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      change: '+2.5%',
      changeType: 'positive'
    },
    {
      title: 'System Health',
      value: `${systemData?.health?.healthScore || 0}%`,
      icon: Shield,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      change: '+5.2%',
      changeType: 'positive'
    },
    {
      title: 'Gas Price',
      value: `${systemData?.gasPrices?.current || 0} gwei`,
      icon: TrendingUp,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      change: '-12.3%',
      changeType: 'negative'
    },
    {
      title: 'Total Staked',
      value: `${systemData?.health?.totalStaked || 0} ETH`,
      icon: DollarSign,
      color: 'text-purple-600',
      bgColor: 'bg-purple-100',
      change: '+8.1%',
      changeType: 'positive'
    }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-16 w-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Connection Error</h2>
          <p className="text-gray-600">Failed to connect to Valida monitoring service</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>Valida Dashboard - Optimistic Rollup Validator Coordination</title>
        <meta name="description" content="Real-time monitoring and coordination for Optimistic Rollup validators" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center h-16">
              <div className="flex items-center">
                <Shield className="h-8 w-8 text-blue-600 mr-3" />
                <h1 className="text-2xl font-bold text-gray-900">Valida</h1>
                <span className="ml-3 px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                  v1.0.0
                </span>
              </div>
              
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
                  <span className="text-sm text-gray-600">
                    {isConnected ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                
                <button className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500">
                  Connect Wallet
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-lg shadow-sm p-6 border border-gray-200"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">{stat.title}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                    <div className="flex items-center mt-2">
                      <span className={`text-sm font-medium ${
                        stat.changeType === 'positive' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {stat.change}
                      </span>
                      <span className="text-sm text-gray-500 ml-1">vs last hour</span>
                    </div>
                  </div>
                  <div className={`p-3 rounded-full ${stat.bgColor}`}>
                    <stat.icon className={`h-6 w-6 ${stat.color}`} />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column */}
            <div className="lg:col-span-2 space-y-8">
              {/* System Health */}
              <SystemHealthCard health={systemData?.health} />
              
              {/* Validator Grid */}
              <ValidatorGrid validators={systemData?.validators} />
              
              {/* Gas Price Chart */}
              <GasPriceChart data={systemData?.gasPrices} />
            </div>

            {/* Right Column */}
            <div className="space-y-8">
              {/* Alerts */}
              <AlertPanel alerts={systemData?.alerts} />
              
              {/* Maintenance Schedule */}
              <MaintenanceSchedule schedule={systemData?.maintenance} />
              
              {/* Economic Metrics */}
              <EconomicMetrics metrics={systemData?.economic} />
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-gray-200 mt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="flex justify-between items-center">
              <div className="flex items-center">
                <Shield className="h-6 w-6 text-blue-600 mr-2" />
                <span className="text-sm text-gray-600">
                  Valida - Optimistic Rollup Validator Coordination
                </span>
              </div>
              <div className="text-sm text-gray-500">
                Last updated: {new Date().toLocaleTimeString()}
              </div>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
