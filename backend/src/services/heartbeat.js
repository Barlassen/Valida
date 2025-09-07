const WebSocket = require('ws');
const axios = require('axios');

/**
 * Heartbeat Monitoring Service
 * Validator'ların online durumunu çift taraflı heartbeat ile takip eder
 */
class HeartbeatMonitor {
    constructor() {
        this.validators = new Map();
        this.pingTimeouts = new Map();
        this.heartbeatInterval = 30000; // 30 saniye
        this.pingInterval = 60000; // 1 dakika
        this.timeoutThreshold = 120000; // 2 dakika
        this.maxMissedHeartbeats = 3;
        
        this.startHeartbeatMonitoring();
        this.startPingPongSystem();
    }
    
    /**
     * Validator'ı sisteme kaydet
     */
    registerValidator(validatorAddress, clientVersion, nodeId) {
        this.validators.set(validatorAddress, {
            address: validatorAddress,
            clientVersion,
            nodeId,
            lastHeartbeat: Date.now(),
            lastPing: 0,
            lastPong: 0,
            isOnline: true,
            missedHeartbeats: 0,
            responseTime: 0,
            registeredAt: Date.now()
        });
        
        console.log(`✅ Validator registered: ${validatorAddress}`);
        this.broadcastStatusUpdate();
    }
    
    /**
     * Validator'dan heartbeat al
     */
    receiveHeartbeat(validatorAddress, responseTime = 0) {
        const validator = this.validators.get(validatorAddress);
        if (!validator) {
            console.log(`❌ Unknown validator: ${validatorAddress}`);
            return false;
        }
        
        const currentTime = Date.now();
        validator.lastHeartbeat = currentTime;
        validator.missedHeartbeats = 0;
        validator.responseTime = responseTime;
        
        if (!validator.isOnline) {
            validator.isOnline = true;
            console.log(`🟢 Validator online: ${validatorAddress}`);
            this.broadcastStatusUpdate();
        }
        
        console.log(`💓 Heartbeat received from ${validatorAddress} (${responseTime}ms)`);
        return true;
    }
    
