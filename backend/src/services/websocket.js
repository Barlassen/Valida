const { Server } = require('socket.io');
const { logger } = require('../utils/logger');

let io = null;

function startWebSocketServer(server = null) {
  if (io) {
    logger.warn('WebSocket server already started');
    return io;
  }

  if (server) {
    io = new Server(server, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST']
      }
    });
  } else {
    io = new Server(3002, {
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        methods: ['GET', 'POST']
      }
    });
  }

  io.on('connection', (socket) => {
    logger.info('Client connected:', socket.id);

    // Send initial data
    socket.emit('connected', {
      message: 'Connected to Valida monitoring service',
      timestamp: new Date().toISOString()
    });

    // Handle client subscriptions
    socket.on('subscribe', (data) => {
      logger.info('Client subscribed to:', data);
      socket.join(data.channel);
    });

    socket.on('unsubscribe', (data) => {
      logger.info('Client unsubscribed from:', data);
      socket.leave(data.channel);
    });

    socket.on('disconnect', () => {
      logger.info('Client disconnected:', socket.id);
    });
  });

  logger.info('WebSocket server started');
  return io;
}

function getWebSocketServer() {
  return io;
}

module.exports = {
  startWebSocketServer,
  getWebSocketServer
};