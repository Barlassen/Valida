#!/bin/bash

# Valida Deployment Script for Hackathon
# This script deploys Valida to testnet and sets up the demo environment

set -e

echo "🚀 Valida Deployment Script"
echo "=========================="

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
NETWORK=${1:-"sepolia"}
RPC_URL=${RPC_URL:-"https://sepolia.infura.io/v3/YOUR_INFURA_KEY"}
PRIVATE_KEY=${PRIVATE_KEY:-""}
ETHERSCAN_API_KEY=${ETHERSCAN_API_KEY:-""}

echo -e "${BLUE}Deploying to network: ${NETWORK}${NC}"
echo -e "${BLUE}RPC URL: ${RPC_URL}${NC}"

# Check if private key is provided
if [ -z "$PRIVATE_KEY" ]; then
    echo -e "${RED}Error: PRIVATE_KEY environment variable is required${NC}"
    echo "Please set your private key: export PRIVATE_KEY=your_private_key"
    exit 1
fi

# Install dependencies
echo -e "${YELLOW}Installing dependencies...${NC}"
cd contracts
forge install
forge build

# Deploy contracts
echo -e "${YELLOW}Deploying contracts...${NC}"
forge script Deploy --rpc-url $RPC_URL --broadcast --verify

# Get deployed addresses
echo -e "${YELLOW}Getting deployed addresses...${NC}"
VALIDA_CORE=$(forge script Deploy --rpc-url $RPC_URL --broadcast | grep "ValidaCore deployed at:" | awk '{print $4}')
VALIDATOR_REGISTRY=$(forge script Deploy --rpc-url $RPC_URL --broadcast | grep "ValidatorRegistry deployed at:" | awk '{print $4}')
DYNAMIC_INCENTIVES=$(forge script Deploy --rpc-url $RPC_URL --broadcast | grep "DynamicIncentives deployed at:" | awk '{print $4}')
MAINTENANCE_COORDINATOR=$(forge script Deploy --rpc-url $RPC_URL --broadcast | grep "MaintenanceCoordinator deployed at:" | awk '{print $4}')

echo -e "${GREEN}Contracts deployed successfully!${NC}"
echo "ValidaCore: $VALIDA_CORE"
echo "ValidatorRegistry: $VALIDATOR_REGISTRY"
echo "DynamicIncentives: $DYNAMIC_INCENTIVES"
echo "MaintenanceCoordinator: $MAINTENANCE_COORDINATOR"

# Create environment file
echo -e "${YELLOW}Creating environment file...${NC}"
cat > ../.env << EOF
# Valida Environment Configuration
NODE_ENV=production
PORT=3001

# Database
DB_HOST=localhost
DB_PORT=5432
DB_NAME=valida
DB_USER=valida
DB_PASSWORD=valida123

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Ethereum
RPC_URL=$RPC_URL
PRIVATE_KEY=$PRIVATE_KEY
VALIDA_CORE_ADDRESS=$VALIDA_CORE
VALIDATOR_REGISTRY_ADDRESS=$VALIDATOR_REGISTRY
DYNAMIC_INCENTIVES_ADDRESS=$DYNAMIC_INCENTIVES
MAINTENANCE_COORDINATOR_ADDRESS=$MAINTENANCE_COORDINATOR

# API Keys
ETHERSCAN_API_KEY=$ETHERSCAN_API_KEY
ALCHEMY_API_KEY=$ALCHEMY_API_KEY

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_WS_URL=ws://localhost:3001
NEXT_PUBLIC_VALIDA_CORE_ADDRESS=$VALIDA_CORE
NEXT_PUBLIC_NETWORK=$NETWORK
EOF

# Setup backend
echo -e "${YELLOW}Setting up backend...${NC}"
cd ../backend
npm install

# Setup frontend
echo -e "${YELLOW}Setting up frontend...${NC}"
cd ../frontend
npm install

# Create deployment info file
echo -e "${YELLOW}Creating deployment info...${NC}"
cat > ../deployment-info.md << EOF
# Valida Deployment Information

## Network: $NETWORK
## Deployment Time: $(date)

## Contract Addresses
- ValidaCore: $VALIDA_CORE
- ValidatorRegistry: $VALIDATOR_REGISTRY
- DynamicIncentives: $DYNAMIC_INCENTIVES
- MaintenanceCoordinator: $MAINTENANCE_COORDINATOR

## RPC URL
$RPC_URL

## Frontend URL
http://localhost:3000

## Backend API URL
http://localhost:3001

## Demo Script
Run: node scripts/demo-scenarios.js

## Next Steps
1. Fund the insurance fund with ETH
2. Register test validators
3. Start monitoring service
4. Run demo scenarios
EOF

echo -e "${GREEN}Deployment completed successfully!${NC}"
echo -e "${BLUE}Deployment info saved to: deployment-info.md${NC}"
echo -e "${YELLOW}Next steps:${NC}"
echo "1. Start backend: cd backend && npm run dev"
echo "2. Start frontend: cd frontend && npm run dev"
echo "3. Run demo: node scripts/demo-scenarios.js"
echo -e "${GREEN}Happy hacking! 🚀${NC}"
