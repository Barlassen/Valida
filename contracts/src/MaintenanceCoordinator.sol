// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "./ValidatorRegistry.sol";

/**
 * @title MaintenanceCoordinator
 * @dev Coordinates validator maintenance windows to prevent security vulnerabilities
 * @author Valida Team
 */
contract MaintenanceCoordinator is ReentrancyGuard, Ownable {
    
    ValidatorRegistry public validatorRegistry;
    
    struct MaintenanceWindow {
        uint256 id;
        uint256 start;
        uint256 end;
        address[] scheduledValidators;
        bool isEmergency;
        bool isCompleted;
        string reason;
        uint256 createdAt;
    }
    
    struct MaintenanceRequest {
        address validator;
        uint256 requestedStart;
        uint256 requestedEnd;
        string reason;
        bool isApproved;
        bool isEmergency;
        uint256 submittedAt;
    }
    
    mapping(uint256 => MaintenanceWindow) public maintenanceWindows;
    mapping(address => MaintenanceRequest) public maintenanceRequests;
    mapping(address => uint256[]) public validatorMaintenanceHistory;
    
    uint256 public nextMaintenanceId = 1;
    uint256 public maxConcurrentMaintenance = 3; // Max 30% offline
    uint256 public minMaintenanceGap = 2 hours; // Minimum gap between maintenance windows
    uint256 public maxMaintenanceDuration = 24 hours;
    uint256 public emergencyMaintenanceThreshold = 2; // Max concurrent emergency maintenance
    
    uint256 public totalMaintenanceWindows;
    uint256 public totalEmergencyMaintenances;
    
    event MaintenanceRequested(address indexed validator, uint256 start, uint256 end, string reason);
    event MaintenanceApproved(uint256 indexed windowId, address indexed validator, uint256 start, uint256 end);
    event MaintenanceRejected(address indexed validator, string reason);
    event MaintenanceCompleted(uint256 indexed windowId, address indexed validator);
    event EmergencyMaintenanceDeclared(uint256 indexed windowId, address indexed validator);
    event MaintenanceRescheduled(uint256 indexed windowId, uint256 newStart, uint256 newEnd);
    event MaintenanceOverlapDetected(uint256 windowId1, uint256 windowId2, uint256 overlapDuration);
    
    modifier onlyRegisteredValidator() {
        require(validatorRegistry.isRegistered(msg.sender), "Validator not registered");
        _;
    }
    
    constructor(address _validatorRegistry) {
        validatorRegistry = ValidatorRegistry(_validatorRegistry);
    }
    
    /**
     * @dev Request maintenance window
     * @param start Start timestamp
     * @param end End timestamp
     * @param reason Reason for maintenance
     */
    function requestMaintenance(
        uint256 start,
        uint256 end,
        string memory reason
    ) external onlyRegisteredValidator {
        require(start > block.timestamp, "Maintenance must be in the future");
        require(end > start, "Invalid maintenance window");
        require(end - start <= maxMaintenanceDuration, "Maintenance window too long");
        require(bytes(reason).length > 0, "Reason required");
        
        // Check for existing pending request
        require(!maintenanceRequests[msg.sender].isApproved, "Maintenance already approved");
        
        maintenanceRequests[msg.sender] = MaintenanceRequest({
            validator: msg.sender,
            requestedStart: start,
            requestedEnd: end,
            reason: reason,
            isApproved: false,
            isEmergency: false,
            submittedAt: block.timestamp
        });
        
        emit MaintenanceRequested(msg.sender, start, end, reason);
    }
    
    /**
     * @dev Approve maintenance request
     * @param validator Validator address
     * @param start Start timestamp
     * @param end End timestamp
     */
    function approveMaintenance(
        address validator,
        uint256 start,
        uint256 end
    ) external onlyOwner {
        MaintenanceRequest memory request = maintenanceRequests[validator];
        require(request.validator != address(0), "No maintenance request found");
        require(!request.isApproved, "Maintenance already approved");
        
        // Check concurrent maintenance limit
        uint256 concurrentCount = getConcurrentMaintenanceCount(start, end);
        require(concurrentCount < maxConcurrentMaintenance, "Too many concurrent maintenance windows");
        
        // Check minimum gap requirement
        require(isValidMaintenanceGap(validator, start), "Insufficient gap from previous maintenance");
        
        uint256 windowId = nextMaintenanceId++;
        maintenanceWindows[windowId] = MaintenanceWindow({
            id: windowId,
            start: start,
            end: end,
            scheduledValidators: new address[](1),
            isEmergency: false,
            isCompleted: false,
            reason: request.reason,
            createdAt: block.timestamp
        });
        
        maintenanceWindows[windowId].scheduledValidators[0] = validator;
        maintenanceRequests[validator].isApproved = true;
        validatorMaintenanceHistory[validator].push(windowId);
        totalMaintenanceWindows++;
        
        emit MaintenanceApproved(windowId, validator, start, end);
    }
    
    /**
     * @dev Reject maintenance request
     * @param validator Validator address
     * @param reason Rejection reason
     */
    function rejectMaintenance(address validator, string memory reason) external onlyOwner {
        require(maintenanceRequests[validator].validator != address(0), "No maintenance request found");
        require(!maintenanceRequests[validator].isApproved, "Maintenance already approved");
        
        delete maintenanceRequests[validator];
        emit MaintenanceRejected(validator, reason);
    }
    
    /**
     * @dev Complete maintenance
     * @param windowId Maintenance window ID
     */
    function completeMaintenance(uint256 windowId) external onlyRegisteredValidator {
        MaintenanceWindow storage window = maintenanceWindows[windowId];
        require(window.id != 0, "Maintenance window not found");
        require(!window.isCompleted, "Maintenance already completed");
        require(block.timestamp >= window.start, "Maintenance not started");
        
        // Verify validator is in this maintenance window
        bool isValidatorInWindow = false;
        for (uint256 i = 0; i < window.scheduledValidators.length; i++) {
            if (window.scheduledValidators[i] == msg.sender) {
                isValidatorInWindow = true;
                break;
            }
        }
        require(isValidatorInWindow, "Validator not in this maintenance window");
        
        window.isCompleted = true;
        
        emit MaintenanceCompleted(windowId, msg.sender);
    }
    
    /**
     * @dev Declare emergency maintenance
     * @param start Start timestamp
     * @param end End timestamp
     * @param reason Emergency reason
     */
    function declareEmergencyMaintenance(
        uint256 start,
        uint256 end,
        string memory reason
    ) external onlyRegisteredValidator {
        require(start <= block.timestamp + 1 hours, "Emergency maintenance must be soon");
        require(end > start, "Invalid maintenance window");
        require(end - start <= 6 hours, "Emergency maintenance too long");
        
        // Check emergency maintenance limit
        uint256 emergencyCount = getConcurrentEmergencyMaintenanceCount(start, end);
        require(emergencyCount < emergencyMaintenanceThreshold, "Too many emergency maintenances");
        
        uint256 windowId = nextMaintenanceId++;
        maintenanceWindows[windowId] = MaintenanceWindow({
            id: windowId,
            start: start,
            end: end,
            scheduledValidators: new address[](1),
            isEmergency: true,
            isCompleted: false,
            reason: reason,
            createdAt: block.timestamp
        });
        
        maintenanceWindows[windowId].scheduledValidators[0] = msg.sender;
        validatorMaintenanceHistory[msg.sender].push(windowId);
        totalMaintenanceWindows++;
        totalEmergencyMaintenances++;
        
        emit EmergencyMaintenanceDeclared(windowId, msg.sender);
    }
    
    /**
     * @dev Reschedule maintenance window
     * @param windowId Maintenance window ID
     * @param newStart New start timestamp
     * @param newEnd New end timestamp
     */
    function rescheduleMaintenance(
        uint256 windowId,
        uint256 newStart,
        uint256 newEnd
    ) external onlyOwner {
        MaintenanceWindow storage window = maintenanceWindows[windowId];
        require(window.id != 0, "Maintenance window not found");
        require(!window.isCompleted, "Maintenance already completed");
        require(newStart > block.timestamp, "New start must be in the future");
        require(newEnd > newStart, "Invalid maintenance window");
        
        window.start = newStart;
        window.end = newEnd;
        
        emit MaintenanceRescheduled(windowId, newStart, newEnd);
    }
    
    /**
     * @dev Get concurrent maintenance count for a time window
     * @param start Start timestamp
     * @param end End timestamp
     * @return Number of concurrent maintenance windows
     */
    function getConcurrentMaintenanceCount(uint256 start, uint256 end) public view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 1; i < nextMaintenanceId; i++) {
            MaintenanceWindow memory window = maintenanceWindows[i];
            if (!window.isCompleted && 
                window.start < end && 
                window.end > start) {
                count++;
            }
        }
        return count;
    }
    
    /**
     * @dev Get concurrent emergency maintenance count
     * @param start Start timestamp
     * @param end End timestamp
     * @return Number of concurrent emergency maintenance windows
     */
    function getConcurrentEmergencyMaintenanceCount(uint256 start, uint256 end) public view returns (uint256) {
        uint256 count = 0;
        for (uint256 i = 1; i < nextMaintenanceId; i++) {
            MaintenanceWindow memory window = maintenanceWindows[i];
            if (!window.isCompleted && 
                window.isEmergency &&
                window.start < end && 
                window.end > start) {
                count++;
            }
        }
        return count;
    }
    
    /**
     * @dev Check if maintenance gap is valid
     * @param validator Validator address
     * @param start New maintenance start time
     * @return True if gap is sufficient
     */
    function isValidMaintenanceGap(address validator, uint256 start) public view returns (bool) {
        uint256[] memory history = validatorMaintenanceHistory[validator];
        if (history.length == 0) return true;
        
        // Get the most recent completed maintenance
        for (uint256 i = history.length; i > 0; i--) {
            MaintenanceWindow memory window = maintenanceWindows[history[i-1]];
            if (window.isCompleted) {
                return start >= window.end + minMaintenanceGap;
            }
        }
        
        return true;
    }
    
    /**
     * @dev Detect maintenance overlaps
     * @param start Start timestamp
     * @param end End timestamp
     * @return Array of overlapping window IDs
     */
    function detectMaintenanceOverlaps(uint256 start, uint256 end) public view returns (uint256[] memory) {
        uint256[] memory overlaps = new uint256[](maxConcurrentMaintenance);
        uint256 overlapCount = 0;
        
        for (uint256 i = 1; i < nextMaintenanceId && overlapCount < maxConcurrentMaintenance; i++) {
            MaintenanceWindow memory window = maintenanceWindows[i];
            if (!window.isCompleted && 
                window.start < end && 
                window.end > start) {
                overlaps[overlapCount] = window.id;
                overlapCount++;
            }
        }
        
        // Resize array to actual overlap count
        uint256[] memory result = new uint256[](overlapCount);
        for (uint256 i = 0; i < overlapCount; i++) {
            result[i] = overlaps[i];
        }
        
        return result;
    }
    
    /**
     * @dev Get maintenance statistics
     * @return Total windows, emergency count, and average duration
     */
    function getMaintenanceStatistics() external view returns (
        uint256 totalWindows,
        uint256 emergencyCount,
        uint256 averageDuration,
        uint256 completionRate
    ) {
        totalWindows = totalMaintenanceWindows;
        emergencyCount = totalEmergencyMaintenances;
        
        uint256 totalDuration = 0;
        uint256 completedCount = 0;
        
        for (uint256 i = 1; i < nextMaintenanceId; i++) {
            MaintenanceWindow memory window = maintenanceWindows[i];
            totalDuration += (window.end - window.start);
            if (window.isCompleted) {
                completedCount++;
            }
        }
        
        averageDuration = totalWindows > 0 ? totalDuration / totalWindows : 0;
        completionRate = totalWindows > 0 ? (completedCount * 100) / totalWindows : 0;
        
        return (totalWindows, emergencyCount, averageDuration, completionRate);
    }
    
    /**
     * @dev Get validator maintenance history
     * @param validator Validator address
     * @return Array of maintenance window IDs
     */
    function getValidatorMaintenanceHistory(address validator) external view returns (uint256[] memory) {
        return validatorMaintenanceHistory[validator];
    }
    
    /**
     * @dev Set maximum concurrent maintenance
     * @param _maxConcurrentMaintenance New maximum concurrent maintenance
     */
    function setMaxConcurrentMaintenance(uint256 _maxConcurrentMaintenance) external onlyOwner {
        maxConcurrentMaintenance = _maxConcurrentMaintenance;
    }
    
    /**
     * @dev Set minimum maintenance gap
     * @param _minMaintenanceGap New minimum gap in seconds
     */
    function setMinMaintenanceGap(uint256 _minMaintenanceGap) external onlyOwner {
        minMaintenanceGap = _minMaintenanceGap;
    }
    
    /**
     * @dev Set maximum maintenance duration
     * @param _maxMaintenanceDuration New maximum duration in seconds
     */
    function setMaxMaintenanceDuration(uint256 _maxMaintenanceDuration) external onlyOwner {
        maxMaintenanceDuration = _maxMaintenanceDuration;
    }
    
    /**
     * @dev Set emergency maintenance threshold
     * @param _emergencyMaintenanceThreshold New emergency threshold
     */
    function setEmergencyMaintenanceThreshold(uint256 _emergencyMaintenanceThreshold) external onlyOwner {
        emergencyMaintenanceThreshold = _emergencyMaintenanceThreshold;
    }
}
