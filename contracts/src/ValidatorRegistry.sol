// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Counters.sol";

/**
 * @title ValidatorRegistry
 * @dev Manages validator registration, status tracking, and coordination
 * @author Valida Team
 */
contract ValidatorRegistry is ReentrancyGuard, Ownable {
    using Counters for Counters.Counter;
    
    Counters.Counter private _validatorIdCounter;
    
    struct ValidatorInfo {
        uint256 id;
        address validatorAddress;
        bytes32 clientVersion;
        uint256 lastHeartbeat;
        uint256 maintenanceStart;
        uint256 maintenanceEnd;
        bool isActive;
        uint256 stakingAmount;
        uint256 totalRewards;
        uint256 fraudProofsSubmitted;
        uint256 lastMaintenance;
    }
    
    struct MaintenanceWindow {
        uint256 start;
        uint256 end;
        address[] scheduledValidators;
        bool isEmergency;
    }
    
    mapping(address => ValidatorInfo) public validators;
    mapping(uint256 => MaintenanceWindow) public maintenanceWindows;
    mapping(address => bool) public isRegistered;
    
    address[] public validatorList;
    uint256 public minActiveValidators = 5;
    uint256 public minStakingAmount = 1 ether;
    uint256 public heartbeatTimeout = 1 hours;
    uint256 public maxConcurrentMaintenance = 3; // Max 30% offline
    
    uint256 public totalStaked;
    uint256 public activeValidatorCount;
    
    event ValidatorRegistered(address indexed validator, uint256 id, bytes32 clientVersion);
    event ValidatorDeregistered(address indexed validator);
    event HeartbeatUpdated(address indexed validator, uint256 timestamp);
    event MaintenanceScheduled(address indexed validator, uint256 start, uint256 end);
    event MaintenanceCompleted(address indexed validator);
    event EmergencyAlert(uint256 activeCount, uint256 requiredCount);
    event ValidatorRewarded(address indexed validator, uint256 amount);
    
    modifier onlyRegisteredValidator() {
        require(isRegistered[msg.sender], "Validator not registered");
        _;
    }
    
    modifier onlyActiveValidator() {
        require(validators[msg.sender].isActive, "Validator not active");
        _;
    }
    
    constructor() {
        _validatorIdCounter.increment(); // Start from 1
    }
    
    /**
     * @dev Register a new validator
     * @param clientVersion The client software version hash
     */
    function registerValidator(bytes32 clientVersion) external payable nonReentrant {
        require(!isRegistered[msg.sender], "Validator already registered");
        require(msg.value >= minStakingAmount, "Insufficient staking amount");
        
        uint256 validatorId = _validatorIdCounter.current();
        _validatorIdCounter.increment();
        
        validators[msg.sender] = ValidatorInfo({
            id: validatorId,
            validatorAddress: msg.sender,
            clientVersion: clientVersion,
            lastHeartbeat: block.timestamp,
            maintenanceStart: 0,
            maintenanceEnd: 0,
            isActive: true,
            stakingAmount: msg.value,
            totalRewards: 0,
            fraudProofsSubmitted: 0,
            lastMaintenance: 0
        });
        
        isRegistered[msg.sender] = true;
        validatorList.push(msg.sender);
        activeValidatorCount++;
        totalStaked += msg.value;
        
        emit ValidatorRegistered(msg.sender, validatorId, clientVersion);
    }
    
    /**
     * @dev Update validator heartbeat
     */
    function updateHeartbeat() external onlyRegisteredValidator {
        validators[msg.sender].lastHeartbeat = block.timestamp;
        emit HeartbeatUpdated(msg.sender, block.timestamp);
    }
    
    /**
     * @dev Schedule maintenance window
     * @param start Start timestamp
     * @param end End timestamp
     */
    function scheduleMaintenance(uint256 start, uint256 end) external onlyRegisteredValidator {
        require(start > block.timestamp, "Maintenance must be in the future");
        require(end > start, "Invalid maintenance window");
        require(end - start <= 24 hours, "Maintenance window too long");
        
        // Check concurrent maintenance limit
        uint256 concurrentCount = getConcurrentMaintenanceCount(start, end);
        require(concurrentCount < maxConcurrentMaintenance, "Too many concurrent maintenance windows");
        
        validators[msg.sender].maintenanceStart = start;
        validators[msg.sender].maintenanceEnd = end;
        
        // Add to maintenance window tracking
        uint256 windowId = uint256(keccak256(abi.encodePacked(msg.sender, start, end)));
        maintenanceWindows[windowId].start = start;
        maintenanceWindows[windowId].end = end;
        maintenanceWindows[windowId].scheduledValidators.push(msg.sender);
        
        emit MaintenanceScheduled(msg.sender, start, end);
    }
    
    /**
     * @dev Complete maintenance
     */
    function completeMaintenance() external onlyRegisteredValidator {
        require(validators[msg.sender].maintenanceStart > 0, "No maintenance scheduled");
        require(block.timestamp >= validators[msg.sender].maintenanceStart, "Maintenance not started");
        
        validators[msg.sender].lastMaintenance = block.timestamp;
        validators[msg.sender].maintenanceStart = 0;
        validators[msg.sender].maintenanceEnd = 0;
        
        emit MaintenanceCompleted(msg.sender);
    }
    
    /**
     * @dev Deregister validator (emergency only)
     */
    function deregisterValidator() external onlyRegisteredValidator {
        require(validators[msg.sender].isActive, "Validator already inactive");
        
        validators[msg.sender].isActive = false;
        isRegistered[msg.sender] = false;
        activeValidatorCount--;
        totalStaked -= validators[msg.sender].stakingAmount;
        
        // Return staked amount
        payable(msg.sender).transfer(validators[msg.sender].stakingAmount);
        
        emit ValidatorDeregistered(msg.sender);
    }
    
    /**
     * @dev Get active validator count
     */
    function getActiveValidatorCount() public view returns (uint256) {
        return activeValidatorCount;
    }
    
    /**
     * @dev Get concurrent maintenance count for a time window
     */
    function getConcurrentMaintenanceCount(uint256 start, uint256 end) public view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 0; i < validatorList.length; i++) {
            address validator = validatorList[i];
            if (validators[validator].isActive && 
                validators[validator].maintenanceStart > 0 &&
                validators[validator].maintenanceStart < end &&
                validators[validator].maintenanceEnd > start) {
                count++;
            }
        }
        return count;
    }
    
    /**
     * @dev Check if validator is online (heartbeat within timeout)
     */
    function isValidatorOnline(address validator) public view returns (bool) {
        if (!isRegistered[validator] || !validators[validator].isActive) {
            return false;
        }
        return block.timestamp - validators[validator].lastHeartbeat <= heartbeatTimeout;
    }
    
    /**
     * @dev Get all active validators
     */
    function getActiveValidators() public view returns (address[] memory) {
        address[] memory activeValidators = new address[](activeValidatorCount);
        uint256 index = 0;
        
        for (uint256 i = 0; i < validatorList.length; i++) {
            address validator = validatorList[i];
            if (validators[validator].isActive && isValidatorOnline(validator)) {
                activeValidators[index] = validator;
                index++;
            }
        }
        
        return activeValidators;
    }
    
    /**
     * @dev Emergency alert when active validators below threshold
     */
    function checkEmergencyCondition() external {
        if (activeValidatorCount < minActiveValidators) {
            emit EmergencyAlert(activeValidatorCount, minActiveValidators);
        }
    }
    
    /**
     * @dev Update validator rewards
     */
    function updateValidatorRewards(address validator, uint256 amount) external onlyOwner {
        require(isRegistered[validator], "Validator not registered");
        validators[validator].totalRewards += amount;
        emit ValidatorRewarded(validator, amount);
    }
    
    /**
     * @dev Update fraud proof count
     */
    function updateFraudProofCount(address validator) external onlyOwner {
        require(isRegistered[validator], "Validator not registered");
        validators[validator].fraudProofsSubmitted++;
    }
    
    /**
     * @dev Set minimum active validators (owner only)
     */
    function setMinActiveValidators(uint256 _minActiveValidators) external onlyOwner {
        minActiveValidators = _minActiveValidators;
    }
    
    /**
     * @dev Set heartbeat timeout (owner only)
     */
    function setHeartbeatTimeout(uint256 _heartbeatTimeout) external onlyOwner {
        heartbeatTimeout = _heartbeatTimeout;
    }
    
    /**
     * @dev Set maximum concurrent maintenance (owner only)
     */
    function setMaxConcurrentMaintenance(uint256 _maxConcurrentMaintenance) external onlyOwner {
        maxConcurrentMaintenance = _maxConcurrentMaintenance;
    }
    
    /**
     * @dev Get validator statistics
     */
    function getValidatorStats(address validator) external view returns (
        uint256 id,
        bytes32 clientVersion,
        uint256 lastHeartbeat,
        bool isActive,
        uint256 stakingAmount,
        uint256 totalRewards,
        uint256 fraudProofsSubmitted,
        bool isOnline
    ) {
        ValidatorInfo memory info = validators[validator];
        return (
            info.id,
            info.clientVersion,
            info.lastHeartbeat,
            info.isActive,
            info.stakingAmount,
            info.totalRewards,
            info.fraudProofsSubmitted,
            isValidatorOnline(validator)
        );
    }
}
