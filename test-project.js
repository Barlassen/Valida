#!/usr/bin/env node

/**
 * Valida Project Test Script
 * Tests the project structure and basic functionality
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Valida Project Test Script');
console.log('=============================\n');

// Test project structure
function testProjectStructure() {
  console.log('📁 Testing project structure...');
  
  const requiredFiles = [
    'package.json',
    'README.md',
    'contracts/src/ValidaCore.sol',
    'contracts/src/ValidatorRegistry.sol',
    'contracts/src/DynamicIncentives.sol',
    'contracts/src/MaintenanceCoordinator.sol',
    'backend/package.json',
    'backend/src/index.js',
    'frontend/package.json',
    'frontend/src/pages/index.tsx',
    'scripts/demo-scenarios.js',
    'HACKATHON_QUICKSTART.md'
  ];

  const missingFiles = [];
  
  for (const file of requiredFiles) {
    if (!fs.existsSync(file)) {
      missingFiles.push(file);
    }
  }

  if (missingFiles.length === 0) {
    console.log('✅ All required files present');
  } else {
    console.log('❌ Missing files:');
    missingFiles.forEach(file => console.log(`   - ${file}`));
  }

  return missingFiles.length === 0;
}

// Test contract syntax
function testContractSyntax() {
  console.log('\n📄 Testing contract syntax...');
  
  const contractFiles = [
    'contracts/src/ValidaCore.sol',
    'contracts/src/ValidatorRegistry.sol',
    'contracts/src/DynamicIncentives.sol',
    'contracts/src/MaintenanceCoordinator.sol'
  ];

  let syntaxErrors = 0;

  for (const file of contractFiles) {
    try {
      const content = fs.readFileSync(file, 'utf8');
      
      // Basic syntax checks
      if (!content.includes('pragma solidity')) {
        console.log(`❌ ${file}: Missing pragma directive`);
        syntaxErrors++;
      } else if (!content.includes('contract')) {
        console.log(`❌ ${file}: No contract definition found`);
        syntaxErrors++;
      } else if (!content.includes('function')) {
        console.log(`❌ ${file}: No functions found`);
        syntaxErrors++;
      } else {
        console.log(`✅ ${file}: Basic syntax OK`);
      }
    } catch (error) {
      console.log(`❌ ${file}: Error reading file - ${error.message}`);
      syntaxErrors++;
    }
  }

  return syntaxErrors === 0;
}

// Test backend structure
function testBackendStructure() {
  console.log('\n🔧 Testing backend structure...');
  
  const backendFiles = [
    'backend/src/index.js',
    'backend/src/services/monitoring.js',
    'backend/src/services/validaMonitor.js',
    'backend/src/services/gasPriceMonitor.js',
    'backend/src/services/validatorMonitor.js',
    'backend/src/services/alertService.js',
    'backend/src/routes/index.js',
    'backend/src/middleware/errorHandler.js',
    'backend/src/middleware/rateLimiter.js',
    'backend/src/utils/logger.js',
    'backend/src/database/connection.js',
    'backend/src/database/redis.js'
  ];

  let missingFiles = 0;

  for (const file of backendFiles) {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}`);
    } else {
      console.log(`❌ ${file}: Missing`);
      missingFiles++;
    }
  }

  return missingFiles === 0;
}

// Test frontend structure
function testFrontendStructure() {
  console.log('\n🎨 Testing frontend structure...');
  
  const frontendFiles = [
    'frontend/src/pages/index.tsx',
    'frontend/src/components/dashboard/SystemHealthCard.tsx',
    'frontend/src/hooks/useSystemData.ts',
    'frontend/src/hooks/useWebSocket.ts'
  ];

  let missingFiles = 0;

  for (const file of frontendFiles) {
    if (fs.existsSync(file)) {
      console.log(`✅ ${file}`);
    } else {
      console.log(`❌ ${file}: Missing`);
      missingFiles++;
    }
  }

  return missingFiles === 0;
}

// Test demo scenarios
function testDemoScenarios() {
  console.log('\n🎭 Testing demo scenarios...');
  
  try {
    const demoContent = fs.readFileSync('scripts/demo-scenarios.js', 'utf8');
    
    if (demoContent.includes('scenario1_MultiL2Attack') &&
        demoContent.includes('scenario2_InfrastructureCrisis') &&
        demoContent.includes('scenario3_AIFraudDetection')) {
      console.log('✅ Demo scenarios present');
      return true;
    } else {
      console.log('❌ Demo scenarios incomplete');
      return false;
    }
  } catch (error) {
    console.log(`❌ Error reading demo scenarios: ${error.message}`);
    return false;
  }
}

// Test documentation
function testDocumentation() {
  console.log('\n📚 Testing documentation...');
  
  const docFiles = [
    'README.md',
    'HACKATHON_QUICKSTART.md'
  ];

  let missingDocs = 0;

  for (const file of docFiles) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.length > 100) {
        console.log(`✅ ${file}: Present and substantial`);
      } else {
        console.log(`❌ ${file}: Too short`);
        missingDocs++;
      }
    } else {
      console.log(`❌ ${file}: Missing`);
      missingDocs++;
    }
  }

  return missingDocs === 0;
}

// Run all tests
function runAllTests() {
  const results = {
    projectStructure: testProjectStructure(),
    contractSyntax: testContractSyntax(),
    backendStructure: testBackendStructure(),
    frontendStructure: testFrontendStructure(),
    demoScenarios: testDemoScenarios(),
    documentation: testDocumentation()
  };

  console.log('\n📊 Test Results Summary');
  console.log('========================');
  
  const totalTests = Object.keys(results).length;
  const passedTests = Object.values(results).filter(Boolean).length;
  
  Object.entries(results).forEach(([test, passed]) => {
    console.log(`${passed ? '✅' : '❌'} ${test}: ${passed ? 'PASSED' : 'FAILED'}`);
  });

  console.log(`\nOverall: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('\n🎉 All tests passed! Project is ready for hackathon!');
  } else {
    console.log('\n⚠️  Some tests failed. Please fix the issues before proceeding.');
  }

  return passedTests === totalTests;
}

// Main execution
if (require.main === module) {
  runAllTests();
}

module.exports = {
  testProjectStructure,
  testContractSyntax,
  testBackendStructure,
  testFrontendStructure,
  testDemoScenarios,
  testDocumentation,
  runAllTests
};
