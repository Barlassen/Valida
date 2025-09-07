import { useState, useEffect } from 'react';
import axios from 'axios';

interface SystemData {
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
  gasPrices?: {
    current: number;
    average: number;
    max: number;
    min: number;
    history: Array<{
      timestamp: string;
      price: number;
    }>;
  };
  alerts?: Array<{
    id: string;
    type: string;
    severity: string;
    message: string;
    timestamp: string;
    isActive: boolean;
  }>;
  maintenance?: {
    scheduled: number;
    active: number;
    upcoming: Array<{
      id: string;
      validator: string;
      start: string;
      end: string;
      reason: string;
    }>;
  };
  economic?: {
    healthScore: string;
    isEmergencyMode: boolean;
    avgGasPrice: string;
    insuranceFundRatio: string;
  };
}

export function useSystemData() {
  const [systemData, setSystemData] = useState<SystemData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSystemData = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/system/status`
      );

      setSystemData(response.data);
    } catch (err) {
      console.error('Failed to fetch system data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch system data');
    } finally {
      setLoading(false);
    }
  };

  const fetchValidatorPerformance = async (validatorAddress: string) => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/validators/${validatorAddress}/performance`
      );
      return response.data;
    } catch (err) {
      console.error('Failed to fetch validator performance:', err);
      throw err;
    }
  };

  const fetchMaintenanceSchedule = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/maintenance/schedule`
      );
      return response.data;
    } catch (err) {
      console.error('Failed to fetch maintenance schedule:', err);
      throw err;
    }
  };

  const fetchEconomicMetrics = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/economic/metrics`
      );
      return response.data;
    } catch (err) {
      console.error('Failed to fetch economic metrics:', err);
      throw err;
    }
  };

  const fetchHistoricalData = async (timeframe: string = '24h') => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/historical?timeframe=${timeframe}`
      );
      return response.data;
    } catch (err) {
      console.error('Failed to fetch historical data:', err);
      throw err;
    }
  };

  useEffect(() => {
    // Initial fetch
    fetchSystemData();

    // Set up polling
    const interval = setInterval(fetchSystemData, 30000); // Poll every 30 seconds

    return () => {
      clearInterval(interval);
    };
  }, []);

  return {
    systemData,
    loading,
    error,
    refetch: fetchSystemData,
    fetchValidatorPerformance,
    fetchMaintenanceSchedule,
    fetchEconomicMetrics,
    fetchHistoricalData,
  };
}
