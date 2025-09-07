const { RateLimiterMemory } = require('rate-limiter-flexible');
const { logger } = require('../utils/logger');

// Create rate limiter instances
const rateLimiter = new RateLimiterMemory({
  keyPrefix: 'valida_api',
  points: 100, // Number of requests
  duration: 60, // Per 60 seconds
  blockDuration: 60, // Block for 60 seconds if limit exceeded
});

const strictRateLimiter = new RateLimiterMemory({
  keyPrefix: 'valida_strict',
  points: 10, // Number of requests
  duration: 60, // Per 60 seconds
  blockDuration: 300, // Block for 5 minutes if limit exceeded
});

const rateLimiterMiddleware = async (req, res, next) => {
  try {
    const key = req.ip || 'unknown';
    
    // Use strict rate limiter for sensitive endpoints
    const isStrictEndpoint = req.path.includes('/api/alerts/') || 
                           req.path.includes('/api/validators/') ||
                           req.path.includes('/api/maintenance/');
    
    const limiter = isStrictEndpoint ? strictRateLimiter : rateLimiter;
    
    await limiter.consume(key);
    next();
  } catch (rejRes) {
    const secs = Math.round(rejRes.msBeforeNext / 1000) || 1;
    
    logger.warn('Rate limit exceeded', {
      ip: req.ip,
      path: req.path,
      method: req.method,
      retryAfter: secs
    });
    
    res.set('Retry-After', String(secs));
    res.status(429).json({
      error: 'Too Many Requests',
      message: 'Rate limit exceeded',
      retryAfter: secs
    });
  }
};

module.exports = { rateLimiter: rateLimiterMiddleware };