    /**
     * Validator'a ping gönder
     */
    sendPing(validatorAddress) {
        const validator = this.validators.get(validatorAddress);
        if (!validator || !validator.isOnline) {
            return false;
        }
        
        const pingId = `ping_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const pingTime = Date.now();
        
        validator.lastPing = pingTime;
        this.pingTimeouts.set(pingId, {
            validatorAddress,
            pingTime,
            timeout: setTimeout(() => {
                this.handlePingTimeout(validatorAddress, pingId);
            }, this.timeoutThreshold)
        });
        
        // Validator'a ping gönder (WebSocket veya HTTP)
        this.sendPingToValidator(validatorAddress, pingId);
        
        console.log(`📡 Ping sent to ${validatorAddress}: ${pingId}`);
        return true;
    }
    
    /**
     * Validator'dan pong al
     */
    receivePong(validatorAddress, pingId) {
        const validator = this.validators.get(validatorAddress);
        if (!validator) {
            return false;
        }
        
        const pingData = this.pingTimeouts.get(pingId);
        if (!pingData) {
            console.log(`❌ Invalid ping ID: ${pingId}`);
            return false;
        }
        
        const responseTime = Date.now() - pingData.pingTime;
        validator.lastPong = Date.now();
        validator.responseTime = responseTime;
        
        // Timeout'u temizle
        clearTimeout(pingData.timeout);
        this.pingTimeouts.delete(pingId);
        
        console.log(`🏓 Pong received from ${validatorAddress}: ${responseTime}ms`);
        return true;
    }
    
    /**
     * Ping timeout handler
     */
    handlePingTimeout(validatorAddress, pingId) {
        const validator = this.validators.get(validatorAddress);
        if (!validator) return;
        
        validator.missedHeartbeats++;
        console.log(`⏰ Ping timeout for ${validatorAddress} (${validator.missedHeartbeats}/${this.maxMissedHeartbeats})`);
        
        if (validator.missedHeartbeats >= this.maxMissedHeartbeats) {
            validator.isOnline = false;
            console.log(`🔴 Validator offline: ${validatorAddress}`);
            this.broadcastStatusUpdate();
        }
        
        this.pingTimeouts.delete(pingId);
    }
    
    /**
     * Heartbeat monitoring başlat
     */
    startHeartbeatMonitoring() {
        setInterval(() => {
            this.checkValidatorStatus();
        }, this.heartbeatInterval);
        
        console.log('🔄 Heartbeat monitoring started');
    }
    
    /**
     * Ping-pong sistemi başlat
     */
    startPingPongSystem() {
        setInterval(() => {
            this.sendPingsToAllValidators();
        }, this.pingInterval);
        
        console.log('🏓 Ping-pong system started');
    }
    
    /**
     * Tüm validator'lara ping gönder
     */
    sendPingsToAllValidators() {
        for (const [address, validator] of this.validators) {
            if (validator.isOnline) {
                this.sendPing(address);
            }
        }
    }
    
    /**
     * Validator durumlarını kontrol et
     */
    checkValidatorStatus() {
        const currentTime = Date.now();
        
        for (const [address, validator] of this.validators) {
            // Heartbeat timeout kontrolü
            if (currentTime - validator.lastHeartbeat > this.timeoutThreshold) {
                if (validator.isOnline) {
                    validator.isOnline = false;
                    validator.missedHeartbeats++;
                    console.log(`🔴 Validator offline (heartbeat timeout): ${address}`);
                    this.broadcastStatusUpdate();
                }
            }
            
            // Ping-pong timeout kontrolü
            if (validator.lastPing > 0 && 
                currentTime - validator.lastPong > this.timeoutThreshold) {
                if (validator.isOnline) {
                    validator.isOnline = false;
                    validator.missedHeartbeats++;
                    console.log(`🔴 Validator offline (ping timeout): ${address}`);
                    this.broadcastStatusUpdate();
                }
            }
        }
    }
    
    /**
     * Validator'a ping gönder (WebSocket veya HTTP)
     */
    async sendPingToValidator(validatorAddress, pingId) {
        try {
            // WebSocket bağlantısı varsa
            if (this.validatorWebSockets && this.validatorWebSockets.has(validatorAddress)) {
                const ws = this.validatorWebSockets.get(validatorAddress);
                ws.send(JSON.stringify({
                    type: 'ping',
                    pingId,
                    timestamp: Date.now()
                }));
            } else {
                // HTTP fallback
                await axios.post(`http://${validatorAddress}/api/heartbeat/ping`, {
                    pingId,
                    timestamp: Date.now()
                });
            }
        } catch (error) {
            console.log(`❌ Failed to send ping to ${validatorAddress}:`, error.message);
        }
    }
    
    /**
     * Durum güncellemesini yayınla
     */
    broadcastStatusUpdate() {
        const status = this.getSystemStatus();
        
        // WebSocket ile tüm bağlı istemcilere gönder
        if (this.broadcastCallback) {
            this.broadcastCallback({
                type: 'heartbeat_status',
                data: status
            });
        }
        
        console.log(`📊 System status: ${status.onlineValidators}/${status.totalValidators} online`);
    }
    
    /**
     * Sistem durumunu al
     */
    getSystemStatus() {
        const validators = Array.from(this.validators.values());
        const onlineValidators = validators.filter(v => v.isOnline);
        const offlineValidators = validators.filter(v => !v.isOnline);
        
        return {
            totalValidators: validators.length,
            onlineValidators: onlineValidators.length,
            offlineValidators: offlineValidators.length,
            healthScore: validators.length > 0 ? 
                Math.round((onlineValidators.length * 100) / validators.length) : 0,
            validators: validators.map(v => ({
                address: v.address,
                isOnline: v.isOnline,
                lastHeartbeat: v.lastHeartbeat,
                responseTime: v.responseTime,
                missedHeartbeats: v.missedHeartbeats,
                clientVersion: v.clientVersion
            }))
        };
    }
    
    /**
     * Validator bilgilerini al
     */
    getValidatorInfo(validatorAddress) {
        return this.validators.get(validatorAddress);
    }
    
    /**
     * Broadcast callback'i ayarla
     */
    setBroadcastCallback(callback) {
        this.broadcastCallback = callback;
    }
    
    /**
     * Validator WebSocket bağlantılarını yönet
     */
    addValidatorWebSocket(validatorAddress, ws) {
        if (!this.validatorWebSockets) {
            this.validatorWebSockets = new Map();
        }
        this.validatorWebSockets.set(validatorAddress, ws);
    }
    
    removeValidatorWebSocket(validatorAddress) {
        if (this.validatorWebSockets) {
            this.validatorWebSockets.delete(validatorAddress);
        }
    }
}

module.exports = HeartbeatMonitor;
