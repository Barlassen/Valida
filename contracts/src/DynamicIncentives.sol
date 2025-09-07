// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "./ValidatorRegistry.sol";

/**
 * @title DynamicIncentives
 * @dev Manages dynamic economic incentives for validators based on network conditions
 * @author Valida Team
 */
contract DynamicIncentives is ReentrancyGuard, Ownable {
    
    ValidatorRegistry public validatorRegistry;
    
    uint256 public constant BASE_REWARD = 1 ether;
    uint256 public constant NORMAL_GAS_PRICE = 20 gwei;
    uint256 public constant MAX_REWARD_MULTIPLIER = 10;
    uint256 public constant EMERGENCY_MULTIPLIER = 2;
    
    uint256 public insuranceFund;
    uint256 public totalSubsidiesPaid;
    uint256 public emergencyThreshold = 5; // Minimum active validators for emergency mode
    
    struct GasPriceData {
        uint256 price;
        uint256 timestamp;
        bool isReliable;
    }
    
    mapping(address => uint256) public validatorSubsidies;
    mapping(address => uint256) public validatorRewards;
    mapping(uint256 => GasPriceData) public gasPriceHistory;
    
    uint256 public gasPriceUpdateInterval = 1 hours;
    uint256 public lastGasPriceUpdate;
    
    event GasPriceUpdated(uint256 price, uint256 timestamp);
    event RewardCalculated(address indexed validator, uint256 baseReward, uint256 gasMultiplier, uint256 finalReward);
    event SubsidyPaid(address indexed validator, uint256 amount);
    event InsuranceFundDeposited(uint256 amount);
    event InsuranceFundWithdrawn(uint256 amount);
    event EmergencyModeActivated(uint256 activeValidators);
    event EmergencyModeDeactivated(uint256 activeValidators);
    
    modifier onlyValidatorRegistry() {
        require(msg.sender == address(validatorRegistry), "Only ValidatorRegistry can call this");
        _;
    }
    
    constructor(address _validatorRegistry) {
        validatorRegistry = ValidatorRegistry(_validatorRegistry);
    }
    
    /**
     * @dev Calculate fraud proof reward based on current gas price
     * @param currentGasPrice Current gas price in gwei
     * @return Calculated reward amount
     */
    function calculateFraudProofReward(uint256 currentGasPrice) public view returns (uint256) {
        uint256 gasMultiplier = currentGasPrice / NORMAL_GAS_PRICE;
        
        // Cap the multiplier to prevent excessive rewards
        if (gasMultiplier > MAX_REWARD_MULTIPLIER) {
            gasMultiplier = MAX_REWARD_MULTIPLIER;
        }
        
        uint256 adjustedReward = BASE_REWARD * gasMultiplier;
        
        // Apply emergency multiplier if needed
        if (validatorRegistry.getActiveValidatorCount() < emergencyThreshold) {
            adjustedReward = adjustedReward * EMERGENCY_MULTIPLIER;
        }
        
        return adjustedReward;
    }
    
    /**
     * @dev Calculate gas cost for fraud proof
     * @param gasUsed Gas used for fraud proof
     * @param gasPrice Gas price in wei
     * @return Total gas cost
     */
    function calculateFraudProofGasCost(uint256 gasUsed, uint256 gasPrice) public pure returns (uint256) {
        return gasUsed * gasPrice;
    }
    
    /**
     * @dev Subsidize fraud proof gas costs
     * @param validator Validator address
     * @param gasCost Total gas cost to subsidize
     */
    function subsidizeFraudProof(address validator, uint256 gasCost) external onlyValidatorRegistry nonReentrant {
        require(insuranceFund >= gasCost, "Insufficient insurance fund");
        require(validatorRegistry.isRegistered(validator), "Validator not registered");
        
        insuranceFund -= gasCost;
        totalSubsidiesPaid += gasCost;
        validatorSubsidies[validator] += gasCost;
        
        // Transfer subsidy to validator
        payable(validator).transfer(gasCost);
        
        emit SubsidyPaid(validator, gasCost);
    }
    
    /**
     * @dev Process fraud proof reward
     * @param validator Validator address
     * @param gasUsed Gas used for fraud proof
     * @param gasPrice Gas price in wei
     */
    function processFraudProofReward(
        address validator, 
        uint256 gasUsed, 
        uint256 gasPrice
    ) external onlyValidatorRegistry nonReentrant {
        require(validatorRegistry.isRegistered(validator), "Validator not registered");
        
        uint256 gasCost = calculateFraudProofGasCost(gasUsed, gasPrice);
        uint256 gasPriceGwei = gasPrice / 1e9;
        uint256 reward = calculateFraudProofReward(gasPriceGwei);
        
        // If gas cost exceeds reward, subsidize the difference
        if (gasCost > reward) {
            uint256 subsidy = gasCost - reward;
            if (insuranceFund >= subsidy) {
                subsidizeFraudProof(validator, subsidy);
            }
        }
        
        // Pay the reward
        validatorRewards[validator] += reward;
        validatorRegistry.updateValidatorRewards(validator, reward);
        
        emit RewardCalculated(validator, BASE_REWARD, gasPriceGwei / NORMAL_GAS_PRICE, reward);
    }
    
    /**
     * @dev Update gas price data
     * @param gasPrice Current gas price in gwei
     * @param isReliable Whether the gas price data is reliable
     */
    function updateGasPrice(uint256 gasPrice, bool isReliable) external onlyOwner {
        require(block.timestamp >= lastGasPriceUpdate + gasPriceUpdateInterval, "Too frequent update");
        
        gasPriceHistory[block.timestamp] = GasPriceData({
            price: gasPrice,
            timestamp: block.timestamp,
            isReliable: isReliable
        });
        
        lastGasPriceUpdate = block.timestamp;
        
        emit GasPriceUpdated(gasPrice, block.timestamp);
    }
    
    /**
     * @dev Get current gas price from history
     * @return Current gas price in gwei
     */
    function getCurrentGasPrice() public view returns (uint256) {
        if (lastGasPriceUpdate == 0) {
            return NORMAL_GAS_PRICE;
        }
        
        GasPriceData memory latest = gasPriceHistory[lastGasPriceUpdate];
        return latest.isReliable ? latest.price : NORMAL_GAS_PRICE;
    }
    
    /**
     * @dev Check if emergency mode should be activated
     * @return True if emergency mode should be active
     */
    function shouldActivateEmergencyMode() public view returns (bool) {
        return validatorRegistry.getActiveValidatorCount() < emergencyThreshold;
    }
    
    /**
     * @dev Get validator profitability for fraud proof
     * @param validator Validator address
     * @param gasUsed Estimated gas usage
     * @return Profitability score (positive = profitable)
     */
    function getValidatorProfitability(address validator, uint256 gasUsed) public view returns (int256) {
        uint256 gasPrice = getCurrentGasPrice() * 1e9; // Convert to wei
        uint256 gasCost = calculateFraudProofGasCost(gasUsed, gasPrice);
        uint256 reward = calculateFraudProofReward(getCurrentGasPrice());
        
        return int256(reward) - int256(gasCost);
    }
    
    /**
     * @dev Deposit to insurance fund
     */
    function depositToInsuranceFund() external payable onlyOwner {
        insuranceFund += msg.value;
        emit InsuranceFundDeposited(msg.value);
    }
    
    /**
     * @dev Withdraw from insurance fund (emergency only)
     * @param amount Amount to withdraw
     */
    function withdrawFromInsuranceFund(uint256 amount) external onlyOwner {
        require(amount <= insuranceFund, "Insufficient insurance fund");
        insuranceFund -= amount;
        payable(owner()).transfer(amount);
        emit InsuranceFundWithdrawn(amount);
    }
    
    /**
     * @dev Set emergency threshold
     * @param _emergencyThreshold New emergency threshold
     */
    function setEmergencyThreshold(uint256 _emergencyThreshold) external onlyOwner {
        emergencyThreshold = _emergencyThreshold;
    }
    
    /**
     * @dev Set gas price update interval
     * @param _interval New interval in seconds
     */
    function setGasPriceUpdateInterval(uint256 _interval) external onlyOwner {
        gasPriceUpdateInterval = _interval;
    }
    
    /**
     * @dev Get insurance fund status
     * @return Current balance and total subsidies paid
     */
    function getInsuranceFundStatus() external view returns (uint256 balance, uint256 totalSubsidies) {
        return (insuranceFund, totalSubsidiesPaid);
    }
    
    /**
     * @dev Get validator incentive data
     * @param validator Validator address
     * @return Total rewards and subsidies received
     */
    function getValidatorIncentiveData(address validator) external view returns (
        uint256 totalRewards,
        uint256 totalSubsidies,
        int256 currentProfitability
    ) {
        uint256 gasUsed = 500000; // Estimated gas for fraud proof
        return (
            validatorRewards[validator],
            validatorSubsidies[validator],
            getValidatorProfitability(validator, gasUsed)
        );
    }
    
    /**
     * @dev Calculate optimal fraud proof timing
     * @return Best time to submit fraud proof (timestamp)
     */
    function calculateOptimalFraudProofTiming() external view returns (uint256) {
        // Simple implementation - could be enhanced with ML predictions
        uint256 currentGasPrice = getCurrentGasPrice();
        
        if (currentGasPrice <= NORMAL_GAS_PRICE * 2) {
            return block.timestamp; // Submit immediately
        } else {
            return block.timestamp + 1 hours; // Wait for gas to decrease
        }
    }
    
    /**
     * @dev Get economic health metrics
     * @return Health score and recommendations
     */
    function getEconomicHealthMetrics() external view returns (
        uint256 healthScore,
        bool isEmergencyMode,
        uint256 avgGasPrice,
        uint256 insuranceFundRatio
    ) {
        isEmergencyMode = shouldActivateEmergencyMode();
        avgGasPrice = getCurrentGasPrice();
        
        // Calculate health score (0-100)
        uint256 activeValidators = validatorRegistry.getActiveValidatorCount();
        uint256 gasMultiplier = avgGasPrice / NORMAL_GAS_PRICE;
        
        healthScore = 100;
        if (activeValidators < emergencyThreshold) healthScore -= 50;
        if (gasMultiplier > 5) healthScore -= 30;
        if (insuranceFund < 10 ether) healthScore -= 20;
        
        insuranceFundRatio = (insuranceFund * 100) / (totalSubsidiesPaid + 1);
        
        return (healthScore, isEmergencyMode, avgGasPrice, insuranceFundRatio);
    }
}
