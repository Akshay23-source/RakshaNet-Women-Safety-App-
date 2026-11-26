/**
 * server.js
 *
 * RAKSHANET BACKEND HTTP API SERVER
 *
 * Provides:
 * - /health: Health check endpoint reporting database connectivity and uptime
 * - /api/v1/health/db: Dedicated database health status
 * - Graceful shutdown and process signal handling
 * - Secure environment isolation
 */

const http = require('http');
require('dotenv').config();
const { connectDatabase, disconnectDatabase, getDatabaseHealth } = require('./config/database');

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || '0.0.0.0';

/**
 * Request Handler
 */
async function handleRequest(req, res) {
  // CORS & Security headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // 1. Root Information
  if (pathname === '/' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        service: 'RakshaNet Backend API',
        version: '2.2.0',
        environment: process.env.NODE_ENV || 'development',
        status: 'OPERATIONAL',
        timestamp: new Date().toISOString(),
      })
    );
    return;
  }

  // 2. Comprehensive Health Check: /health
  if (pathname === '/health' && req.method === 'GET') {
    const dbHealth = getDatabaseHealth();
    const isOverallHealthy = dbHealth.isHealthy;
    const statusCode = isOverallHealthy ? 200 : 503;

    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: isOverallHealthy ? 'HEALTHY' : 'DEGRADED',
        service: 'rakshanet-backend',
        uptimeSeconds: Math.floor(process.uptime()),
        database: {
          system: 'MongoDB Atlas',
          status: dbHealth.status,
          readyState: dbHealth.readyState,
          connected: dbHealth.isHealthy,
          databaseName: dbHealth.database,
          configured: dbHealth.isUriConfigured,
        },
        timestamp: new Date().toISOString(),
      })
    );
    return;
  }

  // 3. Database-Specific Health Check: /api/v1/health/db
  if (pathname === '/api/v1/health/db' && req.method === 'GET') {
    const dbHealth = getDatabaseHealth();
    const statusCode = dbHealth.isHealthy ? 200 : 503;

    res.writeHead(statusCode, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        database: 'MongoDB Atlas',
        ...dbHealth,
      })
    );
    return;
  }

  // 404 Not Found
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Endpoint not found', path: pathname }));
}

/**
 * Start Server
 */
async function startServer() {
  const server = http.createServer(handleRequest);

  // Attempt DB connection on boot if MONGODB_URI is provided
  if (process.env.MONGODB_URI) {
    console.log('[Server] Connecting to MongoDB Atlas...');
    await connectDatabase();
  } else {
    console.warn('[Server] Notice: MONGODB_URI is not set. Database will initialize upon configuration.');
  }

  server.listen(PORT, HOST, () => {
    console.log(`[Server] RakshaNet Backend listening on http://${HOST}:${PORT}`);
    console.log(`[Server] Health Check available at http://${HOST}:${PORT}/health`);
  });

  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = {
  startServer,
  handleRequest,
};
