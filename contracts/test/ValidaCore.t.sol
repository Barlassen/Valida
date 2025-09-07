// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Test.sol";
import "../src/ValidaCore.sol";
import "../src/ValidatorRegistry.sol";
import "../src/DynamicIncentives.sol";
import "../src/MaintenanceCoordinator.sol";

contract ValidaCoreTest is Test {
    
    ValidaCore public validaCore;
    ValidatorRegistry public validatorRegistry;
    DynamicIncentives public dynamicIncentives;
    MaintenanceCoordinator public maintenanceCoordinator;
    
    address public owner;
    address public validator1;
    address public validator2;
    address public validator3;
    
    function setUp() public {
        owner = address(this);
        validator1 = makeAddr("validator1");
        validator2 = makeAddr("validator2");
        validator3 = makeAddr("validator3");
        
        // Deploy ValidaCore
        validaCore = new ValidaCore();
        validatorRegistry = validaCore.validatorRegistry();
        dynamicIncentives = validaCore.dynamicIncentives();
        maintenanceCoordinator = validaCore.maintenanceCoordinator();
        
        // Fund the insurance fund
        vm.deal(address(validaCore), 100 ether);
        validaCore.dynamicIncentives().depositToInsuranceFund{value: 10 ether}();
    }
    
    function testInitialDeployment() public {
        assertTrue(address(validaCore) != address(0));
        assertTrue(address(validatorRegistry) != address(0));
        assertTrue(address(dynamicIncentives) != address(0));
        assertTrue(address(maintenanceCoordinator) != address(0));
    }
    
    function testValidatorRegistration() public {
        // Register validators
        vm.deal(validator1, 2 ether);
        vm.deal(validator2, 2 ether);
        vm.deal(validator3, 2 ether);
        
        vm.prank(validator1);
        validatorRegistry.registerValidator{value: 1 ether}(keccak256("client-v1.0.0"));
        
        vm.prank(validator2);
        validatorRegistry.registerValidator{value: 1 ether}(keccak256("client-v1.0.0"));
        
        vm.prank(validator3);
        validatorRegistry.registerValidator{value: 1 ether}(keccak256("client-v1.0.0"));
        
        assertEq(validatorRegistry.getActiveValidatorCount(), 3);
        assertTrue(validatorRegistry.isRegistered(validator1));
        assertTrue(validatorRegistry.isRegistered(validator2));
        assertTrue(validatorRegistry.isRegistered(validator3));
    }
    
    function testSystemHealthUpdate() public {
        // Register validators first
        testValidatorRegistration();
        
        // Update system health
        validaCore.updateSystemHealth();
        
        (ValidaCore.SystemHealth memory health,,,) = validaCore.getSystemStatus();
        
        assertEq(health.activeValidators, 3);
        assertTrue(health.totalStaked > 0);
        assertFalse(health.isEmergencyMode);
        assertTrue(health.healthScore > 0);
    }
    
    function testFraudProofProcessing() public {
        // Register validators first
        testValidatorRegistration();
        
        // Process fraud proof
        uint256 gasUsed = 500000;
        uint256 gasPrice = 20 gwei;
        
        validaCore.processFraudProof(validator1, gasUsed, gasPrice);
        
        // Check validator performance
        (,,,,,int256 profitability,,) = validaCore.getValidatorPerformance(validator1);
        assertTrue(profitability >= 0); // Should be profitable at normal gas prices
    }
    
    function testMaintenanceCoordination() public {
        // Register validators first
        testValidatorRegistration();
        
        // Request maintenance
        uint256 start = block.timestamp + 1 hours;
        uint256 end = start + 2 hours;
        
        vm.prank(validator1);
        maintenanceCoordinator.requestMaintenance(start, end, "Client update");
        
        // Approve maintenance
        validaCore.coordinateMaintenance(validator1, start, end, "Client update");
        
        // Check maintenance was scheduled
        uint256[] memory history = maintenanceCoordinator.getValidatorMaintenanceHistory(validator1);
        assertTrue(history.length > 0);
    }
    
    function testEmergencyMode() public {
        // Register only 2 validators (below threshold of 5)
        vm.deal(validator1, 2 ether);
        vm.deal(validator2, 2 ether);
        
        vm.prank(validator1);
        validatorRegistry.registerValidator{value: 1 ether}(keccak256("client-v1.0.0"));
        
        vm.prank(validator2);
        validatorRegistry.registerValidator{value: 1 ether}(keccak256("client-v1.0.0"));
        
        // Update system health
        validaCore.updateSystemHealth();
        
        (ValidaCore.SystemHealth memory health,,,) = validaCore.getSystemStatus();
        assertTrue(health.isEmergencyMode);
        assertTrue(health.healthScore < 50);
    }
    
    function testFeatureFlags() public {
        // Test feature flag management
        validaCore.setFeatureFlag("crosschain", true);
        assertTrue(validaCore.featureFlags("crosschain"));
        
        validaCore.setFeatureFlag("crosschain", false);
        assertFalse(validaCore.featureFlags("crosschain"));
    }
    
    function testAuthorizedCallers() public {
        address newCaller = makeAddr("newCaller");
        
        // Add authorized caller
        validaCore.setAuthorizedCaller(newCaller, true);
        assertTrue(validaCore.authorizedCallers(newCaller));
        
        // Remove authorized caller
        validaCore.setAuthorizedCaller(newCaller, false);
        assertFalse(validaCore.authorizedCallers(newCaller));
    }
    
    function testEmergencyPause() public {
        // Pause system
        validaCore.emergencyPause();
        
        assertFalse(validaCore.featureFlags("monitoring"));
        assertFalse(validaCore.featureFlags("alerts"));
        assertFalse(validaCore.featureFlags("maintenance"));
        assertFalse(validaCore.featureFlags("incentives"));
        
        // Resume system
        validaCore.resumeSystem();
        
        assertTrue(validaCore.featureFlags("monitoring"));
        assertTrue(validaCore.featureFlags("alerts"));
        assertTrue(validaCore.featureFlags("maintenance"));
        assertTrue(validaCore.featureFlags("incentives"));
    }
    
    function testCrossChainAlert() public {
        // Enable crosschain feature
        validaCore.setFeatureFlag("crosschain", true);
        
        // Send cross-chain alert
        validaCore.sendCrossChainAlert(1, "Test alert message");
        
        // This would emit an event in a real implementation
        // For now, we just verify the function doesn't revert
    }
    
    function testValidatorPerformance() public {
        // Register validators first
        testValidatorRegistration();
        
        // Get validator performance
        (uint256 id, bool isActive, bool isOnline, uint256 totalRewards, uint256 totalSubsidies, int256 profitability, uint256 fraudProofsSubmitted, uint256[] memory maintenanceHistory) = validaCore.getValidatorPerformance(validator1);
        
        assertTrue(id > 0);
        assertTrue(isActive);
        assertTrue(isOnline);
        assertEq(totalRewards, 0);
        assertEq(totalSubsidies, 0);
        assertEq(fraudProofsSubmitted, 0);
        assertEq(maintenanceHistory.length, 0);
    }
    
    function testSystemStatus() public {
        // Register validators first
        testValidatorRegistration();
        
        // Get system status
        (ValidaCore.SystemHealth memory health, uint256 maintenanceWindows, uint256 totalSubsidies, bool isHealthy) = validaCore.getSystemStatus();
        
        assertEq(health.activeValidators, 3);
        assertTrue(health.totalStaked > 0);
        assertFalse(health.isEmergencyMode);
        assertTrue(health.healthScore > 0);
        assertEq(maintenanceWindows, 0);
        assertEq(totalSubsidies, 0);
        assertTrue(isHealthy);
    }
}
