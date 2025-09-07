// Valida Web3 Integration
class ValidaWeb3 {
    constructor() {
        this.contractAddress = null;
        this.contract = null;
        this.provider = null;
        this.signer = null;
        this.isConnected = false;
    }

    // Contract ABI (simplified)
    getContractABI() {
        return [
            "function updateSystemHealth() external",
            "function getSystemStatus() external view returns (tuple, uint256, uint256, bool)",
            "function authorizedCallers(address) external view returns (bool)",
            "function featureFlags(string) external view returns (bool)",
            "event SystemHealthUpdated(tuple)",
            "event EmergencyAlertTriggered(string, uint256)"
        ];
    }

    // Set contract address
    setContractAddress(address) {
        this.contractAddress = address;
        console.log('📝 Contract address set:', address);
    }

    // Connect to Web3
    async connect() {
        try {
            if (!window.ethereum) {
                throw new Error('MetaMask not installed');
            }

            this.provider = new ethers.BrowserProvider(window.ethereum);
            this.signer = await this.provider.getSigner();
            
            if (this.contractAddress) {
                this.contract = new ethers.Contract(
                    this.contractAddress,
                    this.getContractABI(),
                    this.signer
                );
            }

            this.isConnected = true;
            console.log('✅ Valida Web3 connected!');
            return true;
        } catch (error) {
            console.error('❌ Web3 connection failed:', error);
            return false;
        }
    }

    // Get system status from contract
    async getSystemStatus() {
        if (!this.isConnected || !this.contract) {
            console.log('⚠️ Contract not connected');
            return null;
        }

        try {
            const [health, maintenanceWindows, totalSubsidies, isHealthy] = await this.contract.getSystemStatus();
            
            return {
                activeValidators: Number(health.activeValidators),
                totalStaked: ethers.formatEther(health.totalStaked),
                gasPrice: Number(health.gasPrice) / 1e9, // Convert to gwei
                healthScore: Number(health.healthScore),
                isHealthy: isHealthy,
                maintenanceWindows: Number(maintenanceWindows),
                totalSubsidies: Number(totalSubsidies),
                lastUpdate: new Date(Number(health.lastUpdate) * 1000)
            };
        } catch (error) {
            console.error('Error getting system status:', error);
            return null;
        }
    }

    // Update system health
    async updateSystemHealth() {
        if (!this.isConnected || !this.contract) {
            console.log('⚠️ Contract not connected');
            return false;
        }

        try {
            console.log('🔄 Updating system health...');
            const tx = await this.contract.updateSystemHealth();
            await tx.wait();
            console.log('✅ System health updated!');
            return true;
        } catch (error) {
            console.error('Error updating system health:', error);
            return false;
        }
    }

    // Check if user is authorized
    async isAuthorized() {
        if (!this.isConnected || !this.contract) {
            return false;
        }

        try {
            const address = await this.signer.getAddress();
            return await this.contract.authorizedCallers(address);
        } catch (error) {
            console.error('Error checking authorization:', error);
            return false;
        }
    }
}

// Global instance
window.validaWeb3 = new ValidaWeb3();

console.log('🚀 Valida Web3 Integration loaded!');
console.log('💡 Use window.validaWeb3.setContractAddress("0x...") to set contract address');
console.log('💡 Use window.validaWeb3.connect() to connect to Web3');
