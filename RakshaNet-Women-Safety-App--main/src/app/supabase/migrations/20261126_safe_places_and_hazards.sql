-- ====================================================================
-- RAKSHANET WOMEN SAFETY PLATFORM - PUBLIC SERVICE EDITION
-- Database Schema: Verified Safe Places & Community Hazard Reporting
-- Migration: 20261126_safe_places_and_hazards.sql
-- ====================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. ENUM TYPES
DO $$ BEGIN
  CREATE TYPE safe_place_category AS ENUM (
    'POLICE_STATION',
    'HOSPITAL',
    'EMERGENCY_MEDICAL',
    'PHARMACY_VERIFIED',
    'ONE_STOP_CENTRE',
    'WOMEN_SUPPORT_ORG',
    'PUBLIC_TRANSPORT',
    'SAFE_ESTABLISHMENT',
    'LEGAL_AID_CENTRE',
    'EMERGENCY_SHELTER'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE hazard_category AS ENUM (
    'POOR_LIGHTING',
    'HARASSMENT_PRONE',
    'UNSAFE_ROAD',
    'SUSPICIOUS_ACTIVITY',
    'PUBLIC_TRANSIT_CONCERN',
    'OTHER_HAZARD'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE hazard_severity AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE hazard_report_status AS ENUM (
    'PENDING_REVIEW',
    'APPROVED',
    'REJECTED',
    'RESOLVED'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- 3. VERIFIED SAFE PLACES TABLE
-- Stores officially verified public civic facilities across 10 statutory categories.
-- TRANSPARENT MODEL: No subjective popularity scores or speculative ratings.
CREATE TABLE IF NOT EXISTS verified_safe_places (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  external_id VARCHAR(64) UNIQUE,
  name VARCHAR(255) NOT NULL,
  category safe_place_category NOT NULL,
  category_label VARCHAR(100) NOT NULL,
  address TEXT NOT NULL,
  latitude DECIMAL(9, 6) NOT NULL,
  longitude DECIMAL(9, 6) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  opening_hours VARCHAR(100) NOT NULL DEFAULT '24 Hours / 7 Days',
  is_24x7 BOOLEAN NOT NULL DEFAULT true,
  verification_source VARCHAR(255) NOT NULL,
  last_verified_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  available_assistance TEXT[] NOT NULL DEFAULT '{}',
  accessibility TEXT[] NOT NULL DEFAULT '{}',
  data_freshness VARCHAR(50) NOT NULL DEFAULT 'VERIFIED_CURRENT',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. COMMUNITY HAZARD REPORTS TABLE
-- Privacy-Preserving: Coordinates are permanently blurred to a ~100m grid (3 decimal places).
-- Reporter identities are scrubbed and replaced with anonymous pseudonyms.
CREATE TABLE IF NOT EXISTS community_hazard_reports (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  category hazard_category NOT NULL,
  severity hazard_severity NOT NULL DEFAULT 'MEDIUM',
  description TEXT NOT NULL CHECK (char_length(description) >= 5),
  blurred_latitude DECIMAL(7, 3) NOT NULL, -- ~100m grid for privacy
  blurred_longitude DECIMAL(7, 3) NOT NULL,
  landmark VARCHAR(255),
  status hazard_report_status NOT NULL DEFAULT 'PENDING_REVIEW',
  reporter_pseudonym VARCHAR(32) NOT NULL, -- e.g. CITIZEN_4A2F8E
  reporter_hash VARCHAR(64) NOT NULL, -- One-way salted hash for abuse rate limiting
  moderated_by VARCHAR(64),
  moderated_at TIMESTAMPTZ,
  moderator_notes TEXT,
  rejection_reason TEXT,
  resolved_at TIMESTAMPTZ,
  resolution_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. HAZARD MODERATION LOGS TABLE (AUDIT TRAIL)
CREATE TABLE IF NOT EXISTS hazard_moderation_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  report_id UUID NOT NULL REFERENCES community_hazard_reports(id) ON DELETE CASCADE,
  action VARCHAR(50) NOT NULL, -- 'APPROVED', 'REJECTED', 'RESOLVED', 'EDITED'
  moderator_id VARCHAR(64) NOT NULL,
  reason_or_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. INDEXES FOR PERFORMANCE & FAST GEOGRAPHIC LOOKUPS
CREATE INDEX IF NOT EXISTS idx_safe_places_geo ON verified_safe_places (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_safe_places_cat ON verified_safe_places (category);
CREATE INDEX IF NOT EXISTS idx_safe_places_active ON verified_safe_places (is_active);

CREATE INDEX IF NOT EXISTS idx_hazards_geo ON community_hazard_reports (blurred_latitude, blurred_longitude);
CREATE INDEX IF NOT EXISTS idx_hazards_status ON community_hazard_reports (status);
CREATE INDEX IF NOT EXISTS idx_hazards_category ON community_hazard_reports (category);
CREATE INDEX IF NOT EXISTS idx_hazards_created_at ON community_hazard_reports (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hazards_reporter_rate ON community_hazard_reports (reporter_hash, created_at DESC);

-- 7. ROW LEVEL SECURITY (RLS) POLICIES
ALTER TABLE verified_safe_places ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_hazard_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE hazard_moderation_logs ENABLE ROW LEVEL SECURITY;

-- Policy A: Everyone can read active verified safe places
CREATE POLICY "Public read active safe places"
  ON verified_safe_places
  FOR SELECT
  USING (is_active = true);

-- Policy B: Public can ONLY read APPROVED or RESOLVED hazards
-- NEVER exposes PENDING_REVIEW or REJECTED reports publicly
CREATE POLICY "Public read approved or resolved hazards"
  ON community_hazard_reports
  FOR SELECT
  USING (status IN ('APPROVED', 'RESOLVED'));

-- Policy C: Public can submit hazard reports (they go into PENDING_REVIEW)
CREATE POLICY "Public insert hazard reports"
  ON community_hazard_reports
  FOR INSERT
  WITH CHECK (status = 'PENDING_REVIEW');

-- Policy D: Only authenticated moderators/admins can view and update moderation queue
CREATE POLICY "Moderators manage hazard reports"
  ON community_hazard_reports
  FOR ALL
  USING (auth.jwt() ->> 'role' IN ('moderator', 'admin', 'service_role'));

CREATE POLICY "Moderators view moderation logs"
  ON hazard_moderation_logs
  FOR ALL
  USING (auth.jwt() ->> 'role' IN ('moderator', 'admin', 'service_role'));

-- 8. INITIAL SEED DATA FOR 10 VERIFIED CIVIC FACILITIES
INSERT INTO verified_safe_places (
  external_id, name, category, category_label, address,
  latitude, longitude, phone, opening_hours, is_24x7,
  verification_source, last_verified_at, available_assistance, accessibility, data_freshness
) VALUES
(
  'sp_police_1',
  'All-Women Police Station & Women Help Desk',
  'POLICE_STATION',
  'Police Stations',
  'Near District Court Complex, Civil Lines',
  28.6140, 77.2100,
  '112',
  '24 Hours / 7 Days',
  true,
  'State Police GIS & ERSS-112 Official Registry',
  '2026-11-01T00:00:00Z',
  ARRAY['Women Police Desk', 'Zero FIR Filing', 'Immediate Patrol Dispatch', 'Safe Waiting Area'],
  ARRAY['Ground Floor Ramp Access', 'CCTV Monitored Perimeter', 'High-Intensity Floodlighting'],
  'VERIFIED_CURRENT'
),
(
  'sp_hosp_1',
  'District Government Civil Hospital & Trauma Centre',
  'HOSPITAL',
  'Hospitals',
  'Hospital Road, Gate No. 2, Emergency Casualty Wing',
  28.6220, 77.2160,
  '108',
  '24 Hours / 7 Days',
  true,
  'National Health Portal & District Health Authority',
  '2026-10-25T00:00:00Z',
  ARRAY['24x7 Emergency Casualty', 'Medico-Legal Examination (MLC)', 'Dedicated Gynaecology On-Call', 'Free Ambulance Bay'],
  ARRAY['Wheelchair Accessible Entrance', 'Stretcher Lift', '24/7 Security Guards'],
  'VERIFIED_CURRENT'
),
(
  'sp_med_1',
  'Red Cross Emergency Medical First-Response Unit',
  'EMERGENCY_MEDICAL',
  'Emergency Medical',
  '14 Community Centre, Sector 3',
  28.6185, 77.2125,
  '011-23716441',
  '24 Hours / 7 Days',
  true,
  'Indian Red Cross Society Official Directory',
  '2026-10-15T00:00:00Z',
  ARRAY['First Aid Trauma Stabilization', 'Emergency Oxygen', 'Minor Injury Dressing', 'Ambulance Dispatch Point'],
  ARRAY['Ground Floor Access', 'Wheelchair Friendly'],
  'VERIFIED_CURRENT'
),
(
  'sp_pharm_1',
  'Apollo 24/7 Emergency Pharmacy & Night Clinic',
  'PHARMACY_VERIFIED',
  'Verified Pharmacies',
  'Shop 104, Main Commercial Boulevard',
  28.6110, 77.2065,
  '011-40001000',
  '24 Hours / 7 Days',
  true,
  'State Pharmacy Council Registered Store Directory',
  '2026-11-10T00:00:00Z',
  ARRAY['24-Hour Prescription Dispensing', 'Emergency First Aid Supplies', 'Emergency Telephone Line', 'Well-Lit Storefront'],
  ARRAY['Well-Lit Curb', 'CCTV Monitored Entry'],
  'VERIFIED_CURRENT'
),
(
  'sp_osc_1',
  'Sakhi One Stop Centre (MWCD)',
  'ONE_STOP_CENTRE',
  'Govt One Stop Centres',
  'Near Women & Child Welfare Office Complex',
  28.6155, 77.2115,
  '011-23386408',
  '24 Hours / 7 Days',
  true,
  'Ministry of Women and Child Development (MWCD) Official Gazette',
  '2026-11-05T00:00:00Z',
  ARRAY['Integrated Medical Assistance', 'Police Facilitation', 'Legal Counselling', 'Psycho-Social Support', 'Temporary Shelter'],
  ARRAY['Confidential Intake Room', 'Female Support Staff', 'Ramp Access'],
  'VERIFIED_CURRENT'
),
(
  'sp_wngo_1',
  'All India Women''s Conference Crisis Support Cell',
  'WOMEN_SUPPORT_ORG',
  'Women Support Orgs',
  '6 Bhagwan Das Road, Institutional Area',
  28.6210, 77.2350,
  '011-23389680',
  '09:00 - 18:00 (Emergency Desk 24/7)',
  false,
  'WCD Registered Non-Governmental Support Organisation',
  '2026-09-30T00:00:00Z',
  ARRAY['Crisis De-escalation', 'Emergency Food & Safe Shelter Referrals', 'Family Dispute Mediation', 'Mental Health Counseling'],
  ARRAY['Safe Waiting Lounge', 'Private Consultation Chambers'],
  'VERIFIED_CURRENT'
),
(
  'sp_transit_1',
  'Central Metro Station - Women Help Booth & CISF Desk',
  'PUBLIC_TRANSPORT',
  'Transit Stations',
  'Gate No. 3, Concourse Level',
  28.6130, 77.2190,
  '155370',
  '05:30 - 23:30',
  false,
  'Metro Rail Corporation & CISF Women Safety Cell',
  '2026-11-12T00:00:00Z',
  ARRAY['CISF Armed Guard Presence', 'Women Passenger Helpdesk', 'First-Aid Station', 'Dedicated Ladies Coach Boarding Point'],
  ARRAY['Elevator from Street Level', 'Tactile Paving', 'Panic Alarm Button on Platform'],
  'VERIFIED_CURRENT'
),
(
  'sp_estab_1',
  'Indian Oil Swagath 24/7 Manned Fuel Station & Rest Point',
  'SAFE_ESTABLISHMENT',
  'Safe Establishments',
  'National Highway Ring Road Junction',
  28.6080, 77.2020,
  '1800-2333-555',
  '24 Hours / 7 Days',
  true,
  'MoPNG Verified Highway Comfort & Fuel Station Registry',
  '2026-10-18T00:00:00Z',
  ARRAY['24-Hour Attendants On-Duty', 'High-Lumen Floodlit Forecourt', 'Emergency Clean Restrooms', 'Air & Drinking Water', 'CCTV Coverage'],
  ARRAY['Direct Vehicle Drive-In', 'Unobstructed Lighting'],
  'VERIFIED_CURRENT'
),
(
  'sp_legal_1',
  'District Legal Services Authority (DLSA) Help Desk',
  'LEGAL_AID_CENTRE',
  'Legal Aid Centres',
  'Ground Floor, District Court Complex',
  28.6145, 77.2085,
  '15100',
  '10:00 - 17:00 (Emergency Panel On-Call)',
  false,
  'National Legal Services Authority (NALSA) Statutory Directory',
  '2026-10-01T00:00:00Z',
  ARRAY['Free Legal Aid for Women', 'Legal Defense Representation', 'Pre-Litigation Counseling', 'Zero FIR Assistance', 'Victim Compensation Filing'],
  ARRAY['Ground Floor Access', 'Official Paralegal Volunteers Present'],
  'VERIFIED_CURRENT'
),
(
  'sp_shelter_1',
  'Swadhar Greh Women Crisis Short-Stay Home',
  'EMERGENCY_SHELTER',
  'Emergency Shelters',
  'Block C, Institutional Area, Sector 5',
  28.6250, 77.2250,
  '011-26514455',
  '24 Hours / 7 Days',
  true,
  'Ministry of Women and Child Development Statutory Shelter Directory',
  '2026-11-02T00:00:00Z',
  ARRAY['Immediate Emergency Accommodation', 'Food & Clothing', '24-Hour Female Warden', 'Medical & Counseling Follow-up', 'Police Liaison'],
  ARRAY['Gated Compound with Security Post', 'Biometric/Register Visitor Log', 'Emergency Transport Vehicle'],
  'VERIFIED_CURRENT'
)
ON CONFLICT (external_id) DO NOTHING;
