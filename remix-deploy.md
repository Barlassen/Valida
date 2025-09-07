# Valida Smart Contract Deployment Guide

## 🚀 Remix IDE ile Deploy Etme

### 1. Remix IDE'ye Git
- https://remix.ethereum.org/ adresine git
- "New File" butonuna tıkla
- Dosya adı: `ValidaCore.sol`

### 2. Contract Kodunu Kopyala
Aşağıdaki contract kodunu kopyala ve Remix'e yapıştır:

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract ValidaCore is ReentrancyGuard, Ownable {
    
    struct SystemHealth {
        uint256 activeValidators;
        uint256 totalStaked;
        uint256 gasPrice;
        uint256 insuranceFundBalance;
        bool isEmergencyMode;
        uint256 healthScore;
        uint256 lastUpdate;
    }
    
    mapping(address => bool) public authorizedCallers;
    mapping(string => bool) public featureFlags;
    
    SystemHealth public currentHealth;
    
    uint256 public lastHealthUpdate;
    uint256 public healthUpdateInterval = 5 minutes;
    uint256 public emergencyThreshold = 5;
    
    event SystemHealthUpdated(SystemHealth health);
    event EmergencyAlertTriggered(string reason, uint256 severity);
    
    constructor() {
        // Initialize feature flags
        featureFlags["monitoring"] = true;
        featureFlags["alerts"] = true;
        featureFlags["maintenance"] = true;
        featureFlags["incentives"] = true;
        
        lastHealthUpdate = block.timestamp;
    }
    
    function updateSystemHealth() external onlyAuthorized {
        require(
            block.timestamp >= lastHealthUpdate + healthUpdateInterval,
            "Health update too frequent"
        );
        
        // Mock data for demo
        currentHealth = SystemHealth({
            activeValidators: 12,
            totalStaked: 25.5 ether,
            gasPrice: 247 gwei,
            insuranceFundBalance: 5.2 ether,
            isEmergencyMode: false,
            healthScore: 85,
            lastUpdate: block.timestamp
        });
        
        lastHealthUpdate = block.timestamp;
        emit SystemHealthUpdated(currentHealth);
    }
    
    function getSystemStatus() external view returns (
        SystemHealth memory health,
        uint256 maintenanceWindows,
        uint256 totalSubsidies,
        bool isHealthy
    ) {
        health = currentHealth;
        maintenanceWindows = 2;
        totalSubsidies = 1000;
        isHealthy = health.healthScore >= 70 && !health.isEmergencyMode;
        
        return (health, maintenanceWindows, totalSubsidies, isHealthy);
    }
    
    modifier onlyAuthorized() {
        require(
            msg.sender == owner() || authorizedCallers[msg.sender],
            "Not authorized"
        );
        _;
    }
}
```

### 3. Compile Et
- Solidity compiler'ı seç (0.8.19+)
- "Compile ValidaCore.sol" butonuna tıkla
- Hata yoksa ✅ işareti görünür

### 4. Deploy Et
- "Deploy & Run Transactions" sekmesine git
- Environment: "Injected Provider - MetaMask" seç
- Network: Sepolia Testnet seç
- "Deploy" butonuna tıkla
- MetaMask'tan transaction'ı onayla

### 5. Contract Adresini Al
- Deploy edilen contract'ın adresini kopyala
- Bu adresi dashboard'a ekleyeceğiz

## 📝 Sonraki Adımlar
1. Contract adresini al
2. Dashboard'ı güncelle
3. Gerçek Web3 entegrasyonu yap
4. Test et!

## 🔗 Faydalı Linkler
- Remix IDE: https://remix.ethereum.org/
- Sepolia Faucet: https://sepoliafaucet.com/
- MetaMask: https://metamask.io/
