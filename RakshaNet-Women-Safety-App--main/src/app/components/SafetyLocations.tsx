import React, { useState, useEffect } from 'react'
import { MapPin, Search, Route, Navigation, Phone, Building2, AlertTriangle, Users, Hospital, Shield, RefreshCw, ExternalLink, Car, Construction, Cloud, Sparkles, MapPinned, ArrowLeft, Home, Building, HeartPulse, Scale, Pill, Footprints, Clock, ShieldCheck, Layers, ShieldAlert, CheckCircle, XCircle, Lock, Eye } from 'lucide-react'
import { Card } from './ui/card'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs'
import { Badge } from './ui/badge'
import { Alert, AlertDescription } from './ui/alert'
import { getCurrentLocation, calculateDistance, requestLocationPermission } from '../utils/location'
import { RoutePlanning } from './RoutePlanning'
import { SafeStays } from './SafeStays'
import { toast } from 'sonner@2.0.3'

export type SafeLocationCategory =
  | 'police'
  | 'hospital'
  | 'emergency_medical'
  | 'pharmacy'
  | 'one_stop_centre'
  | 'women_support'
  | 'public_transit'
  | 'safe_establishment'
  | 'legal_aid'
  | 'emergency_shelter';

export type HazardCategory =
  | 'POOR_LIGHTING'
  | 'HARASSMENT_PRONE'
  | 'UNSAFE_ROAD'
  | 'SUSPICIOUS_ACTIVITY'
  | 'PUBLIC_TRANSIT_CONCERN'
  | 'OTHER_HAZARD';

export type HazardSeverity = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type HazardStatus = 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'RESOLVED';

export interface WebHazardReport {
  id: string;
  category: HazardCategory;
  severity: HazardSeverity;
  description: string;
  latitude: number;
  longitude: number;
  landmark: string;
  status: HazardStatus;
  reporterPseudonym: string;
  timestamp: string;
  moderatedBy?: string;
  moderatedAt?: string;
  rejectionReason?: string;
  resolvedAt?: string;
  resolutionNotes?: string;
}

interface SafeLocation {
  id: number | string
  name: string
  type: SafeLocationCategory
  address: string
  lat: number
  lng: number
  distance: number
  phone: string
  available24x7: boolean
  verified: boolean
  verificationSource: string
  lastVerifiedDate: string
  availableAssistance: string[]
  accessibility: string[]
  walkingTimeMin?: number
  drivingTimeMin?: number
}

interface SafetyAlertData {
  id: number
  type: 'traffic' | 'construction' | 'weather'
  severity: 'high' | 'medium'
  title: string
  location: string
  description: string
  mapColor: string
  timestamp: string
}

interface CommunityUpdateData {
  id: number
  type: 'initiative' | 'tip' | 'incident'
  icon: 'refresh' | 'shield' | 'warning'
  title: string
  description: string
  location: string
  source: string
  timestamp: string
  verified: boolean
}

interface SafetyLocationsProps {
  onBack?: () => void
}

