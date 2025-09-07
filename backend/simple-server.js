const express = require('express');
const cors = require('cors');
const { ethers } = require('ethers');

const app = express();
const PORT = process.env.PORT || 3001;

// Smart contract configuration
const CONTRACT_ADDRESSES = {
  VALIDATOR_REGISTRY: '0x1234567890123456789012345678901234567890',
  DYNAMIC_INCENTIVES: '0x2345678901234567890123456789012345678901',
  MAINTENANCE_COORDINATOR: '0x3456789012345678901234567890123456789012',
  VALIDA_CORE: '0x4567890123456789012345678901234567890123'
};

// Mock contract data (in production, this would connect to real contracts)
let contractData = {
  activeValidators: 12,
  totalStaked: '25.5',
  gasPrice: 247,
  healthScore: 85,
  isHealthy: true,
  lastUpdate: Date.now()
};

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0'
  });
});

// Smart contract endpoints
app.get('/api/contracts/status', (req, res) => {
  res.json({
    contracts: {
      validatorRegistry: CONTRACT_ADDRESSES.VALIDATOR_REGISTRY,
      dynamicIncentives: CONTRACT_ADDRESSES.DYNAMIC_INCENTIVES,
      maintenanceCoordinator: CONTRACT_ADDRESSES.MAINTENANCE_COORDINATOR,
      validaCore: CONTRACT_ADDRESSES.VALIDA_CORE
    },
    data: contractData,
    lastUpdate: new Date().toISOString()
  });
});

// Update contract data endpoint
app.post('/api/contracts/update', (req, res) => {
  const { activeValidators, totalStaked, gasPrice, healthScore } = req.body;
  
  if (activeValidators !== undefined) contractData.activeValidators = activeValidators;
  if (totalStaked !== undefined) contractData.totalStaked = totalStaked;
  if (gasPrice !== undefined) contractData.gasPrice = gasPrice;
  if (healthScore !== undefined) contractData.healthScore = healthScore;
  
  contractData.lastUpdate = Date.now();
  contractData.isHealthy = contractData.healthScore >= 70;
  
  res.json({
    success: true,
    data: contractData,
    message: 'Contract data updated successfully'
  });
});

// Process fraud proof endpoint
app.post('/api/contracts/fraud-proof', (req, res) => {
  const { validator, gasUsed, gasPrice } = req.body;
  
  if (!validator || !gasUsed || !gasPrice) {
    return res.status(400).json({
      success: false,
      message: 'Missing required parameters: validator, gasUsed, gasPrice'
    });
  }
  
  // Mock fraud proof processing
  console.log(`🔍 Processing fraud proof for validator ${validator}`);
  console.log(`⛽ Gas used: ${gasUsed}, Gas price: ${gasPrice} gwei`);
  
  res.json({
    success: true,
    message: 'Fraud proof processed successfully',
    data: {
      validator,
      gasUsed,
      gasPrice,
      reward: (gasUsed * gasPrice * 0.1).toFixed(2), // Mock reward calculation
      timestamp: new Date().toISOString()
    }
  });
});

// Mock system status endpoint
app.get('/api/system/status', (req, res) => {
  res.json({
    health: {
      activeValidators: '10',
      totalStaked: '25.5',
      gasPrice: '25',
      insuranceFundBalance: '5.2',
      isEmergencyMode: false,
      healthScore: '85',
      lastUpdate: new Date().toISOString(),
      isHealthy: true
    },
    validators: {
      active: 10,
      total: 10,
      list: [
        {
          address: '0x1234567890123456789012345678901234567890',
          isActive: true,
          isOnline: true,
          clientVersion: 'client-v1.0.0',
          stakingAmount: '1.0',
          totalRewards: '0.5',
          fraudProofsSubmitted: '2'
        },
        {
          address: '0x2345678901234567890123456789012345678901',
          isActive: true,
          isOnline: true,
          clientVersion: 'client-v1.0.0',
          stakingAmount: '1.5',
          totalRewards: '0.8',
          fraudProofsSubmitted: '1'
        },
        {
          address: '0x3456789012345678901234567890123456789012',
          isActive: true,
          isOnline: false,
          clientVersion: 'client-v1.0.0',
          stakingAmount: '2.0',
          totalRewards: '1.2',
          fraudProofsSubmitted: '3'
        }
      ]
    },
    gasPrices: {
      current: 25,
      average: 22,
      max: 45,
      min: 15,
      history: []
    },
    alerts: [
      {
        id: '1',
        type: 'WARNING',
        severity: 'MEDIUM',
        message: 'Gas prices elevated - consider waiting for better rates',
        timestamp: new Date().toISOString(),
        isActive: true
      }
    ],
    maintenance: {
      scheduled: 2,
      active: 0,
      upcoming: [
        {
          id: '1',
          validator: '0x1234567890123456789012345678901234567890',
          start: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
          end: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
          reason: 'Client update'
        }
      ]
    },
    economic: {
      healthScore: '85',
      isEmergencyMode: false,
      avgGasPrice: '25',
      insuranceFundRatio: '75'
    }
  });
});

// Mock validator performance endpoint
app.get('/api/validators/:address/performance', (req, res) => {
  res.json({
    id: '1',
    isActive: true,
    isOnline: true,
    totalRewards: '0.5',
    totalSubsidies: '0.0',
    profitability: '0.5',
    fraudProofsSubmitted: '2',
    maintenanceHistory: [],
    timestamp: new Date().toISOString()
  });
});

// Mock maintenance schedule endpoint
app.get('/api/maintenance/schedule', (req, res) => {
  res.json([
    {
      id: '1',
      validator: '0x1234567890123456789012345678901234567890',
      start: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      end: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      reason: 'Client update'
    }
  ]);
});

// Mock economic metrics endpoint
app.get('/api/economic/metrics', (req, res) => {
  res.json({
    healthScore: '85',
    isEmergencyMode: false,
    avgGasPrice: '25',
    insuranceFundRatio: '75',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Valida Backend Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`📈 System status: http://localhost:${PORT}/api/system/status`);
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully');
  process.exit(0);
});
