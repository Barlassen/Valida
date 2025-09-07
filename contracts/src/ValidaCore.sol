// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./ValidatorRegistry.sol";
import "./DynamicIncentives.sol";
import "./MaintenanceCoordinator.sol";

/**
 * @title ValidaCore
 * @dev Main coordination contract that integrates all Valida components
 * @author Valida Team
 */
contract ValidaCore is ReentrancyGuard, Ownable {
    
    ValidatorRegistry public validatorRegistry;
    DynamicIncentives public dynamicIncentives;
    MaintenanceCoordinator public maintenanceCoordinator;
    
    struct SystemHealth {
        uint256 activeValidators;
        uint256 totalStaked;
        uint256 gasPrice;
        uint256 insuranceFundBalance;
        bool isEmergencyMode;
        uint256 healthScore;
        uint256 lastUpdate;
    }
    
    struct AlertConfig {
        bool emergencyAlertsEnabled;
        bool maintenanceAlertsEnabled;
        bool economicAlertsEnabled;
        address[] alertRecipients;
    }
    
    mapping(address => bool) public authorizedCallers;
    mapping(string => bool) public featureFlags;
    
    SystemHealth public currentHealth;
    AlertConfig public alertConfig;
    
    uint256 public lastHealthUpdate;
    uint256 public healthUpdateInterval = 5 minutes;
    uint256 public emergencyThreshold = 5;
    
    event SystemHealthUpdated(SystemHealth health);
    event EmergencyAlertTriggered(string reason, uint256 severity);
    event FeatureFlagUpdated(string feature, bool enabled);
    event AuthorizedCallerUpdated(address caller, bool authorized);
    event CrossChainAlertSent(uint256 chainId, string message);
    
    modifier onlyAuthorized() {
        require(
            msg.sender == owner() || authorizedCallers[msg.sender],
            "Not authorized"
        );
        _;
    }
    
    modifier onlyWhenFeatureEnabled(string memory feature) {
        require(featureFlags[feature], "Feature not enabled");
        _;
    }
    
    constructor() {
        // Deploy component contracts
        validatorRegistry = new ValidatorRegistry();
        dynamicIncentives = new DynamicIncentives(address(validatorRegistry));
        maintenanceCoordinator = new MaintenanceCoordinator(address(validatorRegistry));
        
        // Initialize feature flags
        featureFlags["monitoring"] = true;
        featureFlags["alerts"] = true;
        featureFlags["maintenance"] = true;
        featureFlags["incentives"] = true;
        featureFlags["crosschain"] = false;
        
        // Initialize alert config
        alertConfig = AlertConfig({
            emergencyAlertsEnabled: true,
            maintenanceAlertsEnabled: true,
            economicAlertsEnabled: true,
            alertRecipients: new address[](0)
        });
        
        lastHealthUpdate = block.timestamp;
    }
    
    /**
     * @dev Update system health metrics
     */
    function updateSystemHealth() external onlyAuthorized {
        require(
            block.timestamp >= lastHealthUpdate + healthUpdateInterval,
            "Health update too frequent"
        );
        
        uint256 activeValidators = validatorRegistry.getActiveValidatorCount();
        uint256 totalStaked = validatorRegistry.totalStaked();
        uint256 gasPrice = dynamicIncentives.getCurrentGasPrice();
        (uint256 insuranceFundBalance,) = dynamicIncentives.getInsuranceFundStatus();
        bool isEmergencyMode = activeValidators < emergencyThreshold;
        
        // Calculate health score (0-100)
        uint256 healthScore = calculateHealthScore(
            activeValidators,
            gasPrice,
            insuranceFundBalance
        );
        
        currentHealth = SystemHealth({
            activeValidators: activeValidators,
            totalStaked: totalStaked,
            gasPrice: gasPrice,
            insuranceFundBalance: insuranceFundBalance,
            isEmergencyMode: isEmergencyMode,
            healthScore: healthScore,
            lastUpdate: block.timestamp
        });
        
        lastHealthUpdate = block.timestamp;
        
        emit SystemHealthUpdated(currentHealth);
        
        // Trigger alerts if needed
        checkAndTriggerAlerts();
    }
    
    /**
     * @dev Calculate system health score
     */
    function calculateHealthScore(
        uint256 activeValidators,
        uint256 gasPrice,
        uint256 insuranceFundBalance
    ) internal pure returns (uint256) {
        uint256 score = 100;
        
        // Validator count penalty
        if (activeValidators < 5) score -= 50;
        else if (activeValidators < 10) score -= 25;
        else if (activeValidators < 15) score -= 10;
        
        // Gas price penalty
        uint256 gasMultiplier = gasPrice / 20; // Normal gas price is 20 gwei
        if (gasMultiplier > 10) score -= 30;
        else if (gasMultiplier > 5) score -= 20;
        else if (gasMultiplier > 2) score -= 10;
        
        // Insurance fund penalty
        if (insuranceFundBalance < 1 ether) score -= 20;
        else if (insuranceFundBalance < 5 ether) score -= 10;
        
        return score > 0 ? score : 0;
    }
    
    /**
     * @dev Check and trigger alerts based on system health
     */
    function checkAndTriggerAlerts() internal {
        if (currentHealth.isEmergencyMode && alertConfig.emergencyAlertsEnabled) {
            emit EmergencyAlertTriggered(
                "Critical: Active validators below threshold",
                3 // High severity
            );
        }
        
        if (currentHealth.gasPrice > 100 gwei && alertConfig.economicAlertsEnabled) {
            emit EmergencyAlertTriggered(
                "Warning: High gas prices detected",
                2 // Medium severity
            );
        }
        
        if (currentHealth.insuranceFundBalance < 2 ether && alertConfig.economicAlertsEnabled) {
            emit EmergencyAlertTriggered(
                "Warning: Low insurance fund balance",
                2 // Medium severity
            );
        }
    }
    
    /**
     * @dev Process fraud proof with integrated coordination
     * @param validator Validator address
     * @param gasUsed Gas used for fraud proof
     * @param gasPrice Gas price in wei
     */
    function processFraudProof(
        address validator,
        uint256 gasUsed,
        uint256 gasPrice
    ) external onlyAuthorized nonReentrant {
        require(validatorRegistry.isRegistered(validator), "Validator not registered");
        
        // Update fraud proof count
        validatorRegistry.updateFraudProofCount(validator);
        
        // Process rewards through dynamic incentives
        dynamicIncentives.processFraudProofReward(validator, gasUsed, gasPrice);
        
        // Update system health
        if (block.timestamp >= lastHealthUpdate + healthUpdateInterval) {
            updateSystemHealth();
        }
    }
    
    /**
     * @dev Coordinate maintenance across all validators
     * @param validator Validator address
     * @param start Start timestamp
     * @param end End timestamp
     * @param reason Maintenance reason
     */
    function coordinateMaintenance(
        address validator,
        uint256 start,
        uint256 end,
        string memory reason
    ) external onlyAuthorized {
        require(validatorRegistry.isRegistered(validator), "Validator not registered");
        
        // Check if maintenance would create security risk
        uint256 activeValidators = validatorRegistry.getActiveValidatorCount();
        uint256 concurrentMaintenance = maintenanceCoordinator.getConcurrentMaintenanceCount(start, end);
        
        if (activeValidators - concurrentMaintenance < emergencyThreshold) {
            emit EmergencyAlertTriggered(
                "Warning: Maintenance would reduce validators below threshold",
                2
            );
        }
        
        // Schedule maintenance through coordinator
        maintenanceCoordinator.requestMaintenance(start, end, reason);
    }
    
    /**
     * @dev Send cross-chain alert
     * @param chainId Target chain ID
     * @param message Alert message
     */
    function sendCrossChainAlert(
        uint256 chainId,
        string memory message
    ) external onlyAuthorized onlyWhenFeatureEnabled("crosschain") {
        emit CrossChainAlertSent(chainId, message);
    }
    
    /**
     * @dev Get comprehensive system status
     * @return System health and component statuses
     */
    function getSystemStatus() external view returns (
        SystemHealth memory health,
        uint256 maintenanceWindows,
        uint256 totalSubsidies,
        bool isHealthy
    ) {
        health = currentHealth;
        (maintenanceWindows,,,) = maintenanceCoordinator.getMaintenanceStatistics();
        (, totalSubsidies) = dynamicIncentives.getInsuranceFundStatus();
        isHealthy = health.healthScore >= 70 && !health.isEmergencyMode;
        
        return (health, maintenanceWindows, totalSubsidies, isHealthy);
    }
    
    /**
     * @dev Get validator performance metrics
     * @param validator Validator address
     * @return Performance data
     */
    function getValidatorPerformance(address validator) external view returns (
        uint256 id,
        bool isActive,
        bool isOnline,
        uint256 totalRewards,
        uint256 totalSubsidies,
        int256 profitability,
        uint256 fraudProofsSubmitted,
        uint256[] memory maintenanceHistory
    ) {
        (id,,,,,,,) = validatorRegistry.getValidatorStats(validator);
        isActive = validatorRegistry.isRegistered(validator) && validatorRegistry.validators(validator).isActive;
        isOnline = validatorRegistry.isValidatorOnline(validator);
        (totalRewards, totalSubsidies, profitability) = dynamicIncentives.getValidatorIncentiveData(validator);
        fraudProofsSubmitted = validatorRegistry.validators(validator).fraudProofsSubmitted;
        maintenanceHistory = maintenanceCoordinator.getValidatorMaintenanceHistory(validator);
        
        return (id, isActive, isOnline, totalRewards, totalSubsidies, profitability, fraudProofsSubmitted, maintenanceHistory);
    }
    
    /**
     * @dev Set feature flag
     * @param feature Feature name
     * @param enabled Whether feature is enabled
     */
    function setFeatureFlag(string memory feature, bool enabled) external onlyOwner {
        featureFlags[feature] = enabled;
        emit FeatureFlagUpdated(feature, enabled);
    }
    
    /**
     * @dev Set authorized caller
     * @param caller Caller address
     * @param authorized Whether caller is authorized
     */
    function setAuthorizedCaller(address caller, bool authorized) external onlyOwner {
        authorizedCallers[caller] = authorized;
        emit AuthorizedCallerUpdated(caller, authorized);
    }
    
    /**
     * @dev Set emergency threshold
     * @param _emergencyThreshold New emergency threshold
     */
    function setEmergencyThreshold(uint256 _emergencyThreshold) external onlyOwner {
        emergencyThreshold = _emergencyThreshold;
    }
    
    /**
     * @dev Set health update interval
     * @param _interval New interval in seconds
     */
    function setHealthUpdateInterval(uint256 _interval) external onlyOwner {
        healthUpdateInterval = _interval;
    }
    
    /**
     * @dev Update alert configuration
     * @param emergencyAlerts Whether emergency alerts are enabled
     * @param maintenanceAlerts Whether maintenance alerts are enabled
     * @param economicAlerts Whether economic alerts are enabled
     */
    function updateAlertConfig(
        bool emergencyAlerts,
        bool maintenanceAlerts,
        bool economicAlerts
    ) external onlyOwner {
        alertConfig.emergencyAlertsEnabled = emergencyAlerts;
        alertConfig.maintenanceAlertsEnabled = maintenanceAlerts;
        alertConfig.economicAlertsEnabled = economicAlerts;
    }
    
    /**
     * @dev Add alert recipient
     * @param recipient Recipient address
     */
    function addAlertRecipient(address recipient) external onlyOwner {
        alertConfig.alertRecipients.push(recipient);
    }
    
    /**
     * @dev Remove alert recipient
     * @param index Recipient index
     */
    function removeAlertRecipient(uint256 index) external onlyOwner {
        require(index < alertConfig.alertRecipients.length, "Invalid index");
        
        for (uint256 i = index; i < alertConfig.alertRecipients.length - 1; i++) {
            alertConfig.alertRecipients[i] = alertConfig.alertRecipients[i + 1];
        }
        alertConfig.alertRecipients.pop();
    }
    
    /**
     * @dev Emergency pause (circuit breaker)
     */
    function emergencyPause() external onlyOwner {
        featureFlags["monitoring"] = false;
        featureFlags["alerts"] = false;
        featureFlags["maintenance"] = false;
        featureFlags["incentives"] = false;
        
        emit EmergencyAlertTriggered("System paused by owner", 3);
    }
    
    /**
     * @dev Resume system after emergency pause
     */
    function resumeSystem() external onlyOwner {
        featureFlags["monitoring"] = true;
        featureFlags["alerts"] = true;
        featureFlags["maintenance"] = true;
        featureFlags["incentives"] = true;
    }
}
