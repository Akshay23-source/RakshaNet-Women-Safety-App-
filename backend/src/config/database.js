/**
 * database.js
 *
 * SECURE MONGODB ATLAS CONNECTION MODULE FOR RAKSHANET BACKEND
 *
 * Requirements:
 * - Reads MONGODB_URI exclusively from backend environment variables.
 * - Enforces connection timeout (10s) and socket timeout (45s).
 * - Implements graceful shutdown on SIGINT / SIGTERM / process exit.
 * - Provides accurate real-time connection status (no mock status, no fake success).
 * - Never logs raw connection strings or exposes credentials.
 */

const mongoose = require('mongoose');
require('dotenv').config();

const DEFAULT_DB_NAME = 'rakshanet';
const CONNECT_TIMEOUT_MS = 10000;
const SERVER_SELECTION_TIMEOUT_MS = 10000;
const SOCKET_TIMEOUT_MS = 45000;

let isConnecting = false;

/**
 * Validates and parses MONGODB_URI
 */
function getSanitizedUriInfo(uri) {
  if (!uri) return { isConfigured: false, sanitized: 'NOT_CONFIGURED' };
  try {
    // Mask password in mongodb+srv://username:password@cluster...
    const sanitized = uri.replace(/:([^@:]+)@/, ':****@');
    return { isConfigured: true, sanitized };
  } catch {
    return { isConfigured: true, sanitized: 'INVALID_URI_FORMAT' };
  }
}

/**
 * Connect to MongoDB Atlas
 */
async function connectDatabase(options = {}) {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    const errorMsg = '[MongoDB] MONGODB_URI is not set in environment variables. Connection aborted.';
    console.error(errorMsg);
    return {
      connected: false,
      status: 'MISSING_URI',
      error: 'MONGODB_URI environment variable is required.',
    };
  }

  const { sanitized } = getSanitizedUriInfo(uri);

  // If already connected, return active connection state
  if (mongoose.connection.readyState === 1) {
    console.log(`[MongoDB] Already connected to database: ${mongoose.connection.name || DEFAULT_DB_NAME}`);
    return {
      connected: true,
      status: 'CONNECTED',
      database: mongoose.connection.name,
      host: mongoose.connection.host,
    };
  }

  if (isConnecting) {
    console.log('[MongoDB] Connection attempt already in progress...');
    return {
      connected: false,
      status: 'CONNECTING',
    };
  }

  isConnecting = true;

  try {
    console.log(`[MongoDB] Initiating connection to Atlas cluster (${sanitized})...`);

    await mongoose.connect(uri, {
      dbName: process.env.MONGODB_DB_NAME || DEFAULT_DB_NAME,
      connectTimeoutMS: options.connectTimeoutMS || CONNECT_TIMEOUT_MS,
      serverSelectionTimeoutMS: options.serverSelectionTimeoutMS || SERVER_SELECTION_TIMEOUT_MS,
      socketTimeoutMS: options.socketTimeoutMS || SOCKET_TIMEOUT_MS,
      autoIndex: process.env.NODE_ENV !== 'production',
      maxPoolSize: 10,
      minPoolSize: 2,
    });

    isConnecting = false;
    console.log(`[MongoDB] ✅ Successfully connected to MongoDB Atlas database: ${mongoose.connection.name}`);
    return {
      connected: true,
      status: 'CONNECTED',
      database: mongoose.connection.name,
      host: mongoose.connection.host,
      readyState: mongoose.connection.readyState,
    };
  } catch (error) {
    isConnecting = false;
    const sanitizedError = error.message.replace(/mongodb(\+srv)?:\/\/[^@]+@/, 'mongodb://****@');
    console.error(`[MongoDB] ❌ Connection failed: ${sanitizedError}`);
    return {
      connected: false,
      status: 'FAILED',
      error: sanitizedError,
      code: error.code || 'CONNECTION_ERROR',
    };
  }
}

/**
 * Get accurate database connection health
 */
function getDatabaseHealth() {
  const stateMap = {
    0: 'DISCONNECTED',
    1: 'CONNECTED',
    2: 'CONNECTING',
    3: 'DISCONNECTING',
    99: 'UNINITIALIZED',
  };

  const state = mongoose.connection.readyState;
  const status = stateMap[state] || 'UNKNOWN';
  const uriConfigured = !!process.env.MONGODB_URI;

  return {
    isHealthy: state === 1,
    readyState: state,
    status,
    database: state === 1 ? mongoose.connection.name : null,
    host: state === 1 ? mongoose.connection.host : null,
    isUriConfigured: uriConfigured,
    timestamp: new Date().toISOString(),
  };
}

/**
 * Graceful database disconnect
 */
async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return { status: 'ALREADY_DISCONNECTED' };
  }

  try {
    console.log('[MongoDB] Closing database connection gracefully...');
    await mongoose.connection.close(false);
    console.log('[MongoDB] Connection closed successfully.');
    return { status: 'DISCONNECTED' };
  } catch (err) {
    console.error('[MongoDB] Error during disconnect:', err.message);
    return { status: 'ERROR', error: err.message };
  }
}

// ─── Connection Lifecycle Listeners ───────────────────────────────────────────
mongoose.connection.on('connected', () => {
  console.log('[MongoDB Event] Mongoose connected to DB');
});

mongoose.connection.on('error', (err) => {
  console.error('[MongoDB Event] Mongoose connection error:', err.message);
});

mongoose.connection.on('disconnected', () => {
  console.log('[MongoDB Event] Mongoose disconnected');
});

// Graceful process termination handlers
process.on('SIGINT', async () => {
  await disconnectDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await disconnectDatabase();
  process.exit(0);
});

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseHealth,
  getSanitizedUriInfo,
  mongoose,
};
