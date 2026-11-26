/**
 * schemas.js
 *
 * MONGOOSE SCHEMAS & MODELS FOR RAKSHANET
 *
 * Implements schemas for core safety domains without conflicting or duplicating
 * with existing PostgreSQL/Supabase structures:
 * - SOS Incidents
 * - Emergency Contacts
 * - User Profiles
 * - Live Tracking Sessions
 * - Breadcrumb Coordinates
 * - Audit Logs
 */

const mongoose = require('mongoose');
const { Schema } = mongoose;

// 1. User Profile Schema
const UserProfileSchema = new Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    fullName: { type: String, required: true },
    phoneNumber: { type: String, required: true, index: true },
    email: { type: String },
    bloodGroup: { type: String },
    allergies: { type: String },
    medicalConditions: { type: String },
    preferredLanguage: { type: String, default: 'en' },
    highContrastMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// 2. Emergency Contact Schema
const EmergencyContactSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    relationship: { type: String, required: true },
    priorityOrder: { type: Number, default: 1 },
    canViewLiveLocation: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// 3. SOS Incident Schema (Idempotent)
const SOSIncidentSchema = new Schema(
  {
    idempotencyKey: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['ACTIVE', 'RESOLVED', 'CANCELLED_ACCIDENTAL', 'FALSE_ALARM'],
      default: 'ACTIVE',
      index: true,
    },
    alertMode: { type: String, enum: ['LOUD', 'SILENT'], default: 'LOUD' },
    source: { type: String, default: 'MANUAL_BUTTON' },
    location: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
      accuracy: { type: Number },
      address: { type: String },
    },
    resolvedAt: { type: Date },
    resolutionNotes: { type: String },
  },
  { timestamps: true }
);

// 4. Live Tracking Session Schema
const LiveTrackingSessionSchema = new Schema(
  {
    sosId: { type: String, index: true },
    userId: { type: String, required: true, index: true },
    shareToken: { type: String, required: true, unique: true, index: true },
    isActive: { type: Boolean, default: true, index: true },
    expiresAt: { type: Date, required: true },
    lastUpdateAt: { type: Date, default: Date.now },
    totalUpdates: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// 5. Audit Log Schema (CERT-In 180-day compliance)
const AuditLogSchema = new Schema(
  {
    actorId: { type: String, index: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true, index: true },
    resourceType: { type: String, required: true },
    resourceId: { type: String, required: true },
    ipAddress: { type: String },
    userAgent: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

// Export Models
const UserProfile = mongoose.models.UserProfile || mongoose.model('UserProfile', UserProfileSchema);
const EmergencyContact = mongoose.models.EmergencyContact || mongoose.model('EmergencyContact', EmergencyContactSchema);
const SOSIncident = mongoose.models.SOSIncident || mongoose.model('SOSIncident', SOSIncidentSchema);
const LiveTrackingSession = mongoose.models.LiveTrackingSession || mongoose.model('LiveTrackingSession', LiveTrackingSessionSchema);
const AuditLog = mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema);

module.exports = {
  UserProfile,
  EmergencyContact,
  SOSIncident,
  LiveTrackingSession,
  AuditLog,
};
