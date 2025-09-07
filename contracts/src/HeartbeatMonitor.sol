// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title HeartbeatMonitor
 * @dev Çift taraflı heartbeat sistemi ile validator online durumu tespiti
 * @author Valida Team
 */
contract HeartbeatMonitor is ReentrancyGuard, Ownable {
    
    struct HeartbeatData {
        uint256 lastHeartbeat;           // Son heartbeat zamanı
        uint256 lastPing;                // Son ping zamanı
        uint256 lastPong;                // Son pong zamanı
        bool isOnline;                   // Online durumu
        uint256 missedHeartbeats;        // Kaçırılan heartbeat sayısı
        uint256 responseTime;            // Yanıt süresi (ms)
        string clientVersion;            // Client versiyonu
        bytes32 nodeId;                  // Node ID
    }
    
    struct HeartbeatConfig {
        uint256 heartbeatInterval;       // Heartbeat aralığı (saniye)
        uint256 pingInterval;            // Ping aralığı (saniye)
        uint256 timeoutThreshold;        // Timeout eşiği (saniye)
        uint256 maxMissedHeartbeats;     // Maksimum kaçırılan heartbeat
        bool enableBidirectional;        // Çift taraflı kontrol
    }
    
    mapping(address => HeartbeatData) public validators;
    mapping(address => bool) public authorizedValidators;
    mapping(bytes32 => uint256) public pingTimestamps;
    
    HeartbeatConfig public config;
    
    uint256 public totalValidators;
    uint256 public onlineValidators;
    uint256 public offlineValidators;
    
    event HeartbeatReceived(address indexed validator, uint256 timestamp, uint256 responseTime);
    event PingSent(address indexed validator, bytes32 pingId, uint256 timestamp);
    event PongReceived(address indexed validator, bytes32 pingId, uint256 responseTime);
    event ValidatorOnline(address indexed validator);
    event ValidatorOffline(address indexed validator, uint256 missedHeartbeats);
    event HeartbeatConfigUpdated(HeartbeatConfig newConfig);
    
    constructor() {
        config = HeartbeatConfig({
            heartbeatInterval: 30,       // 30 saniye
            pingInterval: 60,            // 1 dakika
            timeoutThreshold: 120,       // 2 dakika
            maxMissedHeartbeats: 3,      // 3 kez kaçırma
            enableBidirectional: true    // Çift taraflı aktif
        });
    }
    
    /**
     * @dev Validator'ı sisteme kaydet
     */
    function registerValidator(
        string memory clientVersion,
        bytes32 nodeId
    ) external {
        require(authorizedValidators[msg.sender], "Unauthorized validator");
        require(validators[msg.sender].lastHeartbeat == 0, "Validator already registered");
        
        validators[msg.sender] = HeartbeatData({
            lastHeartbeat: block.timestamp,
            lastPing: 0,
            lastPong: 0,
            isOnline: true,
            missedHeartbeats: 0,
            responseTime: 0,
            clientVersion: clientVersion,
            nodeId: nodeId
        });
        
        totalValidators++;
        onlineValidators++;
        
        emit ValidatorOnline(msg.sender);
        emit HeartbeatReceived(msg.sender, block.timestamp, 0);
    }
    
    /**
     * @dev Validator'dan heartbeat al
     */
    function receiveHeartbeat() external {
        require(authorizedValidators[msg.sender], "Unauthorized validator");
        require(validators[msg.sender].lastHeartbeat > 0, "Validator not registered");
        
        uint256 currentTime = block.timestamp;
        uint256 responseTime = 0;
        
        // Eğer ping-pong sistemi aktifse, yanıt süresini hesapla
        if (config.enableBidirectional && validators[msg.sender].lastPing > 0) {
            responseTime = currentTime - validators[msg.sender].lastPing;
            validators[msg.sender].responseTime = responseTime;
        }
        
        validators[msg.sender].lastHeartbeat = currentTime;
        validators[msg.sender].missedHeartbeats = 0;
        
        if (!validators[msg.sender].isOnline) {
            validators[msg.sender].isOnline = true;
            onlineValidators++;
            offlineValidators--;
            emit ValidatorOnline(msg.sender);
        }
        
        emit HeartbeatReceived(msg.sender, currentTime, responseTime);
    }
    
    /**
     * @dev Validator'a ping gönder
     */
    function sendPing(address validator) external onlyOwner {
        require(authorizedValidators[validator], "Unauthorized validator");
        require(validators[validator].lastHeartbeat > 0, "Validator not registered");
        
        bytes32 pingId = keccak256(abi.encodePacked(validator, block.timestamp, block.number));
        pingTimestamps[pingId] = block.timestamp;
        
        validators[validator].lastPing = block.timestamp;
        
        emit PingSent(validator, pingId, block.timestamp);
    }
    
    /**
     * @dev Validator'dan pong al
     */
    function receivePong(bytes32 pingId) external {
        require(authorizedValidators[msg.sender], "Unauthorized validator");
        require(validators[msg.sender].lastHeartbeat > 0, "Validator not registered");
        require(pingTimestamps[pingId] > 0, "Invalid ping ID");
        
        uint256 responseTime = block.timestamp - pingTimestamps[pingId];
        validators[msg.sender].lastPong = block.timestamp;
        validators[msg.sender].responseTime = responseTime;
        
        // Ping ID'yi temizle
        delete pingTimestamps[pingId];
        
        emit PongReceived(msg.sender, pingId, responseTime);
    }
    
    /**
     * @dev Validator'ların durumunu kontrol et
     */
    function checkValidatorStatus() external {
        uint256 currentTime = block.timestamp;
        
        for (uint256 i = 0; i < totalValidators; i++) {
            address validator = getValidatorByIndex(i);
            if (validator == address(0)) continue;
            
            HeartbeatData storage validatorData = validators[validator];
            
            // Heartbeat timeout kontrolü
            if (currentTime - validatorData.lastHeartbeat > config.timeoutThreshold) {
                if (validatorData.isOnline) {
                    validatorData.isOnline = false;
                    onlineValidators--;
                    offlineValidators++;
                    emit ValidatorOffline(validator, validatorData.missedHeartbeats);
                }
                validatorData.missedHeartbeats++;
            }
            
            // Çift taraflı kontrol
            if (config.enableBidirectional) {
                if (validatorData.lastPing > 0 && 
                    currentTime - validatorData.lastPong > config.timeoutThreshold) {
                    if (validatorData.isOnline) {
                        validatorData.isOnline = false;
                        onlineValidators--;
                        offlineValidators++;
                        emit ValidatorOffline(validator, validatorData.missedHeartbeats);
                    }
                }
            }
        }
    }
    
    /**
     * @dev Validator'ı yetkilendir
     */
    function authorizeValidator(address validator) external onlyOwner {
        authorizedValidators[validator] = true;
    }
    
    /**
     * @dev Validator yetkisini kaldır
     */
    function revokeValidator(address validator) external onlyOwner {
        authorizedValidators[validator] = false;
        if (validators[validator].isOnline) {
            validators[validator].isOnline = false;
            onlineValidators--;
            offlineValidators++;
        }
    }
    
    /**
     * @dev Heartbeat konfigürasyonunu güncelle
     */
    function updateConfig(HeartbeatConfig memory newConfig) external onlyOwner {
        config = newConfig;
        emit HeartbeatConfigUpdated(newConfig);
    }
    
    /**
     * @dev Validator bilgilerini al
     */
    function getValidatorInfo(address validator) external view returns (HeartbeatData memory) {
        return validators[validator];
    }
    
    /**
     * @dev Sistem durumunu al
     */
    function getSystemStatus() external view returns (
        uint256 _totalValidators,
        uint256 _onlineValidators,
        uint256 _offlineValidators,
        uint256 _healthScore
    ) {
        _totalValidators = totalValidators;
        _onlineValidators = onlineValidators;
        _offlineValidators = offlineValidators;
        _healthScore = totalValidators > 0 ? (onlineValidators * 100) / totalValidators : 0;
    }
    
    /**
     * @dev Validator'ı index ile al (basit implementasyon)
     */
    function getValidatorByIndex(uint256 index) internal view returns (address) {
        // Bu fonksiyon gerçek implementasyonda mapping ile yapılmalı
        // Şimdilik basit bir implementasyon
        return address(0);
    }
}
