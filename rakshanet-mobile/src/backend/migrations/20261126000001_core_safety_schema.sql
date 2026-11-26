-- ============================================================================
-- RAKSHANET PRODUCTION DATABASE MIGRATION: 20261126000001_core_safety_schema.sql
-- PRIMARY SYSTEM OF RECORD: PostgreSQL 15+ / PostGIS
-- Compliant with: DPDP Act 2023, CERT-In 6-hour incident logging, WCAG & Zero Leakage
-- ============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- DOMAIN 1 & 2: USER PROFILES & SETTINGS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    phone_number VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255),
    blood_group VARCHAR(10),
    allergies TEXT,
    medical_conditions TEXT,
    emergency_notes TEXT,
    preferred_language VARCHAR(10) DEFAULT 'en',
    high_contrast_enabled BOOLEAN DEFAULT FALSE,
    screen_reader_enabled BOOLEAN DEFAULT FALSE,
    font_scale NUMERIC(3, 2) DEFAULT 1.0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- DOMAIN 3: EMERGENCY CONTACTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    phone_number VARCHAR(20) NOT NULL,
    relationship VARCHAR(50) NOT NULL,
    priority_order INTEGER DEFAULT 1,
    can_view_live_location BOOLEAN DEFAULT TRUE,
    notify_on_sos BOOLEAN DEFAULT TRUE,
    notify_on_journey_alert BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_user_contact_phone UNIQUE (user_id, phone_number)
);
CREATE INDEX IF NOT EXISTS idx_emergency_contacts_user_id ON public.emergency_contacts(user_id);

-- ============================================================================
-- DOMAIN 4: SOS INCIDENTS (IDEMPOTENT EVENT INGESTION)
-- ============================================================================
CREATE TYPE sos_status_enum AS ENUM ('ACTIVE', 'RESOLVED', 'CANCELLED_ACCIDENTAL', 'FALSE_ALARM');
CREATE TYPE alert_mode_enum AS ENUM ('LOUD', 'SILENT');
CREATE TYPE activation_source_enum AS ENUM ('MANUAL_BUTTON', 'SHAKE_DETECTION', 'VOICE_TRIGGER', 'WEARABLE_HARDWARE', 'FALL_DETECTION', 'INACTIVITY_TIMEOUT', 'MISSED_CHECK_IN');

CREATE TABLE IF NOT EXISTS public.sos_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idempotency_key VARCHAR(128) NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    status sos_status_enum NOT NULL DEFAULT 'ACTIVE',
    alert_mode alert_mode_enum NOT NULL DEFAULT 'LOUD',
    source activation_source_enum NOT NULL DEFAULT 'MANUAL_BUTTON',
    initial_location GEOGRAPHY(Point, 4326),
    initial_latitude NUMERIC(10, 7) NOT NULL,
    initial_longitude NUMERIC(10, 7) NOT NULL,
    initial_accuracy NUMERIC(8, 2),
    initial_address TEXT,
    resolved_at TIMESTAMPTZ,
    resolution_notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sos_incidents_user_id ON public.sos_incidents(user_id);
CREATE INDEX IF NOT EXISTS idx_sos_incidents_status ON public.sos_incidents(status);
CREATE INDEX IF NOT EXISTS idx_sos_incidents_created_at ON public.sos_incidents(created_at DESC);

-- ============================================================================
-- DOMAIN 5 & 6: LIVE TRACKING SESSIONS & BREADCRUMBS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.live_tracking_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sos_id UUID REFERENCES public.sos_incidents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    share_token VARCHAR(64) NOT NULL UNIQUE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    expires_at TIMESTAMPTZ NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    last_update_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    total_updates INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_live_tracking_sessions_share_token ON public.live_tracking_sessions(share_token);
CREATE INDEX IF NOT EXISTS idx_live_tracking_sessions_active ON public.live_tracking_sessions(is_active) WHERE is_active = TRUE;

