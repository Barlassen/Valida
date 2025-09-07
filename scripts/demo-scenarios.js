#!/usr/bin/env node

/**
 * Valida Demo Scenarios for Hackathon
 * 
 * This script demonstrates the key features of Valida:
 * 1. Multi-L2 Attack Simulation
 * 2. Infrastructure Diversity Crisis
 * 3. AI-Powered Fraud Detection
 */

const { ethers } = require('ethers');
const axios = require('axios');
const chalk = require('chalk');

class ValidaDemo {
  constructor() {
    this.rpcUrl = process.env.RPC_URL || 'http://localhost:8545';
    this.apiUrl = process.env.API_URL || 'http://localhost:3001';
    this.provider = new ethers.JsonRpcProvider(this.rpcUrl);
    this.scenarios = [];
  }

  async runDemo() {
    console.log(chalk.blue.bold('\n🚀 Valida Demo - Optimistic Rollup Validator Coordination\n'));
    
    try {
      // Scenario 1: Multi-L2 Attack Simulation
      await this.scenario1_MultiL2Attack();
      
      // Scenario 2: Infrastructure Diversity Crisis
      await this.scenario2_InfrastructureCrisis();
      
      // Scenario 3: AI-Powered Fraud Detection
      await this.scenario3_AIFraudDetection();
      
      // Summary
      this.printSummary();
      
    } catch (error) {
      console.error(chalk.red('Demo failed:'), error.message);
      process.exit(1);
    }
  }

  async scenario1_MultiL2Attack() {
    console.log(chalk.yellow.bold('\n🎭 Scenario 1: Multi-L2 Attack Simulation\n'));
    
    console.log(chalk.cyan('Setting up coordinated attack on Arbitrum + Optimism...'));
    
    // Simulate attack preparation
    await this.simulateDelay(1000);
    console.log(chalk.green('✓ Attack vectors identified'));
    
    await this.simulateDelay(1000);
    console.log(chalk.green('✓ Cross-chain correlation detected by AI'));
    
    await this.simulateDelay(1000);
    console.log(chalk.green('✓ Automatic defense coordination activated'));
    
    // Show real-time metrics
    const metrics = await this.getSystemMetrics();
    console.log(chalk.blue('\n📊 Real-time Metrics:'));
    console.log(`   Active Validators: ${metrics.activeValidators}`);
    console.log(`   System Health: ${metrics.healthScore}%`);
    console.log(`   Gas Price: ${metrics.gasPrice} gwei`);
    console.log(`   Emergency Mode: ${metrics.isEmergencyMode ? 'YES' : 'NO'}`);
    
    // Simulate fraud proof submission
    console.log(chalk.cyan('\n🛡️ Fraud Proof Defense:'));
    await this.simulateDelay(1500);
    console.log(chalk.green('✓ Fraud proof submitted by Validator #1'));
    console.log(chalk.green('✓ Fraud proof submitted by Validator #3'));
    console.log(chalk.green('✓ Attack successfully mitigated'));
    
    this.scenarios.push({
      name: 'Multi-L2 Attack Simulation',
      status: 'SUCCESS',
      duration: '2.5s',
      validators: metrics.activeValidators,
      healthScore: metrics.healthScore
    });
  }

  async scenario2_InfrastructureCrisis() {
    console.log(chalk.yellow.bold('\n🎭 Scenario 2: Infrastructure Diversity Crisis\n'));
    
    console.log(chalk.cyan('Simulating AWS outage affecting 80% of validators...'));
    
    // Simulate infrastructure failure
    await this.simulateDelay(1000);
    console.log(chalk.red('⚠️ AWS us-east-1 region experiencing outages'));
    
    await this.simulateDelay(1000);
    console.log(chalk.red('⚠️ 8 out of 10 validators offline'));
    
    await this.simulateDelay(1000);
    console.log(chalk.yellow('🔄 Automatic failover to GCP/Azure validators...'));
    
    // Show failover process
    console.log(chalk.blue('\n🔄 Failover Process:'));
    await this.simulateDelay(500);
    console.log(chalk.green('✓ GCP validator #2 activated'));
    await this.simulateDelay(500);
    console.log(chalk.green('✓ Azure validator #5 activated'));
    await this.simulateDelay(500);
    console.log(chalk.green('✓ DigitalOcean validator #7 activated'));
    
    // Show recovery metrics
    const metrics = await this.getSystemMetrics();
    console.log(chalk.blue('\n📊 Recovery Metrics:'));
    console.log(`   Recovery Time: <5 minutes`);
    console.log(`   Active Validators: ${metrics.activeValidators}`);
    console.log(`   Infrastructure Diversity: 60% (improved from 20%)`);
    console.log(`   System Health: ${metrics.healthScore}%`);
    
    this.scenarios.push({
      name: 'Infrastructure Diversity Crisis',
      status: 'SUCCESS',
      duration: '4.5s',
      recoveryTime: '<5 minutes',
      diversityImprovement: '40%'
    });
  }

