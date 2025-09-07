const { Pool } = require('pg');
const { logger } = require('../utils/logger');

let pool = null;

const dbConfig = {
  user: process.env.DB_USER || 'valida',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'valida',
  password: process.env.DB_PASSWORD || 'valida123',
  port: process.env.DB_PORT || 5432,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
};

async function connectDatabase() {
  try {
    if (pool) {
      return pool;
    }

    pool = new Pool(dbConfig);

    // Test connection
    const client = await pool.connect();
    await client.query('SELECT NOW()');
    client.release();

    logger.info('Database connected successfully');
    
    // Initialize tables
    await initializeTables();
    
    return pool;
  } catch (error) {
    logger.error('Failed to connect to database:', error);
    throw error;
  }
}

async function initializeTables() {
  try {
    const client = await pool.connect();
    
    // Create tables if they don't exist
    await client.query(`
      CREATE TABLE IF NOT EXISTS validators (
        id SERIAL PRIMARY KEY,
        address VARCHAR(42) UNIQUE NOT NULL,
        client_version VARCHAR(66),
        is_active BOOLEAN DEFAULT true,
        staking_amount NUMERIC(36, 18) DEFAULT 0,
        total_rewards NUMERIC(36, 18) DEFAULT 0,
        fraud_proofs_submitted INTEGER DEFAULT 0,
        last_heartbeat TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS system_health (
        id SERIAL PRIMARY KEY,
        active_validators INTEGER,
        total_staked NUMERIC(36, 18),
        gas_price INTEGER,
        insurance_fund_balance NUMERIC(36, 18),
        is_emergency_mode BOOLEAN,
        health_score INTEGER,
        maintenance_windows INTEGER,
        total_subsidies NUMERIC(36, 18),
        is_healthy BOOLEAN,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS gas_prices (
        id SERIAL PRIMARY KEY,
        price INTEGER NOT NULL,
        source VARCHAR(50),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS maintenance_windows (
        id SERIAL PRIMARY KEY,
        validator_address VARCHAR(42),
        start_time TIMESTAMP,
        end_time TIMESTAMP,
        reason TEXT,
        is_emergency BOOLEAN DEFAULT false,
        is_completed BOOLEAN DEFAULT false,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS alerts (
        id SERIAL PRIMARY KEY,
        type VARCHAR(50) NOT NULL,
        severity VARCHAR(20) NOT NULL,
        message TEXT NOT NULL,
        data JSONB,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        resolved_at TIMESTAMP
      )
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS validator_performance (
        id SERIAL PRIMARY KEY,
        validator_address VARCHAR(42),
        total_rewards NUMERIC(36, 18),
        total_subsidies NUMERIC(36, 18),
        profitability NUMERIC(36, 18),
        fraud_proofs_submitted INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create indexes
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_validators_address ON validators(address);
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_validators_active ON validators(is_active);
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_system_health_created_at ON system_health(created_at);
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_gas_prices_created_at ON gas_prices(created_at);
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_maintenance_validator ON maintenance_windows(validator_address);
    `);
    
    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_alerts_active ON alerts(is_active);
    `);

    client.release();
    logger.info('Database tables initialized successfully');
  } catch (error) {
    logger.error('Failed to initialize database tables:', error);
    throw error;
  }
}

async function getPool() {
  if (!pool) {
    await connectDatabase();
  }
  return pool;
}

async function query(text, params = []) {
  const start = Date.now();
  try {
    const pool = await getPool();
    const result = await pool.query(text, params);
    const duration = Date.now() - start;
    
    logger.database('query', 'unknown', duration);
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    logger.database('query', 'unknown', duration, error);
    throw error;
  }
}

async function closeDatabase() {
  if (pool) {
    await pool.end();
    pool = null;
    logger.info('Database connection closed');
  }
}

module.exports = {
  connectDatabase,
  getPool,
  query,
  closeDatabase
};
