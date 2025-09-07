const { createClient } = require('redis');
const { logger } = require('../utils/logger');

let redisClient = null;

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || null,
  db: process.env.REDIS_DB || 0,
  retryDelayOnFailover: 100,
  enableReadyCheck: false,
  maxRetriesPerRequest: null,
};

async function connectRedis() {
  try {
    if (redisClient) {
      return redisClient;
    }

    redisClient = createClient(redisConfig);

    redisClient.on('error', (err) => {
      logger.error('Redis Client Error:', err);
    });

    redisClient.on('connect', () => {
      logger.info('Redis client connected');
    });

    redisClient.on('ready', () => {
      logger.info('Redis client ready');
    });

    redisClient.on('end', () => {
      logger.info('Redis client disconnected');
    });

    await redisClient.connect();
    
    // Test connection
    await redisClient.ping();
    
    logger.info('Redis connected successfully');
    return redisClient;
  } catch (error) {
    logger.error('Failed to connect to Redis:', error);
    throw error;
  }
}

async function getRedisClient() {
  if (!redisClient) {
    await connectRedis();
  }
  return redisClient;
}

async function closeRedis() {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis connection closed');
  }
}

// Helper functions for common Redis operations
async function setCache(key, value, ttl = 300) {
  try {
    const client = await getRedisClient();
    await client.setEx(key, ttl, JSON.stringify(value));
  } catch (error) {
    logger.error('Failed to set cache:', error);
  }
}

async function getCache(key) {
  try {
    const client = await getRedisClient();
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    logger.error('Failed to get cache:', error);
    return null;
  }
}

async function deleteCache(key) {
  try {
    const client = await getRedisClient();
    await client.del(key);
  } catch (error) {
    logger.error('Failed to delete cache:', error);
  }
}

async function setHash(key, field, value) {
  try {
    const client = await getRedisClient();
    await client.hSet(key, field, JSON.stringify(value));
  } catch (error) {
    logger.error('Failed to set hash:', error);
  }
}

async function getHash(key, field) {
  try {
    const client = await getRedisClient();
    const value = await client.hGet(key, field);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    logger.error('Failed to get hash:', error);
    return null;
  }
}

async function getAllHash(key) {
  try {
    const client = await getRedisClient();
    const hash = await client.hGetAll(key);
    const result = {};
    for (const [field, value] of Object.entries(hash)) {
      result[field] = JSON.parse(value);
    }
    return result;
  } catch (error) {
    logger.error('Failed to get all hash:', error);
    return {};
  }
}

async function pushToList(key, value) {
  try {
    const client = await getRedisClient();
    await client.lPush(key, JSON.stringify(value));
  } catch (error) {
    logger.error('Failed to push to list:', error);
  }
}

async function getList(key, start = 0, end = -1) {
  try {
    const client = await getRedisClient();
    const list = await client.lRange(key, start, end);
    return list.map(item => JSON.parse(item));
  } catch (error) {
    logger.error('Failed to get list:', error);
    return [];
  }
}

async function publishMessage(channel, message) {
  try {
    const client = await getRedisClient();
    await client.publish(channel, JSON.stringify(message));
  } catch (error) {
    logger.error('Failed to publish message:', error);
  }
}

async function subscribeToChannel(channel, callback) {
  try {
    const client = await getRedisClient();
    const subscriber = client.duplicate();
    await subscriber.connect();
    
    await subscriber.subscribe(channel, (message) => {
      try {
        const data = JSON.parse(message);
        callback(data);
      } catch (error) {
        logger.error('Failed to parse message:', error);
      }
    });
    
    return subscriber;
  } catch (error) {
    logger.error('Failed to subscribe to channel:', error);
    throw error;
  }
}

module.exports = {
  connectRedis,
  getRedisClient,
  closeRedis,
  setCache,
  getCache,
  deleteCache,
  setHash,
  getHash,
  getAllHash,
  pushToList,
  getList,
  publishMessage,
  subscribeToChannel,
  redisClient: () => redisClient
};