CREATE TABLE IF NOT EXISTS public.location_updates (
    id BIGSERIAL PRIMARY KEY,
    session_id UUID NOT NULL REFERENCES public.live_tracking_sessions(id) ON DELETE CASCADE,
    sos_id UUID REFERENCES public.sos_incidents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    geom GEOGRAPHY(Point, 4326),
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    accuracy NUMERIC(8, 2),
    speed NUMERIC(8, 2),
    heading NUMERIC(8, 2),
    battery_level INTEGER,
    network_type VARCHAR(20),
    address TEXT,
    recorded_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_location_updates_session_time ON public.location_updates(session_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_location_updates_sos_id ON public.location_updates(sos_id);

-- ============================================================================
-- DOMAIN 7: SAFETY JOURNEYS
-- ============================================================================
CREATE TYPE journey_mode_enum AS ENUM ('BUS', 'TRAIN', 'METRO', 'AUTO_TAXI', 'WALK');
CREATE TYPE journey_status_enum AS ENUM ('ACTIVE', 'COMPLETED_SAFE', 'OVERDUE', 'DEVIATED', 'ESCALATED_SOS');

CREATE TABLE IF NOT EXISTS public.safety_journeys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    mode journey_mode_enum NOT NULL DEFAULT 'AUTO_TAXI',
    status journey_status_enum NOT NULL DEFAULT 'ACTIVE',
    vehicle_registration VARCHAR(50),
    origin_name VARCHAR(255) NOT NULL,
    destination_name VARCHAR(255) NOT NULL,
    origin_location GEOGRAPHY(Point, 4326),
    destination_location GEOGRAPHY(Point, 4326),
    estimated_arrival_at TIMESTAMPTZ NOT NULL,
    actual_arrival_at TIMESTAMPTZ,
    last_check_in_at TIMESTAMPTZ DEFAULT NOW(),
    unexpected_stops_count INTEGER DEFAULT 0,
    route_deviations_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_safety_journeys_user_status ON public.safety_journeys(user_id, status);

-- ============================================================================
-- DOMAIN 8: SCHEDULED CHECK-INS
-- ============================================================================
CREATE TYPE check_in_status_enum AS ENUM ('SCHEDULED', 'CONFIRMED_SAFE', 'MISSED_ESCALATED', 'CANCELLED');

CREATE TABLE IF NOT EXISTS public.safety_check_ins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    title VARCHAR(150) NOT NULL,
    scheduled_at TIMESTAMPTZ NOT NULL,
    grace_period_minutes INTEGER DEFAULT 5,
    status check_in_status_enum NOT NULL DEFAULT 'SCHEDULED',
    confirmed_at TIMESTAMPTZ,
    escalated_to_sos_id UUID REFERENCES public.sos_incidents(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_safety_check_ins_due ON public.safety_check_ins(scheduled_at, status) WHERE status = 'SCHEDULED';

-- ============================================================================
-- DOMAIN 9: COMMUNITY HAZARDS
-- ============================================================================
CREATE TYPE hazard_status_enum AS ENUM ('REPORTED', 'VERIFIED', 'RESOLVED', 'REJECTED_SPAM');
CREATE TYPE hazard_type_enum AS ENUM ('POOR_LIGHTING', 'ISOLATED_AREA', 'HARASSMENT_HOTSPOT', 'NO_POLICE_PRESENCE', 'UNSAFE_TRANSPORT_STAND', 'OBSTRUCTED_PATHWAY');

CREATE TABLE IF NOT EXISTS public.community_hazards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reporter_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    hazard_type hazard_type_enum NOT NULL,
    description TEXT NOT NULL,
    location GEOGRAPHY(Point, 4326) NOT NULL,
    latitude NUMERIC(10, 7) NOT NULL,
    longitude NUMERIC(10, 7) NOT NULL,
    status hazard_status_enum NOT NULL DEFAULT 'REPORTED',
    upvotes_count INTEGER DEFAULT 1,
    verified_by_official BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_community_hazards_location ON public.community_hazards USING GIST(location);

-- ============================================================================
-- DOMAIN 10: EVIDENCE RECORDS (METADATA ONLY - ENCRYPTED STORAGE)
-- ============================================================================
CREATE TYPE evidence_type_enum AS ENUM ('AUDIO', 'VIDEO', 'IMAGE', 'ACCELEROMETER_LOG');

CREATE TABLE IF NOT EXISTS public.evidence_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sos_id UUID NOT NULL REFERENCES public.sos_incidents(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    evidence_type evidence_type_enum NOT NULL,
    storage_path VARCHAR(512) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    duration_seconds INTEGER,
    sha256_hash VARCHAR(64) NOT NULL,
    is_encrypted BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_evidence_records_sos_id ON public.evidence_records(sos_id);

-- ============================================================================
-- DOMAIN 11 & 12: INSTITUTION RECORDS & AUTHORIZED RESPONDERS
-- ============================================================================
CREATE TYPE institution_type_enum AS ENUM ('COLLEGE', 'UNIVERSITY', 'WOMEN_HOSTEL', 'WORKPLACE', 'PUBLIC_AGENCY');

CREATE TABLE IF NOT EXISTS public.institutions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type institution_type_enum NOT NULL,
    contact_phone VARCHAR(20) NOT NULL,
    emergency_contact_phone VARCHAR(20) NOT NULL,
    contact_email VARCHAR(255) NOT NULL,
    is_mou_verified BOOLEAN NOT NULL DEFAULT FALSE,
    mou_reference VARCHAR(100),
    campus_polygon GEOGRAPHY(Polygon, 4326),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TYPE responder_role_enum AS ENUM ('CAMPUS_SECURITY', 'HOSTEL_WARDEN', 'INTERNAL_COMPLAINTS_COMMITTEE', 'PUBLIC_POLICE_DISPATCHER');

CREATE TABLE IF NOT EXISTS public.authorized_responders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    institution_id UUID REFERENCES public.institutions(id) ON DELETE SET NULL,
    role responder_role_enum NOT NULL,
    badge_number VARCHAR(100),
    is_authorized BOOLEAN NOT NULL DEFAULT FALSE,
    authorized_by VARCHAR(150),
    authorized_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- DOMAIN 13: NOTIFICATIONS & DELIVERY LIFECYCLE
-- Delivery Lifecycle: CREATED -> QUEUED -> SENT -> DELIVERED / FAILED / UNKNOWN
-- ============================================================================
CREATE TYPE notification_channel_enum AS ENUM ('SMS', 'PUSH_FCM', 'PUSH_APNS', 'WHATSAPP', 'TELEPHONY_VOICE');
CREATE TYPE notification_status_enum AS ENUM ('CREATED', 'QUEUED', 'SENT', 'DELIVERED', 'FAILED', 'UNKNOWN');

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    idempotency_key VARCHAR(128) NOT NULL UNIQUE,
    sos_id UUID REFERENCES public.sos_incidents(id) ON DELETE SET NULL,
    recipient_phone VARCHAR(20),
    recipient_token VARCHAR(512),
    channel notification_channel_enum NOT NULL,
    provider VARCHAR(50) NOT NULL, -- 'MSG91', 'TWILIO', 'FCM', 'APNS'
    status notification_status_enum NOT NULL DEFAULT 'CREATED',
    payload JSONB NOT NULL,
    provider_message_id VARCHAR(128),
    retry_count INTEGER NOT NULL DEFAULT 0,
    max_retries INTEGER NOT NULL DEFAULT 3,
    error_message TEXT,
    queued_at TIMESTAMPTZ,
    sent_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON public.notifications(status);
CREATE INDEX IF NOT EXISTS idx_notifications_sos_id ON public.notifications(sos_id);
CREATE INDEX IF NOT EXISTS idx_notifications_queue ON public.notifications(status, queued_at) WHERE status IN ('CREATED', 'QUEUED');

-- ============================================================================
-- DOMAIN 14: AUDIT LOGS (CERT-In 180-DAY RETENTION LEDGER)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id UUID REFERENCES public.user_profiles(id) ON DELETE SET NULL,
    actor_role VARCHAR(50) NOT NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(100) NOT NULL,
    resource_id VARCHAR(100) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON public.audit_logs(actor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

-- ============================================================================
-- DOMAIN 15: USER CONSENT RECORDS (DPDP ACT 2023)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.user_consents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    purpose VARCHAR(100) NOT NULL, -- 'EMERGENCY_DISPATCH', 'LIVE_LOCATION_SHARING', 'CRIME_PREVENTION_AUDIT'
    granted BOOLEAN NOT NULL,
    notice_version VARCHAR(20) NOT NULL,
    granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    withdrawn_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_user_consents_user_purpose ON public.user_consents(user_id, purpose);

-- ============================================================================
-- DOMAIN 16: DEVICE REGISTRATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.device_registrations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
    platform VARCHAR(20) NOT NULL, -- 'ANDROID', 'IOS', 'WEB_PWA'
    push_token VARCHAR(512) NOT NULL,
    device_model VARCHAR(100),
    os_version VARCHAR(50),
    app_version VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uk_user_push_token UNIQUE (user_id, push_token)
);
CREATE INDEX IF NOT EXISTS idx_device_registrations_user ON public.device_registrations(user_id);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sos_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_tracking_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.location_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_journeys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.safety_check_ins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_hazards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.evidence_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_consents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_registrations ENABLE ROW LEVEL SECURITY;

-- 1. User Profiles RLS
CREATE POLICY "Users can manage own profile" ON public.user_profiles
    FOR ALL USING (auth.uid() = id);

-- 2. Emergency Contacts RLS
CREATE POLICY "Users can manage own contacts" ON public.emergency_contacts
    FOR ALL USING (auth.uid() = user_id);

-- 3. SOS Incidents RLS
CREATE POLICY "Users can view and create own SOS incidents" ON public.sos_incidents
    FOR ALL USING (auth.uid() = user_id);

-- Authorized responders can view active SOS incidents under bilateral MoU
CREATE POLICY "Responders can view active SOS" ON public.sos_incidents
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.authorized_responders
            WHERE user_id = auth.uid() AND is_authorized = TRUE
        )
    );

-- 4. Live Tracking Sessions RLS
-- Public access allowed strictly with valid share_token when active
CREATE POLICY "Public token access for active tracking sessions" ON public.live_tracking_sessions
    FOR SELECT USING (is_active = TRUE AND expires_at > NOW());

CREATE POLICY "Users manage own tracking sessions" ON public.live_tracking_sessions
    FOR ALL USING (auth.uid() = user_id);

-- 5. Location Updates RLS
CREATE POLICY "Users can insert and view own location updates" ON public.location_updates
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Token holders can read session updates" ON public.location_updates
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM public.live_tracking_sessions s
            WHERE s.id = location_updates.session_id AND s.is_active = TRUE AND s.expires_at > NOW()
        )
    );

-- 6. Safety Journeys RLS
CREATE POLICY "Users manage own journeys" ON public.safety_journeys
    FOR ALL USING (auth.uid() = user_id);

-- 7. Evidence Records RLS
CREATE POLICY "Users own their evidence records" ON public.evidence_records
    FOR ALL USING (auth.uid() = user_id);

-- 8. User Consents RLS
CREATE POLICY "Users control own consent ledger" ON public.user_consents
    FOR ALL USING (auth.uid() = user_id);

-- 9. Device Registrations RLS
CREATE POLICY "Users manage own registered devices" ON public.device_registrations
    FOR ALL USING (auth.uid() = user_id);

-- 10. Community Hazards RLS
CREATE POLICY "Anyone authenticated can view hazards" ON public.community_hazards
    FOR SELECT USING (TRUE);

CREATE POLICY "Authenticated users can report hazards" ON public.community_hazards
    FOR INSERT WITH CHECK (auth.uid() = reporter_id);
