// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "forge-std/Script.sol";
import "../src/ValidaCore.sol";

/**
 * @title Deploy
 * @dev Deployment script for Valida contracts
 * @author Valida Team
 */
contract Deploy is Script {
    
    ValidaCore public validaCore;
    
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        
        console.log("Deploying Valida contracts...");
        console.log("Deployer address:", deployer);
        console.log("Deployer balance:", deployer.balance);
        
        vm.startBroadcast(deployerPrivateKey);
        
        // Deploy ValidaCore (which deploys all component contracts)
        validaCore = new ValidaCore();
        
        console.log("ValidaCore deployed at:", address(validaCore));
        console.log("ValidatorRegistry deployed at:", address(validaCore.validatorRegistry()));
        console.log("DynamicIncentives deployed at:", address(validaCore.dynamicIncentives()));
        console.log("MaintenanceCoordinator deployed at:", address(validaCore.maintenanceCoordinator()));
        
        // Initialize with some test data
        _initializeTestData();
        
        vm.stopBroadcast();
        
        console.log("Deployment completed successfully!");
        _printDeploymentInfo();
    }
    
    function _initializeTestData() internal {
        // Add some test validators
        address[] memory testValidators = new address[](3);
        testValidators[0] = 0x1234567890123456789012345678901234567890;
        testValidators[1] = 0x2345678901234567890123456789012345678901;
        testValidators[2] = 0x3456789012345678901234567890123456789012;
        
        // Fund insurance fund
        validaCore.dynamicIncentives().depositToInsuranceFund{value: 10 ether}();
        
        console.log("Test data initialized");
    }
    
    function _printDeploymentInfo() internal view {
        console.log("\n=== DEPLOYMENT INFO ===");
        console.log("ValidaCore:", address(validaCore));
        console.log("ValidatorRegistry:", address(validaCore.validatorRegistry()));
        console.log("DynamicIncentives:", address(validaCore.dynamicIncentives()));
        console.log("MaintenanceCoordinator:", address(validaCore.maintenanceCoordinator()));
        console.log("========================\n");
        
        console.log("Next steps:");
        console.log("1. Fund the insurance fund with ETH");
        console.log("2. Register validators");
        console.log("3. Set up monitoring service");
        console.log("4. Configure alerts");
    }
}