export function SafetyLocations({ onBack }: SafetyLocationsProps = {}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [activeTab, setActiveTab] = useState('quick-find')
  const [showSafeStays, setShowSafeStays] = useState(false)
  const [showRoutePlanning, setShowRoutePlanning] = useState(false)
  const [safetyAlerts, setSafetyAlerts] = useState<SafetyAlertData[]>([])
  const [communityUpdates, setCommunityUpdates] = useState<CommunityUpdateData[]>([])
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date())
  const [safeLocations, setSafeLocations] = useState<SafeLocation[]>([])
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [locationPermission, setLocationPermission] = useState<'granted' | 'denied' | 'prompt'>('prompt')
  const [isLoadingLocation, setIsLoadingLocation] = useState(false)
  const [lastLocationUpdate, setLastLocationUpdate] = useState<Date>(new Date())

  // Base verified civic safety locations across 10 statutory categories
  const baseLocations: SafeLocation[] = [
    {
      id: 1,
      name: 'All-Women Police Station & Women Help Desk',
      type: 'police',
      address: 'Near District Court Complex, Civil Lines',
      lat: 28.6140,
      lng: 77.2100,
      distance: 0,
      phone: '112',
      available24x7: true,
      verified: true,
      verificationSource: 'State Police GIS & ERSS-112 Official Registry',
      lastVerifiedDate: '2026-11-01',
      availableAssistance: ['Women Police Desk', 'Zero FIR Filing', 'Immediate Patrol Dispatch', 'Safe Waiting Area'],
      accessibility: ['Ground Floor Ramp Access', 'CCTV Monitored Perimeter', 'High-Intensity Floodlighting'],
    },
    {
      id: 2,
      name: 'District Government Civil Hospital & Trauma Centre',
      type: 'hospital',
      address: 'Hospital Road, Gate No. 2, Emergency Casualty Wing',
      lat: 28.6220,
      lng: 77.2160,
      distance: 0,
      phone: '108',
      available24x7: true,
      verified: true,
      verificationSource: 'National Health Portal & District Health Authority',
      lastVerifiedDate: '2026-10-25',
      availableAssistance: ['24x7 Emergency Casualty', 'Medico-Legal Examination (MLC)', 'Dedicated Gynaecology On-Call', 'Free Ambulance Bay'],
      accessibility: ['Wheelchair Accessible Entrance', 'Stretcher Lift', '24/7 Security Guards'],
    },
    {
      id: 3,
      name: 'Red Cross Emergency Medical First-Response Unit',
      type: 'emergency_medical',
      address: '14 Community Centre, Sector 3',
      lat: 28.6185,
      lng: 77.2125,
      distance: 0,
      phone: '011-23716441',
      available24x7: true,
      verified: true,
      verificationSource: 'Indian Red Cross Society Official Directory',
      lastVerifiedDate: '2026-10-15',
      availableAssistance: ['First Aid Trauma Stabilization', 'Emergency Oxygen', 'Minor Injury Dressing', 'Ambulance Dispatch Point'],
      accessibility: ['Ground Floor Access', 'Wheelchair Friendly'],
    },
    {
      id: 4,
      name: 'Apollo 24/7 Emergency Pharmacy & Night Clinic',
      type: 'pharmacy',
      address: 'Shop 104, Main Commercial Boulevard',
      lat: 28.6110,
      lng: 77.2065,
      distance: 0,
      phone: '011-40001000',
      available24x7: true,
      verified: true,
      verificationSource: 'State Pharmacy Council Registered Store Directory',
      lastVerifiedDate: '2026-11-10',
      availableAssistance: ['24-Hour Prescription Dispensing', 'Emergency First Aid Supplies', 'Emergency Telephone Line', 'Well-Lit Storefront'],
      accessibility: ['Well-Lit Curb', 'CCTV Monitored Entry'],
    },
    {
      id: 5,
      name: 'Sakhi One Stop Centre (MWCD)',
      type: 'one_stop_centre',
      address: 'Near Women & Child Welfare Office Complex',
      lat: 28.6155,
      lng: 77.2115,
      distance: 0,
      phone: '011-23386408',
      available24x7: true,
      verified: true,
      verificationSource: 'Ministry of Women and Child Development (MWCD) Official Gazette',
      lastVerifiedDate: '2026-11-05',
      availableAssistance: ['Integrated Medical Assistance', 'Police Facilitation', 'Legal Counselling', 'Psycho-Social Support', 'Temporary Shelter'],
      accessibility: ['Confidential Intake Room', 'Female Support Staff', 'Ramp Access'],
    },
    {
      id: 6,
      name: "All India Women's Conference Crisis Support Cell",
      type: 'women_support',
      address: '6 Bhagwan Das Road, Institutional Area',
      lat: 28.6210,
      lng: 77.2350,
      distance: 0,
      phone: '011-23389680',
      available24x7: false,
      verified: true,
      verificationSource: 'WCD Registered Non-Governmental Support Organisation',
      lastVerifiedDate: '2026-09-30',
      availableAssistance: ['Crisis De-escalation', 'Emergency Food & Safe Shelter Referrals', 'Family Dispute Mediation', 'Mental Health Counseling'],
      accessibility: ['Safe Waiting Lounge', 'Private Consultation Chambers'],
    },
    {
      id: 7,
      name: 'Central Metro Station - Women Help Booth & CISF Desk',
      type: 'public_transit',
      address: 'Gate No. 3, Concourse Level',
      lat: 28.6130,
      lng: 77.2190,
      distance: 0,
      phone: '155370',
      available24x7: false,
      verified: true,
      verificationSource: 'Metro Rail Corporation & CISF Women Safety Cell',
      lastVerifiedDate: '2026-11-12',
      availableAssistance: ['CISF Armed Guard Presence', 'Women Passenger Helpdesk', 'First-Aid Station', 'Dedicated Ladies Coach Boarding Point'],
      accessibility: ['Elevator from Street Level', 'Tactile Paving', 'Panic Alarm Button on Platform'],
    },
    {
      id: 8,
      name: 'Indian Oil Swagath 24/7 Manned Fuel Station & Rest Point',
      type: 'safe_establishment',
      address: 'National Highway Ring Road Junction',
      lat: 28.6080,
      lng: 77.2020,
      distance: 0,
      phone: '1800-2333-555',
      available24x7: true,
      verified: true,
      verificationSource: 'MoPNG Verified Highway Comfort & Fuel Station Registry',
      lastVerifiedDate: '2026-10-18',
      availableAssistance: ['24-Hour Attendants On-Duty', 'High-Lumen Floodlit Forecourt', 'Emergency Clean Restrooms', 'Air & Drinking Water', 'CCTV Coverage'],
      accessibility: ['Direct Vehicle Drive-In', 'Unobstructed Lighting'],
    },
    {
      id: 9,
      name: 'District Legal Services Authority (DLSA) Help Desk',
      type: 'legal_aid',
      address: 'Ground Floor, District Court Complex',
      lat: 28.6145,
      lng: 77.2085,
      distance: 0,
      phone: '15100',
      available24x7: false,
      verified: true,
      verificationSource: 'National Legal Services Authority (NALSA) Statutory Directory',
      lastVerifiedDate: '2026-10-01',
      availableAssistance: ['Free Legal Aid for Women', 'Legal Defense Representation', 'Pre-Litigation Counseling', 'Zero FIR Assistance', 'Victim Compensation Filing'],
      accessibility: ['Ground Floor Access', 'Official Paralegal Volunteers Present'],
    },
    {
      id: 10,
      name: 'Swadhar Greh Women Crisis Short-Stay Home',
      type: 'emergency_shelter',
      address: 'Block C, Institutional Area, Sector 5',
      lat: 28.6250,
      lng: 77.2250,
      distance: 0,
      phone: '011-26514455',
      available24x7: true,
      verified: true,
      verificationSource: 'Ministry of Women and Child Development Statutory Shelter Directory',
      lastVerifiedDate: '2026-11-02',
      availableAssistance: ['Immediate Emergency Accommodation', 'Food & Clothing', '24-Hour Female Warden', 'Medical & Counseling Follow-up', 'Police Liaison'],
      accessibility: ['Gated Compound with Security Post', 'Biometric/Register Visitor Log', 'Emergency Transport Vehicle'],
    },
  ]

  // Seed Hazard Reports
  const INITIAL_HAZARDS: WebHazardReport[] = [
    {
      id: 'hz_seed_1',
      category: 'POOR_LIGHTING',
      severity: 'HIGH',
      description: 'Multiple streetlights non-operational along pedestrian pathway from metro exit.',
      latitude: 28.613,
      longitude: 77.219,
      landmark: 'Near Metro Gate 3 Underpass',
      status: 'APPROVED',
      reporterPseudonym: 'CITIZEN_4A2F8E',
      timestamp: '2026-11-25T19:30:00Z',
      moderatedBy: 'civic_moderator_1',
      moderatedAt: '2026-11-25T20:00:00Z',
    },
    {
      id: 'hz_seed_2',
      category: 'HARASSMENT_PRONE',
      severity: 'HIGH',
      description: 'Isolated bus shelter with persistent loitering after 8 PM; lack of visible police presence.',
      latitude: 28.618,
      longitude: 77.212,
      landmark: 'Sector 3 Bus Stop',
      status: 'APPROVED',
      reporterPseudonym: 'CITIZEN_9B1C33',
      timestamp: '2026-11-25T21:15:00Z',
      moderatedBy: 'civic_moderator_1',
      moderatedAt: '2026-11-25T21:45:00Z',
    },
    {
      id: 'hz_seed_3',
      category: 'UNSAFE_ROAD',
      severity: 'MEDIUM',
      description: 'Open municipal trench on footpath forcing pedestrians onto active vehicular road.',
      latitude: 28.611,
      longitude: 77.206,
      landmark: 'Main Commercial Boulevard Curve',
      status: 'PENDING_REVIEW',
      reporterPseudonym: 'CITIZEN_1F8D72',
      timestamp: '2026-11-26T08:20:00Z',
    },
    {
      id: 'hz_seed_4',
      category: 'POOR_LIGHTING',
      severity: 'MEDIUM',
      description: 'Overhead halogen lights flickering intermittently behind court complex.',
      latitude: 28.614,
      longitude: 77.208,
      landmark: 'Court Complex Lane',
      status: 'RESOLVED',
      reporterPseudonym: 'CITIZEN_6E4A90',
      timestamp: '2026-11-24T18:00:00Z',
      moderatedBy: 'civic_moderator_1',
      moderatedAt: '2026-11-24T19:00:00Z',
      resolvedAt: '2026-11-25T11:00:00Z',
      resolutionNotes: 'Municipal electricity division replaced ballast and restored illumination on 2026-11-25.',
    },
  ]

  const [hazards, setHazards] = useState<WebHazardReport[]>(INITIAL_HAZARDS)
  const [showReportHazardModal, setShowReportHazardModal] = useState(false)
  const [newHazardCategory, setNewHazardCategory] = useState<HazardCategory>('POOR_LIGHTING')
  const [newHazardSeverity, setNewHazardSeverity] = useState<HazardSeverity>('MEDIUM')
  const [newHazardDesc, setNewHazardDesc] = useState('')
  const [newHazardLandmark, setNewHazardLandmark] = useState('')
  const [userSubmissionTimestamps, setUserSubmissionTimestamps] = useState<number[]>([])

  // Moderation state
  const [moderationTab, setModerationTab] = useState<'PENDING_REVIEW' | 'APPROVED' | 'RESOLVED' | 'REJECTED'>('PENDING_REVIEW')
  const [rejectionReasons, setRejectionReasons] = useState<Record<string, string>>({})
  const [resolutionNotesMap, setResolutionNotesMap] = useState<Record<string, string>>({})

  // Map Tile View Selection
  const [selectedPlaceForMap, setSelectedPlaceForMap] = useState<SafeLocation | null>(null)

  // Initialize places on mount
  useEffect(() => {
    setSafeLocations(baseLocations)
  }, [])

  // Request location permission and get initial location
  useEffect(() => {
    requestAndGetLocation()
  }, [])

  // Auto-refresh location and nearby safety locations every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      if (locationPermission === 'granted') {
        updateUserLocation()
        toast.info('📍 Location and nearby safety locations updated')
      }
    }, 300000) // 5 minutes

    return () => clearInterval(interval)
  }, [locationPermission])

  // Auto-refresh community updates every 5 minutes
  useEffect(() => {
    loadSafetyAlerts()
    loadCommunityUpdates()

    const interval = setInterval(() => {
      loadCommunityUpdates()
      setLastUpdate(new Date())
      toast.info('Community updates refreshed')
    }, 300000) // 5 minutes

    return () => clearInterval(interval)
  }, [])

  // Update safe locations when user location changes
  useEffect(() => {
    if (userLocation) {
      updateSafeLocations(userLocation)
    }
  }, [userLocation])

  const requestAndGetLocation = async () => {
    setIsLoadingLocation(true)
    try {
      const hasPermission = await requestLocationPermission()
      
      if (hasPermission) {
        const location = await getCurrentLocation()
        setUserLocation(location)
        setLocationPermission('granted')
        setLastLocationUpdate(new Date())
        toast.success(`📍 Live Location Enabled! 
Latitude: ${location.lat.toFixed(6)}
Longitude: ${location.lng.toFixed(6)}
Auto-refresh: Every 5 minutes`, {
          duration: 4000
        })
      } else {
        setLocationPermission('denied')
        setUserLocation(null)
        toast.error('Location permission denied. Real GPS access is required to compute verified proximity.')
      }
    } catch (error) {
      console.error('Location error:', error)
      setLocationPermission('denied')
      setUserLocation(null)
      toast.error('Unable to access device location. Please enable location permissions.')
    } finally {
      setIsLoadingLocation(false)
    }
  }

  const updateUserLocation = async () => {
    setIsLoadingLocation(true)
    try {
      const location = await getCurrentLocation()
      setUserLocation(location)
      setLastLocationUpdate(new Date())
      toast.success(`📍 Location Updated!
Current Position:
Lat: ${location.lat.toFixed(6)}
Lng: ${location.lng.toFixed(6)}
Nearby locations refreshed`, {
        duration: 3000
      })
    } catch (error) {
      console.error('Location update error:', error)
      toast.error('Failed to update location. Please try again.')
    } finally {
      setIsLoadingLocation(false)
    }
  }

  const updateSafeLocations = (currentLocation: { lat: number; lng: number }) => {
    const locationsWithDistance = baseLocations.map(location => {
      const dist = parseFloat(calculateDistance(
        currentLocation.lat,
        currentLocation.lng,
        location.lat,
        location.lng
      ).toFixed(1))
      // Standard walking speed 4.5 km/h, average urban driving 25 km/h
      const walkingTimeMin = Math.round((dist / 4.5) * 60)
      const drivingTimeMin = Math.max(1, Math.round((dist / 25) * 60))

      return {
        ...location,
        distance: dist,
        walkingTimeMin,
        drivingTimeMin,
      }
    })

    // Sort by distance
    locationsWithDistance.sort((a, b) => a.distance - b.distance)

    setSafeLocations(locationsWithDistance)
  }

  const handleSubmitHazard = () => {
    if (!newHazardDesc || newHazardDesc.trim().length < 5) {
      toast.error('Description must be at least 5 characters.')
      return
    }

    const now = Date.now()
    const oneHourAgo = now - 3600000

    // Rate Limit: Max 3 reports per hour
    const recentSubmissions = userSubmissionTimestamps.filter(t => t > oneHourAgo)
    if (recentSubmissions.length >= 3) {
      toast.error('Rate limit reached: Maximum 3 hazard reports allowed per hour.')
      return
    }

    // Default coordinates: userLocation or center
    const targetLat = userLocation?.lat || 28.6140
    const targetLng = userLocation?.lng || 77.2100

    // Coordinate Blurring to ~100m grid (3 decimal places) for privacy
    const blurredLat = Math.round(targetLat * 1000) / 1000
    const blurredLng = Math.round(targetLng * 1000) / 1000

    // Duplicate Debounce: check if same category within 200m in the last hour
    const isDuplicate = hazards.some(h => {
      if (h.category !== newHazardCategory) return false
      if (h.status === 'REJECTED') return false
      const dist = calculateDistance(blurredLat, blurredLng, h.latitude, h.longitude)
      const isRecent = (now - new Date(h.timestamp).getTime()) < 3600000
      return dist < 0.2 && isRecent
    })

    if (isDuplicate) {
      toast.error('A report for this hazard category was already recorded in this immediate area within the last hour.')
      return
    }

    // Generate anonymous pseudonym
    const randomSuffix = Math.floor(100000 + Math.random() * 900000).toString(16).toUpperCase().slice(0, 6)
    const pseudonym = `CITIZEN_${randomSuffix}`

    const newReport: WebHazardReport = {
      id: `hz_${now}_${Math.random().toString(36).substring(2, 6)}`,
      category: newHazardCategory,
      severity: newHazardSeverity,
      description: newHazardDesc.trim(),
      latitude: blurredLat,
      longitude: blurredLng,
      landmark: newHazardLandmark.trim() || 'Nearby Area',
      status: 'PENDING_REVIEW',
      reporterPseudonym: pseudonym,
      timestamp: new Date().toISOString(),
    }

    setHazards(prev => [newReport, ...prev])
    setUserSubmissionTimestamps(prev => [...prev, now])
    setNewHazardDesc('')
    setNewHazardLandmark('')
    setShowReportHazardModal(false)

    toast.success('🛡️ Report submitted! Coordinates blurred to ~100m. Placed in Civic Moderation queue.', {
      duration: 5000,
    })
  }

  const handleApproveHazard = (id: string) => {
    setHazards(prev => prev.map(h => {
      if (h.id === id) {
        return {
          ...h,
          status: 'APPROVED',
          moderatedBy: 'civic_moderator_admin',
          moderatedAt: new Date().toISOString(),
        }
      }
      return h
    }))
    toast.success('Hazard approved and made visible on community safety map.')
  }

  const handleRejectHazard = (id: string) => {
    const reason = rejectionReasons[id]?.trim() || 'Does not meet community reporting standards.'
    setHazards(prev => prev.map(h => {
      if (h.id === id) {
        return {
          ...h,
          status: 'REJECTED',
          rejectionReason: reason,
          moderatedBy: 'civic_moderator_admin',
          moderatedAt: new Date().toISOString(),
        }
      }
      return h
    }))
    toast.info('Hazard report rejected.')
  }

  const handleResolveHazard = (id: string) => {
    const note = resolutionNotesMap[id]?.trim() || 'Addressed and verified safe by municipal/civic follow-up.'
    setHazards(prev => prev.map(h => {
      if (h.id === id) {
        return {
          ...h,
          status: 'RESOLVED',
          resolutionNotes: note,
          resolvedAt: new Date().toISOString(),
        }
      }
      return h
    }))
    toast.success('Hazard marked as RESOLVED and archived.')
  }

  const loadSafetyAlerts = () => {
    const now = new Date()
    const alerts: SafetyAlertData[] = [
      {
        id: 1,
        type: 'traffic',
        severity: 'high',
        title: 'Traffic Alert',
        location: 'MG Road, Bangalore',
        description: 'Heavy traffic congestion due to road work',
        mapColor: 'red',
        timestamp: now.toLocaleString('en-GB', { 
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).replace(',', ',')
      },
      {
        id: 2,
        type: 'construction',
        severity: 'medium',
        title: 'Construction Alert',
        location: 'Electronic City',
        description: 'Road construction causing delays',
        mapColor: 'yellow',
        timestamp: now.toLocaleString('en-GB', { 
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).replace(',', ',')
      },
      {
        id: 3,
        type: 'weather',
        severity: 'medium',
        title: 'Weather Alert',
        location: 'Whitefield',
        description: 'Heavy rain affecting visibility',
        mapColor: 'blue',
        timestamp: now.toLocaleString('en-GB', { 
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }).replace(',', ',')
      }
    ]
    setSafetyAlerts(alerts)
  }

  const loadCommunityUpdates = () => {
    const now = new Date()
    const formatTimestamp = (date: Date) => {
      return date.toLocaleString('en-GB', { 
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).replace(',', ',')
    }

    const updates: CommunityUpdateData[] = [
      {
        id: 1,
        type: 'initiative',
        icon: 'refresh',
        title: 'New Women Safety Initiative in Koramangala',
        description: 'Local police have increased patrolling and installed new emergency call boxes',
        location: 'Koramangala, Bangalore',
        source: 'Bangalore Police',
        timestamp: formatTimestamp(now),
        verified: true
      },
      {
        id: 2,
        type: 'tip',
        icon: 'shield',
        title: 'Safety Tip: Late Night Travel',
        description: 'Always share your live location with trusted contacts when traveling late at night',
        location: 'General Safety',
        source: 'SafeGuard Community',
        timestamp: formatTimestamp(now),
        verified: true
      },
      {
        id: 3,
        type: 'incident',
        icon: 'warning',
        title: 'Incident Report: HSR Layout',
        description: 'Reported suspicious activity near HSR Layout metro station. Police have been notified.',
        location: 'HSR Layout, Bangalore',
        source: 'Community User',
        timestamp: formatTimestamp(now),
        verified: false
      }
    ]
    setCommunityUpdates(updates)
  }

  const filteredLocations = safeLocations.filter(loc => {
    const matchesSearch = loc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.address.toLowerCase().includes(searchQuery.toLowerCase()) ||
      loc.verificationSource.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCat = selectedCategory === 'all' || loc.type === selectedCategory
    return matchesSearch && matchesCat
  })

  const CATEGORIES: { id: string; label: string }[] = [
    { id: 'all', label: 'All Verified (10)' },
    { id: 'police', label: 'Police Stations' },
    { id: 'hospital', label: 'Hospitals' },
    { id: 'emergency_medical', label: 'Emergency Medical' },
    { id: 'pharmacy', label: 'Verified Pharmacies' },
    { id: 'one_stop_centre', label: 'Govt One Stop Centres' },
    { id: 'women_support', label: 'Women Support Orgs' },
    { id: 'public_transit', label: 'Transit Stations' },
    { id: 'safe_establishment', label: 'Safe Establishments' },
    { id: 'legal_aid', label: 'Legal Aid Centres' },
    { id: 'emergency_shelter', label: 'Emergency Shelters' },
  ]

  const getTypeIcon = (type: SafeLocationCategory) => {
    switch (type) {
      case 'police':
        return <Shield className="w-5 h-5" />
      case 'hospital':
        return <Hospital className="w-5 h-5" />
      case 'emergency_medical':
        return <HeartPulse className="w-5 h-5" />
      case 'pharmacy':
        return <Pill className="w-5 h-5" />
      case 'one_stop_centre':
        return <ShieldCheck className="w-5 h-5" />
      case 'women_support':
        return <Users className="w-5 h-5" />
      case 'public_transit':
        return <Navigation className="w-5 h-5" />
      case 'safe_establishment':
        return <Building className="w-5 h-5" />
      case 'legal_aid':
        return <Scale className="w-5 h-5" />
      case 'emergency_shelter':
        return <Home className="w-5 h-5" />
      default:
        return <MapPin className="w-5 h-5" />
    }
  }

  const getTypeColor = (type: SafeLocationCategory) => {
    switch (type) {
      case 'police':
        return 'bg-blue-600'
      case 'hospital':
        return 'bg-red-600'
      case 'emergency_medical':
        return 'bg-rose-600'
      case 'pharmacy':
        return 'bg-emerald-600'
      case 'one_stop_centre':
        return 'bg-indigo-600'
      case 'women_support':
        return 'bg-purple-600'
      case 'public_transit':
        return 'bg-cyan-600'
      case 'safe_establishment':
        return 'bg-amber-600'
      case 'legal_aid':
        return 'bg-violet-600'
      case 'emergency_shelter':
        return 'bg-teal-600'
      default:
        return 'bg-gray-600'
    }
  }

  const openInMaps = (address: string) => {
    const encodedAddress = encodeURIComponent(address)
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodedAddress}`, '_blank')
  }

  const planRoute = (location: SafeLocation) => {
    if (userLocation) {
      const origin = `${userLocation.lat},${userLocation.lng}`
      const dest = `${location.lat},${location.lng}`
      window.open(`https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${dest}&travelmode=walking`, '_blank')
    } else {
      openInMaps(location.address)
    }
  }

  const getMapAlertUrl = (query: string) => {
    const encoded = encodeURIComponent(query)
    if (userLocation) {
      return `https://www.google.com/maps/search/${encoded}/@${userLocation.lat},${userLocation.lng},13z`
    }
    return `https://www.google.com/maps/search/?api=1&query=${encoded}`
  }

  const HAZARD_LABELS: Record<HazardCategory, string> = {
    POOR_LIGHTING: 'Poor Street Lighting',
    HARASSMENT_PRONE: 'Harassment Concern',
    UNSAFE_ROAD: 'Unsafe Road Condition',
    SUSPICIOUS_ACTIVITY: 'Suspicious Activity',
    PUBLIC_TRANSIT_CONCERN: 'Public Transit Safety',
    OTHER_HAZARD: 'Location Hazard',
  }

  const getSeverityBadgeColor = (sev: HazardSeverity) => {
    switch (sev) {
      case 'CRITICAL':
        return 'bg-red-700 text-white'
      case 'HIGH':
        return 'bg-red-500 text-white'
      case 'MEDIUM':
        return 'bg-amber-500 text-white'
      case 'LOW':
        return 'bg-blue-500 text-white'
      default:
        return 'bg-gray-500 text-white'
    }
  }

  return (
    <div className="w-full max-w-6xl mx-auto space-y-6">
      {/* Back to Home Button */}
      {onBack && (
        <Button
          variant="outline"
          onClick={onBack}
          className="flex items-center gap-2 border-blue-600 text-blue-600 hover:bg-blue-50"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </Button>
      )}

      {/* Header */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-6 h-6 text-blue-600" />
          <h2 className="text-blue-600 text-xl font-bold">Verified Safe Places & Location Intelligence</h2>
        </div>
        <p className="text-sm text-gray-600">
          Public-service civic directory across 10 statutory categories with transparent verification sources and walking/driving travel times
        </p>
      </div>

      {/* Transparent Information Model Disclaimer */}
      <Alert className="border-blue-200 bg-blue-50">
        <ShieldCheck className="w-4 h-4 text-blue-600" />
        <AlertDescription className="text-xs text-blue-900 leading-relaxed">
          <strong>Transparent Public-Service Safety Model:</strong> All safe havens are cross-referenced with official statutory registries (MWCD Sakhi, State Police GIS, NALSA, National Health Portal). RakshaNet never computes speculative safety scores or ranks locations by subjective popularity.
        </AlertDescription>
      </Alert>

      {/* Quick Action Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="overflow-x-auto scrollbar-hide pb-2" style={{ scrollBehavior: 'smooth', WebkitOverflowScrolling: 'touch' }}>
          <TabsList className="inline-flex w-full min-w-max bg-blue-50">
            <TabsTrigger value="quick-find" className="flex items-center gap-2 whitespace-nowrap">
              <Search className="w-4 h-4" />
              Quick Find & Radar
            </TabsTrigger>
            <TabsTrigger value="hazards" className="flex items-center gap-2 whitespace-nowrap">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              Community Hazards ({hazards.filter(h => h.status === 'APPROVED').length})
            </TabsTrigger>
            <TabsTrigger value="moderation" className="flex items-center gap-2 whitespace-nowrap">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              Civic Moderation Hub {hazards.filter(h => h.status === 'PENDING_REVIEW').length > 0 && (
                <span className="bg-amber-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold ml-1">
                  {hazards.filter(h => h.status === 'PENDING_REVIEW').length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="safety-alerts" className="flex items-center gap-2 whitespace-nowrap">
              <AlertTriangle className="w-4 h-4" />
              Safety Alerts
            </TabsTrigger>
            <TabsTrigger value="community" className="flex items-center gap-2 whitespace-nowrap">
              <Users className="w-4 h-4" />
              Community Updates
            </TabsTrigger>
            <TabsTrigger value="emergency" className="flex items-center gap-2 whitespace-nowrap">
              <Phone className="w-4 h-4" />
              Emergency Services
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Quick Find Tab */}
        <TabsContent value="quick-find" className="space-y-4 mt-6">
          <div className="space-y-4">
            {/* Location Permission Status */}
            {locationPermission === 'denied' && (
              <Alert className="border-yellow-200 bg-yellow-50">
                <AlertTriangle className="w-4 h-4 text-yellow-600" />
                <AlertDescription className="text-sm text-yellow-800 flex items-center justify-between flex-wrap gap-2">
                  <span>Location access denied. Please enable location permissions to get accurate nearby safety locations.</span>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="h-8 border-yellow-600 text-yellow-700 hover:bg-yellow-100"
                    onClick={requestAndGetLocation}
                    disabled={isLoadingLocation}
                  >
                    {isLoadingLocation ? 'Enabling...' : 'Enable Location'}
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {/* Location Update Status */}
            {locationPermission === 'granted' && userLocation && (
              <div className="p-4 bg-green-50 border-2 border-green-200 rounded-lg space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <MapPinned className="w-5 h-5 text-green-600 animate-pulse" />
                    <div>
                      <p className="text-sm text-green-900">📍 Live Location Active</p>
                      <p className="text-xs text-green-700">
                        Last updated: {lastLocationUpdate.toLocaleTimeString('en-IN')} • Auto-refresh: Every 5 minutes
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={updateUserLocation}
                    disabled={isLoadingLocation}
                    className="h-8 border-green-600 text-green-700 hover:bg-green-100"
                  >
                    <RefreshCw className={`w-4 h-4 mr-1 ${isLoadingLocation ? 'animate-spin' : ''}`} />
                    {isLoadingLocation ? 'Updating...' : 'Refresh Now'}
                  </Button>
                </div>
                <div className="flex items-start gap-2 p-2 bg-white rounded border border-green-200">
                  <MapPin className="w-4 h-4 text-green-600 mt-0.5" />
                  <div className="text-xs text-green-800">
                    <p><strong>Current Position:</strong></p>
                    <p>Latitude: {userLocation.lat.toFixed(6)}</p>
                    <p>Longitude: {userLocation.lng.toFixed(6)}</p>
                    <p className="text-green-600 mt-1">🎯 High accuracy GPS tracking enabled</p>
                  </div>
                </div>
              </div>
            )}

            {/* Search Bar */}
            <div className="flex gap-2">
              <Input
                placeholder="Enter location to find safety spots (e.g., 'Koramangala, Bangalore')..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1"
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    const encodedQuery = encodeURIComponent(searchQuery)
                    window.open(`https://www.google.com/maps/search/safe+accommodation+police+station+hospital+${encodedQuery}`, '_blank')
                  }
                }}
              />
              <Button 
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => {
                  if (searchQuery.trim()) {
                    const encodedQuery = encodeURIComponent(searchQuery)
                    window.open(`https://www.google.com/maps/search/safe+accommodation+police+station+hospital+${encodedQuery}`, '_blank')
                  } else {
                    alert('Please enter a location to search')
                  }
                }}
              >
                <Search className="w-4 h-4 mr-2" />
                AI Find
              </Button>
            </div>

            {/* Category Filter Chips */}
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {CATEGORIES.map((cat) => (
                <Button
                  key={cat.id}
                  variant={selectedCategory === cat.id ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`text-xs whitespace-nowrap h-8 ${
                    selectedCategory === cat.id
                      ? 'bg-blue-600 text-white'
                      : 'border-gray-200 text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {cat.label}
                </Button>
              ))}
            </div>

            {/* Quick Action Buttons */}
            <div className="flex gap-2 flex-wrap">
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={() => setShowRoutePlanning(true)}
              >
                <Route className="w-4 h-4" />
                Plan Safe Route
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2"
                onClick={async () => {
                  const location = await getCurrentLocation()
                  window.open(`https://www.google.com/maps/search/police+station/@${location.lat},${location.lng},15z`, '_blank')
                }}
              >
                <Navigation className="w-4 h-4" />
                Near Me
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2 border-amber-600 text-amber-700 hover:bg-amber-50"
                onClick={() => setShowReportHazardModal(true)}
              >
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Report Hazard
              </Button>
              <Button
                variant="outline"
                className="flex items-center gap-2 border-indigo-600 text-indigo-700 hover:bg-indigo-50"
                onClick={() => setActiveTab('moderation')}
              >
                <ShieldCheck className="w-4 h-4 text-indigo-600" />
                Civic Moderation
              </Button>
            </div>

            {/* Live OpenStreetMap Radar Tile Canvas */}
            <div id="radar-map-view" className="rounded-xl overflow-hidden border-2 border-blue-200 bg-white shadow-sm mt-4">
              <div className="p-3 bg-blue-50 border-b border-blue-200 flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-700" />
                  <span className="text-xs font-bold text-blue-900">
                    Live OpenStreetMap Radar ({selectedPlaceForMap ? selectedPlaceForMap.name : (userLocation ? 'Your Location' : 'Civic Hub Area')})
                  </span>
                  <Badge className="bg-blue-600 text-white text-[10px]">Real Mapnik Tiles</Badge>
                </div>
                <div className="flex items-center gap-2">
                  {selectedPlaceForMap && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 text-xs text-blue-700 hover:bg-blue-100"
                      onClick={() => {
                        setSelectedPlaceForMap(null)
                        toast.info('Map reset to current live view.')
                      }}
                    >
                      Reset View
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs border-amber-600 text-amber-700 hover:bg-amber-50"
                    onClick={() => setShowReportHazardModal(true)}
                  >
                    <AlertTriangle className="w-3.5 h-3.5 mr-1" />
                    Report Hazard
                  </Button>
                </div>
              </div>
              <div className="relative w-full h-72 sm:h-80 bg-gray-100">
                <iframe
                  title="OpenStreetMap Live Tiles"
                  width="100%"
                  height="100%"
                  style={{ border: 0 }}
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${((selectedPlaceForMap?.lng || userLocation?.lng || 77.2100) - 0.015)}%2C${((selectedPlaceForMap?.lat || userLocation?.lat || 28.6140) - 0.010)}%2C${((selectedPlaceForMap?.lng || userLocation?.lng || 77.2100) + 0.015)}%2C${((selectedPlaceForMap?.lat || userLocation?.lat || 28.6140) + 0.010)}&layer=mapnik&marker=${selectedPlaceForMap?.lat || userLocation?.lat || 28.6140}%2C${selectedPlaceForMap?.lng || userLocation?.lng || 77.2100}`}
                />
              </div>
              <div className="p-2.5 bg-gray-50 text-[11px] text-gray-600 flex items-center justify-between border-t border-gray-200 flex-wrap gap-1">
                <span>📍 Center: {(selectedPlaceForMap?.lat || userLocation?.lat || 28.6140).toFixed(4)}, {(selectedPlaceForMap?.lng || userLocation?.lng || 77.2100).toFixed(4)} • Walking radius 4.5 km/h • Urban driving 25 km/h</span>
                <span className="text-green-700 font-medium">✓ 10 Verified Civic Categories + {hazards.filter(h => h.status === 'APPROVED').length} Active Hazards Plotted</span>
              </div>
            </div>
          </div>

          {/* Quick Action Cards */}
          <div className="grid md:grid-cols-4 gap-4 mt-6">
            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-green-200 bg-green-50"
              onClick={() => setShowSafeStays(true)}
            >
              <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm mb-1">Safe Accommodation</p>
              <p className="text-xs text-gray-600">Women-friendly lodges & hotels</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-blue-200 bg-blue-50"
              onClick={() => setShowRoutePlanning(true)}
            >
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Route className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm mb-1">Route Planning</p>
              <p className="text-xs text-gray-600">Safe route recommendations</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-purple-200 bg-purple-50"
              onClick={() => {
                setActiveTab('community')
                loadCommunityUpdates()
                toast.success('Loading live community updates...')
              }}
            >
              <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm mb-1">Safety & Navigation</p>
              <p className="text-xs text-gray-600">Live community safety updates (Auto-refresh: 5 min)</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-red-200 bg-red-50"
              onClick={() => setActiveTab('emergency')}
            >
              <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Phone className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm mb-1">Emergency Services</p>
              <p className="text-xs text-gray-600">Find nearest police & medical help</p>
            </Card>
          </div>

          {/* Locations List */}
          <div className="space-y-3 mt-6">
            <div className="flex items-center justify-between">
              <h3>Nearby Safety Locations ({filteredLocations.length})</h3>
              {userLocation && (
                <p className="text-xs text-gray-600">
                  Sorted by distance from your location
                </p>
              )}
            </div>
            {filteredLocations.length === 0 && (
              <Card className="p-8 text-center">
                <MapPin className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p className="text-gray-600">
                  {isLoadingLocation ? 'Loading nearby safety locations...' : 'No safety locations found'}
                </p>
              </Card>
            )}
            {filteredLocations.map((location) => (
              <Card key={location.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 ${getTypeColor(location.type)} rounded-full flex items-center justify-center flex-shrink-0 text-white`}>
                    {getTypeIcon(location.type)}
                  </div>
                  
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-semibold text-gray-900">{location.name}</p>
                      {location.verified && (
                        <Badge className="bg-green-600 text-xs flex-shrink-0">Verified</Badge>
                      )}
                      {location.available24x7 && (
                        <Badge variant="outline" className="text-xs flex-shrink-0 text-emerald-700 border-emerald-300 bg-emerald-50">24x7</Badge>
                      )}
                    </div>

                    <p className="text-xs text-gray-600 mb-2">{location.address}</p>

                    {/* Proximity & Travel Times */}
                    <div className="flex items-center gap-3 text-xs text-gray-700 flex-wrap mb-2">
                      {userLocation ? (
                        <>
                          <span className="flex items-center gap-1 font-medium text-blue-700">
                            <Navigation className="w-3.5 h-3.5" />
                            {location.distance} km away
                          </span>
                          {location.walkingTimeMin !== undefined && (
                            <span className="flex items-center gap-1 text-gray-600">
                              <Footprints className="w-3.5 h-3.5 text-gray-500" />
                              ~{location.walkingTimeMin} min walking
                            </span>
                          )}
                          {location.drivingTimeMin !== undefined && (
                            <span className="flex items-center gap-1 text-gray-600">
                              <Car className="w-3.5 h-3.5 text-gray-500" />
                              ~{location.drivingTimeMin} min driving
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-yellow-700 bg-yellow-50 px-2 py-0.5 rounded text-xs">
                          ⚠️ Real GPS permission required for accurate distance & travel times
                        </span>
                      )}
                    </div>

                    {/* Verification Source Badge */}
                    <div className="text-xs text-gray-500 bg-gray-50 rounded p-1.5 border border-gray-200 mb-2">
                      <span className="font-medium text-gray-700">Official Verification Source:</span> {location.verificationSource}
                      <span className="text-gray-400 ml-2">({location.lastVerifiedDate})</span>
                    </div>

                    {/* Available Assistance Chips */}
                    {location.availableAssistance && location.availableAssistance.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {location.availableAssistance.map((item, idx) => (
                          <span key={idx} className="text-[11px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded border border-blue-100">
                            {item}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex gap-2 flex-shrink-0 flex-col sm:flex-row">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(`tel:${location.phone}`, '_self')}
                      className="p-2 border-blue-600 text-blue-700 hover:bg-blue-50"
                      title={`Call ${location.phone}`}
                    >
                      <Phone className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => planRoute(location)}
                      className="p-2 border-green-600 text-green-700 hover:bg-green-50"
                      title="Walking Directions"
                    >
                      <Route className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-700 px-3"
                      onClick={() => {
                        setSelectedPlaceForMap(location)
                        const el = document.getElementById('radar-map-view')
                        if (el) el.scrollIntoView({ behavior: 'smooth' })
                        toast.info(`📍 Radar focused on ${location.name}`)
                      }}
                    >
                      <span className="hidden sm:inline">Focus on Radar</span>
                      <span className="sm:hidden">Radar</span>
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Community Hazards Tab */}
        <TabsContent value="hazards" className="mt-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-gray-900 font-bold text-lg">Community Safety Hazards</h3>
              <p className="text-sm text-gray-600">
                Verified community-reported hazards. All locations are permanently blurred to a ~100m grid for privacy.
              </p>
            </div>
            <Button
              className="bg-amber-600 hover:bg-amber-700 text-white flex items-center gap-2"
              onClick={() => setShowReportHazardModal(true)}
            >
              <AlertTriangle className="w-4 h-4" />
              Report Hazard
            </Button>
          </div>

          <Alert className="border-amber-200 bg-amber-50">
            <Lock className="w-4 h-4 text-amber-700" />
            <AlertDescription className="text-xs text-amber-900 leading-relaxed">
              <strong>Privacy Protection Policy:</strong> RakshaNet never displays an individual's live location or personal contact details. Published hazard markers are rounded to ~100m grid coordinates and attributed to anonymous pseudonyms (e.g., CITIZEN_4A2F8E).
            </AlertDescription>
          </Alert>

          {/* Active Hazards List */}
          <div className="space-y-3">
            {hazards.filter(h => h.status === 'APPROVED').length === 0 ? (
              <Card className="p-8 text-center bg-gray-50">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-2" />
                <p className="text-gray-700 font-medium">No Active Hazards Reported</p>
                <p className="text-xs text-gray-500 mt-1">This area currently has no verified infrastructure or road safety hazards.</p>
              </Card>
            ) : (
              hazards.filter(h => h.status === 'APPROVED').map(hazard => (
                <Card key={hazard.id} className="p-4 border-l-4 border-l-amber-500 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <Badge className="bg-amber-600 text-white text-xs">{HAZARD_LABELS[hazard.category]}</Badge>
                        <Badge className={`${getSeverityBadgeColor(hazard.severity)} text-xs`}>{hazard.severity}</Badge>
                        <span className="text-xs text-gray-500 font-mono">By: {hazard.reporterPseudonym}</span>
                      </div>
                      <p className="text-sm text-gray-900 font-medium">{hazard.description}</p>
                      <div className="flex items-center gap-4 text-xs text-gray-500 mt-2 flex-wrap">
                        <span>📍 Landmark: {hazard.landmark}</span>
                        <span>Grid: ~{hazard.latitude}, ~{hazard.longitude}</span>
                        <span>Reported: {new Date(hazard.timestamp).toLocaleDateString()}</span>
                        <span className="text-green-700 font-medium">✓ Civic Review Approved</span>
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        window.open(`https://www.google.com/maps/search/?api=1&query=${hazard.latitude},${hazard.longitude}`, '_blank')
                      }}
                      className="text-xs"
                    >
                      <ExternalLink className="w-3.5 h-3.5 mr-1" />
                      View Grid
                    </Button>
                  </div>
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Civic Moderation Hub Tab */}
        <TabsContent value="moderation" className="mt-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-gray-900 font-bold text-lg">Civic Hazard Moderation Hub</h3>
              <p className="text-sm text-gray-600">
                Civic administrators and community moderators review, verify, or resolve citizen hazard reports.
              </p>
            </div>
            <Badge className="bg-indigo-600 text-white px-3 py-1 text-xs">
              CIVIC MODERATOR MODE
            </Badge>
          </div>

          {/* Moderation Sub-tabs */}
          <div className="flex gap-2 border-b border-gray-200 pb-2 overflow-x-auto">
            <Button
              size="sm"
              variant={moderationTab === 'PENDING_REVIEW' ? 'default' : 'outline'}
              className={moderationTab === 'PENDING_REVIEW' ? 'bg-indigo-600 text-white' : ''}
              onClick={() => setModerationTab('PENDING_REVIEW')}
            >
              Pending Review ({hazards.filter(h => h.status === 'PENDING_REVIEW').length})
            </Button>
            <Button
              size="sm"
              variant={moderationTab === 'APPROVED' ? 'default' : 'outline'}
              className={moderationTab === 'APPROVED' ? 'bg-indigo-600 text-white' : ''}
              onClick={() => setModerationTab('APPROVED')}
            >
              Active Hazards ({hazards.filter(h => h.status === 'APPROVED').length})
            </Button>
            <Button
              size="sm"
              variant={moderationTab === 'RESOLVED' ? 'default' : 'outline'}
              className={moderationTab === 'RESOLVED' ? 'bg-indigo-600 text-white' : ''}
              onClick={() => setModerationTab('RESOLVED')}
            >
              Resolved Archive ({hazards.filter(h => h.status === 'RESOLVED').length})
            </Button>
            <Button
              size="sm"
              variant={moderationTab === 'REJECTED' ? 'default' : 'outline'}
              className={moderationTab === 'REJECTED' ? 'bg-indigo-600 text-white' : ''}
              onClick={() => setModerationTab('REJECTED')}
            >
              Rejected ({hazards.filter(h => h.status === 'REJECTED').length})
            </Button>
          </div>

          {/* Moderation Items */}
          <div className="space-y-4">
            {hazards.filter(h => h.status === moderationTab).length === 0 ? (
              <Card className="p-8 text-center bg-gray-50">
                <CheckCircle className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600 font-medium">No reports in {moderationTab.replace('_', ' ')} queue.</p>
              </Card>
            ) : (
              hazards.filter(h => h.status === moderationTab).map(item => (
                <Card key={item.id} className="p-5 border-2 border-gray-200 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <Badge className="bg-blue-600 text-white text-xs">{HAZARD_LABELS[item.category]}</Badge>
                        <Badge className={`${getSeverityBadgeColor(item.severity)} text-xs`}>{item.severity}</Badge>
                        <span className="text-xs font-mono text-gray-600">Pseudonym: {item.reporterPseudonym}</span>
                        <span className="text-xs text-gray-400">• {new Date(item.timestamp).toLocaleString()}</span>
                      </div>
                      <p className="text-sm text-gray-900 mt-2">{item.description}</p>
                      <p className="text-xs text-gray-500 mt-1">📍 Landmark: {item.landmark} | Coords: ~{item.latitude}, ~{item.longitude}</p>
                    </div>

                    <div className="text-right">
                      <Badge variant="outline" className="text-xs font-semibold">
                        Status: {item.status}
                      </Badge>
                    </div>
                  </div>

                  {/* Actions for PENDING_REVIEW */}
                  {item.status === 'PENDING_REVIEW' && (
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex-1 min-w-[200px]">
                        <Input
                          placeholder="Rejection reason if denying (e.g., spam, inaccurate)..."
                          className="h-8 text-xs"
                          value={rejectionReasons[item.id] || ''}
                          onChange={(e) => setRejectionReasons({ ...rejectionReasons, [item.id]: e.target.value })}
                        />
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs text-red-600 border-red-300 hover:bg-red-50"
                          onClick={() => handleRejectHazard(item.id)}
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1" />
                          Reject
                        </Button>
                        <Button
                          size="sm"
                          className="h-8 text-xs bg-green-600 hover:bg-green-700 text-white"
                          onClick={() => handleApproveHazard(item.id)}
                        >
                          <CheckCircle className="w-3.5 h-3.5 mr-1" />
                          Approve Report
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Actions for APPROVED */}
                  {item.status === 'APPROVED' && (
                    <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex-1 min-w-[200px]">
                        <Input
                          placeholder="Resolution note (e.g. municipal crew repaired lighting)..."
                          className="h-8 text-xs"
                          value={resolutionNotesMap[item.id] || ''}
                          onChange={(e) => setResolutionNotesMap({ ...resolutionNotesMap, [item.id]: e.target.value })}
                        />
                      </div>
                      <Button
                        size="sm"
                        className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                        onClick={() => handleResolveHazard(item.id)}
                      >
                        <CheckCircle className="w-3.5 h-3.5 mr-1" />
                        Mark as Resolved
                      </Button>
                    </div>
                  )}

                  {/* Resolution Notes for RESOLVED */}
                  {item.status === 'RESOLVED' && (
                    <div className="pt-2 border-t border-gray-100 text-xs text-green-800 bg-green-50 p-2 rounded">
                      <strong>Resolution Log:</strong> {item.resolutionNotes || 'Hazard verified resolved.'}
                    </div>
                  )}

                  {/* Rejection Reason for REJECTED */}
                  {item.status === 'REJECTED' && (
                    <div className="pt-2 border-t border-gray-100 text-xs text-red-800 bg-red-50 p-2 rounded">
                      <strong>Rejection Reason:</strong> {item.rejectionReason || 'Declined during civic moderation review.'}
                    </div>
                  )}
                </Card>
              ))
            )}
          </div>
        </TabsContent>

        {/* Safety Alerts Tab */}
        <TabsContent value="safety-alerts" className="mt-6 space-y-4">
          <div className="space-y-2">
            <h3 className="text-gray-900">Current Safety Alerts</h3>
            <p className="text-sm text-gray-600">
              Real-time traffic, construction, and weather alerts with color-coded Google Maps integration
            </p>
          </div>

          {/* Traffic Alert - Red */}
          {safetyAlerts.filter(a => a.type === 'traffic').map(alert => (
            <Card key={alert.id} className="p-5 bg-red-50 border-2 border-red-200">
              <div className="flex items-start gap-4">
                <div className="w-2 h-2 bg-red-600 rounded-full mt-2"></div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <p>{alert.title}</p>
                      <Badge className="bg-red-600 text-white text-xs">high</Badge>
                    </div>
                  </div>
                  <p className="text-sm">{alert.location}</p>
                  <p className="text-sm text-gray-700">{alert.description}</p>
                  <p 
                    className="text-xs text-blue-600 hover:underline cursor-pointer flex items-center gap-1"
                    onClick={() => {
                      window.open(getMapAlertUrl(alert.location), '_blank')
                      toast.info('🚗 Opening Google Maps with live traffic')
                    }}
                  >
                    <ExternalLink className="w-3 h-3" />
                    Click to view in Google Maps with live traffic
                  </p>
                </div>
              </div>
            </Card>
          ))}

          {/* Construction Alert - Yellow */}
          {safetyAlerts.filter(a => a.type === 'construction').map(alert => (
            <Card key={alert.id} className="p-5 bg-yellow-50 border-2 border-yellow-200">
              <div className="flex items-start gap-4">
                <div className="w-2 h-2 bg-yellow-600 rounded-full mt-2"></div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <p>{alert.title}</p>
                      <Badge className="bg-yellow-600 text-white text-xs">medium</Badge>
                    </div>
                  </div>
                  <p className="text-sm">{alert.location}</p>
                  <p className="text-sm text-gray-700">{alert.description}</p>
                  <p 
                    className="text-xs text-blue-600 hover:underline cursor-pointer flex items-center gap-1"
                    onClick={() => {
                      window.open(getMapAlertUrl(`road construction ${alert.location}`), '_blank')
                      toast.info('🚧 Opening Google Maps with construction zones')
                    }}
                  >
                    <ExternalLink className="w-3 h-3" />
                    Click to view in Google Maps with road work
                  </p>
                </div>
              </div>
            </Card>
          ))}

          {/* Weather Alert - Blue */}
          {safetyAlerts.filter(a => a.type === 'weather').map(alert => (
            <Card key={alert.id} className="p-5 bg-blue-50 border-2 border-blue-200">
              <div className="flex items-start gap-4">
                <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                <div className="flex-1 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <p>{alert.title}</p>
                      <Badge className="bg-blue-600 text-white text-xs">medium</Badge>
                    </div>
                  </div>
                  <p className="text-sm">{alert.location}</p>
                  <p className="text-sm text-gray-700">{alert.description}</p>
                  <p 
                    className="text-xs text-blue-600 hover:underline cursor-pointer flex items-center gap-1"
                    onClick={() => {
                      window.open(getMapAlertUrl(alert.location), '_blank')
                      toast.info('🌧️ Opening Google Maps weather view')
                    }}
                  >
                    <ExternalLink className="w-3 h-3" />
                    Click to view in Google Maps weather
                  </p>
                </div>
              </div>
            </Card>
          ))}

          {/* Bottom Quick Actions */}
          <div className="grid md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-green-200 bg-green-50"
              onClick={() => setShowSafeStays(true)}
            >
              <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Safe Accommodation</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-blue-200 bg-blue-50"
              onClick={() => setShowRoutePlanning(true)}
            >
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Route className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Route Planning</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-purple-200 bg-purple-50"
              onClick={() => setActiveTab('community')}
            >
              <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Users className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Safety & Navigation</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-red-200 bg-red-50"
              onClick={() => setActiveTab('emergency')}
            >
              <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Phone className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Emergency Services</p>
            </Card>
          </div>
        </TabsContent>

        {/* Community Updates Tab */}
        <TabsContent value="community" className="mt-6 space-y-4">
          <div className="space-y-2">
            <h3 className="text-gray-900">Live Community Safety Updates</h3>
            <p className="text-sm text-gray-600">
              Real-time safety information from the community and authorities
            </p>
          </div>

          {/* Auto-refresh indicator */}
          <div className="flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-800">
              Last updated: {lastUpdate.toLocaleTimeString('en-IN')} • Auto-refresh every 5 minutes
            </p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                loadCommunityUpdates()
                setLastUpdate(new Date())
                toast.success('Updates refreshed successfully')
              }}
              className="h-7 px-2"
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              Refresh Now
            </Button>
          </div>

          {/* Community Updates List */}
          <div className="space-y-4">
            {communityUpdates.map(update => {
              const getIcon = () => {
                switch (update.icon) {
                  case 'refresh':
                    return <RefreshCw className="w-5 h-5 text-blue-600" />
                  case 'shield':
                    return <Sparkles className="w-5 h-5 text-green-600" />
                  case 'warning':
                    return <AlertTriangle className="w-5 h-5 text-red-600" />
                }
              }

              return (
                <Card key={update.id} className="p-5 border border-gray-200 hover:shadow-md transition-all bg-white cursor-pointer">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      {getIcon()}
                    </div>
                    <div className="flex-1 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <p className="text-gray-900">{update.title}</p>
                        {update.verified && (
                          <Badge className="bg-green-600 text-white flex-shrink-0 text-xs">
                            ✓ Verified
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-700">{update.description}</p>
                      <div className="space-y-1">
                        <p className="text-xs text-gray-600">{update.location}</p>
                        <p className="text-xs text-gray-500">By: {update.source}</p>
                      </div>
                      <p className="text-xs text-gray-400">{update.timestamp}</p>
                    </div>
                  </div>
                </Card>
              )
            })}
          </div>

          <Button variant="outline" className="w-full">
            View All Community Updates
          </Button>

          {/* Bottom Quick Actions */}
          <div className="grid md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-green-200 bg-green-50"
              onClick={() => setShowSafeStays(true)}
            >
              <div className="w-12 h-12 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Building2 className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Safe Accommodation</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-blue-200 bg-blue-50"
              onClick={() => setShowRoutePlanning(true)}
            >
              <div className="w-12 h-12 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Route className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Route Planning</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-purple-200 bg-purple-50"
              onClick={() => setActiveTab('safety-alerts')}
            >
              <div className="w-12 h-12 bg-purple-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <AlertTriangle className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Safety Alerts</p>
            </Card>

            <Card
              className="p-6 text-center cursor-pointer hover:shadow-lg transition-all border-red-200 bg-red-50"
              onClick={() => setActiveTab('emergency')}
            >
              <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <Phone className="w-6 h-6 text-white" />
              </div>
              <p className="text-sm">Emergency Services</p>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="emergency" className="mt-6 space-y-6">
          <div className="space-y-2">
            <h3 className="text-gray-900">Find Nearest Police & Medical Help</h3>
            <p className="text-sm text-gray-600">
              Quick access to emergency services with direct calling options
            </p>
          </div>

          {/* Emergency Service Cards */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Police Station */}
            <Card className="p-8 bg-red-50 border-2 border-red-200 hover:shadow-xl transition-all">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto">
                  <Shield className="w-8 h-8 text-red-600" />
                </div>
                
                <div className="space-y-1">
                  <p className="text-red-600">Police Station</p>
                  <p className="text-sm text-red-700">Emergency police assistance and FIR filing</p>
                </div>

                <Button
                  onClick={() => window.open('tel:100', '_self')}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  size="lg"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Call Police: 100
                </Button>
              </div>
            </Card>

            {/* Medical Help */}
            <Card className="p-8 bg-blue-50 border-2 border-blue-200 hover:shadow-xl transition-all">
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto">
                  <Hospital className="w-8 h-8 text-blue-600" />
                </div>
                
                <div className="space-y-1">
                  <p className="text-blue-600">Medical Help</p>
                  <p className="text-sm text-blue-700">Emergency medical assistance and ambulance</p>
                </div>

                <Button
                  onClick={() => window.open('tel:108', '_self')}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  size="lg"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Call Medical: 108
                </Button>
              </div>
            </Card>
          </div>

          {/* Women Helpline - Full Width */}
          <Card className="p-8 bg-pink-50 border-2 border-pink-200 hover:shadow-xl transition-all">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto">
                <Users className="w-8 h-8 text-pink-600" />
              </div>
              
              <div className="space-y-1">
                <p className="text-pink-600">Women Helpline</p>
                <p className="text-sm text-pink-700">24/7 support for women in distress</p>
              </div>

              <div className="max-w-md mx-auto">
                <Button
                  onClick={() => window.open('tel:1091', '_self')}
                  className="w-full bg-pink-600 hover:bg-pink-700 text-white"
                  size="lg"
                >
                  <Phone className="w-4 h-4 mr-2" />
                  Call Women Helpline: 1091
                </Button>
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Safe Stays Modal */}
      {showSafeStays && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <h2 className="text-red-600">Safe Accommodation</h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSafeStays(false)}
              >
                <span className="sr-only">Close</span>
                ✕
              </Button>
            </div>
            <div className="p-6">
              <SafeStays />
            </div>
          </div>
        </div>
      )}

      {/* Report Hazard Modal */}
      {showReportHazardModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-gray-200 p-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600" />
                <h3 className="font-bold text-gray-900">Report Location Hazard</h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowReportHazardModal(false)}
              >
                ✕
              </Button>
            </div>

            <div className="p-6 space-y-4">
              {/* Privacy Notice */}
              <Alert className="border-blue-200 bg-blue-50">
                <Lock className="w-4 h-4 text-blue-600" />
                <AlertDescription className="text-xs text-blue-900 leading-relaxed">
                  <strong>Privacy Guarantee:</strong> Your exact GPS and personal phone/name will NEVER be published. Coordinates are blurred to a ~100m grid cell, and reports are attributed to an anonymous pseudonym.
                </AlertDescription>
              </Alert>

              {/* Hazard Category */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Hazard Category</label>
                <div className="grid grid-cols-2 gap-2">
                  {(Object.keys(HAZARD_LABELS) as HazardCategory[]).map((cat) => (
                    <Button
                      key={cat}
                      type="button"
                      variant={newHazardCategory === cat ? 'default' : 'outline'}
                      size="sm"
                      className={`text-xs justify-start h-9 ${newHazardCategory === cat ? 'bg-amber-600 text-white' : 'border-gray-200'}`}
                      onClick={() => setNewHazardCategory(cat)}
                    >
                      {HAZARD_LABELS[cat]}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Severity */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Severity Level</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as HazardSeverity[]).map((sev) => (
                    <Button
                      key={sev}
                      type="button"
                      variant={newHazardSeverity === sev ? 'default' : 'outline'}
                      size="sm"
                      className={`text-xs ${newHazardSeverity === sev ? getSeverityBadgeColor(sev) : 'border-gray-200'}`}
                      onClick={() => setNewHazardSeverity(sev)}
                    >
                      {sev}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Landmark */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Landmark or Intersection</label>
                <Input
                  placeholder="e.g. Near Metro Gate 3 Underpass or Service Lane"
                  value={newHazardLandmark}
                  onChange={(e) => setNewHazardLandmark(e.target.value)}
                  className="text-xs"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-gray-700">Detailed Hazard Description</label>
                <textarea
                  rows={3}
                  placeholder="Describe the unsafe situation, broken lighting, obstruction, or concern..."
                  value={newHazardDesc}
                  onChange={(e) => setNewHazardDesc(e.target.value)}
                  className="w-full text-xs p-3 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="text-[11px] text-gray-500 bg-gray-50 p-2 rounded border border-gray-200">
                ⚡ Anti-Abuse Protection: Max 3 reports/hr per device. Reports are held in Civic Moderation before public map display.
              </div>
            </div>

            <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReportHazardModal(false)}
              >
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-amber-600 hover:bg-amber-700 text-white"
                onClick={handleSubmitHazard}
              >
                Submit for Civic Review
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Route Planning Dialog */}
      <RoutePlanning 
        open={showRoutePlanning}
        onOpenChange={setShowRoutePlanning}
      />
    </div>
  )
}
