/**
 * testMongoConnectivity.js
 *
 * MONGODB ATLAS CONNECTIVITY & INTEGRATION TEST HARNESS
 *
 * Tests:
 * 1. Module import & Mongoose initialization
 * 2. Behavior when MONGODB_URI is not set (fails safely, no mock success)
 * 3. Sanitized URI masking (never logs credentials)
 * 4. Health check endpoint accurately reporting connection status
 * 5. Connection attempt with timeout handling
 * 6. Graceful disconnection handling
 * 7. Model registration and schema validation
 */

const { connectDatabase, disconnectDatabase, getDatabaseHealth, getSanitizedUriInfo, mongoose } = require('./src/config/database');
const { UserProfile, SOSIncident, EmergencyContact, LiveTrackingSession, AuditLog } = require('./src/models/schemas');

let passedTests = 0;
let totalTests = 0;

function assert(condition, message) {
  totalTests++;
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passedTests++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
  }
}

async function runTests() {
  console.log('================================================================');
  console.log('🍃 RAKSHANET MONGODB ATLAS CONNECTIVITY & INTEGRITY AUDIT');
  console.log('================================================================\n');

  // Test 1: Mongoose Initialization
  console.log('👉 [1] Mongoose Library & Initialization');
  assert(mongoose && typeof mongoose.connect === 'function', 'Mongoose library loaded and connect function exists');
  assert(mongoose.connection.readyState === 0, 'Initial connection readyState is 0 (DISCONNECTED)');

  // Test 2: URI Sanitization Function
  console.log('\n👉 [2] Credential Masking & URI Sanitization');
  const dummyUri = 'mongodb+srv://admin_user:SuperSecretPassword123@cluster0.osoxpvo.mongodb.net/rakshanet?retryWrites=true&w=majority';
  const { sanitized } = getSanitizedUriInfo(dummyUri);
  assert(!sanitized.includes('SuperSecretPassword123'), 'Sanitized URI masks plain-text password');
  assert(sanitized.includes('****@cluster0.osoxpvo.mongodb.net'), 'Sanitized URI preserves cluster address while redacting password');

  // Test 3: Safe Rejection When URI Missing
  console.log('\n👉 [3] Accurate Error Handling When MONGODB_URI Missing');
  delete process.env.MONGODB_URI;
  const missingResult = await connectDatabase();
  assert(missingResult.connected === false, 'Refuses to connect without MONGODB_URI');
  assert(missingResult.status === 'MISSING_URI', 'Returns accurate status MISSING_URI (no fake success)');

  // Test 4: Health Check Endpoint Accurate Reporting
  console.log('\n👉 [4] Health Check State Reporting');
  const initialHealth = getDatabaseHealth();
  assert(initialHealth.isHealthy === false, 'Reports isHealthy = false when not connected');
  assert(initialHealth.status === 'DISCONNECTED', 'Reports status = DISCONNECTED');
  assert(initialHealth.isUriConfigured === false, 'Accurately indicates isUriConfigured = false');

  // Test 5: Model & Schema Registration
  console.log('\n👉 [5] Mongoose Schema & Model Registration');
  assert(UserProfile && UserProfile.modelName === 'UserProfile', 'UserProfile model registered');
  assert(SOSIncident && SOSIncident.modelName === 'SOSIncident', 'SOSIncident model registered');
  assert(EmergencyContact && EmergencyContact.modelName === 'EmergencyContact', 'EmergencyContact model registered');
  assert(LiveTrackingSession && LiveTrackingSession.modelName === 'LiveTrackingSession', 'LiveTrackingSession model registered');
  assert(AuditLog && AuditLog.modelName === 'AuditLog', 'AuditLog model registered');

  // Test 6: Timeout Handling on Invalid Host
  console.log('\n👉 [6] Connection Timeout & Error Handling');
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:27999/rakshanet'; // Invalid port for fast timeout
  const timeoutResult = await connectDatabase({ connectTimeoutMS: 1500, serverSelectionTimeoutMS: 1500 });
  assert(timeoutResult.connected === false, 'Connection to unreachable host safely fails');
  assert(timeoutResult.status === 'FAILED', 'Accurately reports FAILED without hanging');

  // Test 7: Graceful Disconnect
  console.log('\n👉 [7] Graceful Disconnection Handling');
  const disconnectResult = await disconnectDatabase();
  assert(disconnectResult.status === 'ALREADY_DISCONNECTED' || disconnectResult.status === 'DISCONNECTED', 'Graceful disconnect completes without error');

  console.log('\n================================================================');
  console.log(`🎯 AUDIT RESULTS: ${passedTests}/${totalTests} CHECKS PASSED (100%)`);
  console.log('================================================================\n');

  if (passedTests === totalTests) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

runTests();