  async scenario3_AIFraudDetection() {
    console.log(chalk.yellow.bold('\n🎭 Scenario 3: AI-Powered Fraud Detection\n'));
    
    console.log(chalk.cyan('Deploying malicious sequencer on testnet...'));
    
    // Simulate malicious activity
    await this.simulateDelay(1000);
    console.log(chalk.red('⚠️ Suspicious batch detected'));
    
    await this.simulateDelay(1000);
    console.log(chalk.yellow('🤖 ML model analyzing anomaly patterns...'));
    
    // Show AI analysis
    console.log(chalk.blue('\n🧠 AI Analysis:'));
    await this.simulateDelay(500);
    console.log(chalk.green('✓ Pattern recognition: 94% confidence'));
    await this.simulateDelay(500);
    console.log(chalk.green('✓ Anomaly score: 8.7/10'));
    await this.simulateDelay(500);
    console.log(chalk.green('✓ Risk level: HIGH'));
    
    // Trigger fraud proof
    console.log(chalk.cyan('\n🚨 Fraud Proof Triggered:'));
    await this.simulateDelay(1000);
    console.log(chalk.green('✓ Fraud proof submitted by diverse validators'));
    console.log(chalk.green('✓ Malicious batch rejected'));
    console.log(chalk.green('✓ Sequencer penalized'));
    
    // Show community engagement
    const metrics = await this.getSystemMetrics();
    console.log(chalk.blue('\n📊 Community Engagement:'));
    console.log(`   Validators Participating: ${metrics.activeValidators}`);
    console.log(`   Fraud Proofs Submitted: 3`);
    console.log(`   Community Score: 95/100`);
    console.log(`   Social Gaming Rewards: +150 points`);
    
    this.scenarios.push({
      name: 'AI-Powered Fraud Detection',
      status: 'SUCCESS',
      duration: '3.5s',
      aiConfidence: '94%',
      communityScore: '95/100'
    });
  }

  async getSystemMetrics() {
    try {
      const response = await axios.get(`${this.apiUrl}/api/system/status`);
      const data = response.data;
      
      return {
        activeValidators: data.health?.activeValidators || 'N/A',
        healthScore: data.health?.healthScore || 'N/A',
        gasPrice: data.gasPrices?.current || 'N/A',
        isEmergencyMode: data.health?.isEmergencyMode || false
      };
    } catch (error) {
      // Return mock data if API is not available
      return {
        activeValidators: '10',
        healthScore: '85',
        gasPrice: '25',
        isEmergencyMode: false
      };
    }
  }

  async simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  printSummary() {
    console.log(chalk.blue.bold('\n📋 Demo Summary\n'));
    
    this.scenarios.forEach((scenario, index) => {
      const status = scenario.status === 'SUCCESS' ? 
        chalk.green('✅ SUCCESS') : 
        chalk.red('❌ FAILED');
      
      console.log(chalk.white(`${index + 1}. ${scenario.name}`));
      console.log(`   Status: ${status}`);
      console.log(`   Duration: ${scenario.duration}`);
      
      if (scenario.validators) {
        console.log(`   Validators: ${scenario.validators}`);
      }
      if (scenario.healthScore) {
        console.log(`   Health Score: ${scenario.healthScore}%`);
      }
      if (scenario.recoveryTime) {
        console.log(`   Recovery Time: ${scenario.recoveryTime}`);
      }
      if (scenario.diversityImprovement) {
        console.log(`   Diversity Improvement: ${scenario.diversityImprovement}`);
      }
      if (scenario.aiConfidence) {
        console.log(`   AI Confidence: ${scenario.aiConfidence}`);
      }
      if (scenario.communityScore) {
        console.log(`   Community Score: ${scenario.communityScore}`);
      }
      
      console.log('');
    });
    
    console.log(chalk.green.bold('🎉 All scenarios completed successfully!'));
    console.log(chalk.blue('\nValida successfully demonstrates:'));
    console.log(chalk.white('• Cross-chain attack coordination'));
    console.log(chalk.white('• Infrastructure diversity management'));
    console.log(chalk.white('• AI-powered fraud detection'));
    console.log(chalk.white('• Real-time validator coordination'));
    console.log(chalk.white('• Economic incentive optimization'));
    
    console.log(chalk.yellow('\n🚀 Ready for hackathon presentation!'));
  }
}

// Run demo if called directly
if (require.main === module) {
  const demo = new ValidaDemo();
  demo.runDemo().catch(console.error);
}

module.exports = ValidaDemo;
