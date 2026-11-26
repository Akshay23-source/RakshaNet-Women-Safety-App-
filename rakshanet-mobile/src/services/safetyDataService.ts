import type { SafetyLocation, SafetyAlert, PoliceComplaint, Location } from '../types';

export const SAFE_LOCATIONS_DATA: SafetyLocation[] = [
  {
    id: 'loc_1',
    name: 'All-Women Police Station, Cubbon Park',
    type: 'police',
    address: 'Kasturba Road, Sampangi Rama Nagar, Bengaluru',
    location: { lat: 12.9738, lng: 77.5956 },
    distanceKm: 0.6,
    phone: '080-22942583',
    isOpen24Hours: true,
  },
  {
    id: 'loc_2',
    name: 'Bowring and Lady Curzon Emergency Hospital',
    type: 'hospital',
    address: 'Lady Curzon Road, Shivajinagar, Bengaluru',
    location: { lat: 12.9832, lng: 77.6033 },
    distanceKm: 1.4,
    phone: '080-25591325',
    isOpen24Hours: true,
  },
  {
    id: 'loc_3',
    name: 'Apollo 24/7 Safe Haven & Pharmacy',
    type: 'pharmacy',
    address: 'Brigade Road Junction, Bengaluru',
    location: { lat: 12.9719, lng: 77.6074 },
    distanceKm: 1.1,
    phone: '1860-500-0101',
    isOpen24Hours: true,
  },
  {
    id: 'loc_4',
    name: 'MG Road Metro Station (Security Booth & CCTV Hub)',
    type: 'metro',
    address: 'Mahatma Gandhi Road, Bengaluru',
    location: { lat: 12.9754, lng: 77.6066 },
    distanceKm: 0.8,
    phone: '080-25191091',
    isOpen24Hours: false,
  },
  {
    id: 'loc_5',
    name: 'Shanti Niwas 24/7 Verified Safe Stay',
    type: 'safe_stay',
    address: 'Residency Road, Ashok Nagar, Bengaluru',
    location: { lat: 12.9689, lng: 77.6012 },
    distanceKm: 1.7,
    phone: '080-22245500',
    isOpen24Hours: true,
  },
];

export const SAFETY_ALERTS_DATA: SafetyAlert[] = [
  {
    id: 'alert_1',
    title: 'Poor Street Lighting Reported',
    description: 'Multiple users flagged broken streetlights on 12th Main Road after 8:00 PM. Police patrol notified.',
    severity: 'medium',
    area: 'Indiranagar 12th Main',
    timestamp: '25 mins ago',
    verified: true,
  },
  {
    id: 'alert_2',
    title: 'Increased Police Patrols Active',
    description: 'Pink Hoysala special patrol teams active along metro corridors and major bus terminals.',
    severity: 'low',
    area: 'Central Business District',
    timestamp: '1 hour ago',
    verified: true,
  },
  {
    id: 'alert_3',
    title: 'High Congestion / Low Visibility',
    description: 'Heavy evening downpour causing slow transit and waterlogging. Safe route advisory active.',
    severity: 'medium',
    area: 'Outer Ring Road Corridor',
    timestamp: '2 hours ago',
    verified: true,
  },
];

export const LEGAL_RIGHTS_DATA = [
  {
    id: 'right_1',
    title: 'Right to Zero FIR',
    category: 'Criminal Law & Police Procedure',
    description:
      'A woman can register a FIR at any police station regardless of where the incident occurred. The police cannot refuse registration on grounds of jurisdiction.',
    statute: 'Section 154 CrPC / Bharatiya Nagarik Suraksha Sanhita',
  },
  {
    id: 'right_2',
    title: 'Virtual Complaint / Email FIR',
    category: 'Reporting Rights',
    description:
      'If unable to visit a police station in person, a woman can send a written complaint via registered post or email directly to the Commissioner of Police.',
    statute: 'Delhi Police Guidelines & National Directives',
  },
  {
    id: 'right_3',
    title: 'Protection from Arrest at Night',
    category: 'Arrest & Custody',
    description:
      'A woman cannot be arrested after sunset and before sunrise, except under exceptional circumstances with the prior permission of a Judicial Magistrate.',
    statute: 'Section 46(4) of the Code of Criminal Procedure',
  },
  {
    id: 'right_4',
    title: 'Right to Free Legal Aid',
    category: 'Legal Representation',
    description:
      'Every female survivor of harassment or violence is entitled to free legal assistance and representation through the State Legal Services Authority (NALSA).',
    statute: 'Legal Services Authorities Act, 1987',
  },
];

export const FIRST_AID_DATA = [
  {
    id: 'fa_1',
    title: 'Severe Bleeding Control',
    steps: [
      'Apply direct, firm pressure on the wound using a clean cloth or sterile dressing.',
      'Maintain continuous pressure for at least 5 minutes without lifting.',
      'Elevate the wounded limb above heart level if no fracture is suspected.',
      'Call emergency ambulance (108) immediately.',
    ],
  },
  {
    id: 'fa_2',
    title: 'Panic Attack & Hyperventilation Relief',
    steps: [
      'Guide the individual to sit down in a safe, quiet space.',
      'Practice the 4-7-8 breathing technique: Inhale for 4 seconds, hold for 7, exhale slowly for 8.',
      'Grounding 5-4-3-2-1 technique: Name 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, 1 you can taste.',
    ],
  },
  {
    id: 'fa_3',
    title: 'Chemical / Irritant Exposure to Eyes (Pepper Spray)',
    steps: [
      'Immediately flush eyes with generous amounts of cool, clean water for at least 15 minutes.',
      'Do not rub the eyes or use soaps/oils.',
      'Blink frequently during rinsing to clear tear ducts.',
      'Seek prompt medical evaluation.',
    ],
  },
];

export class SafetyDataService {
  private static instance: SafetyDataService;
  private complaints: PoliceComplaint[] = [];

  private constructor() {}

  public static getInstance(): SafetyDataService {
    if (!SafetyDataService.instance) {
      SafetyDataService.instance = new SafetyDataService();
    }
    return SafetyDataService.instance;
  }

  public getSafeLocations(typeFilter?: string): SafetyLocation[] {
    if (!typeFilter || typeFilter === 'all') return SAFE_LOCATIONS_DATA;
    return SAFE_LOCATIONS_DATA.filter((l) => l.type === typeFilter);
  }

  public getRecentAlerts(): SafetyAlert[] {
    return SAFETY_ALERTS_DATA;
  }

  public getLegalRights() {
    return LEGAL_RIGHTS_DATA;
  }

  public getFirstAidGuides() {
    return FIRST_AID_DATA;
  }

  public async submitPoliceComplaint(complaint: Omit<PoliceComplaint, 'id' | 'status'>): Promise<PoliceComplaint> {
    const item: PoliceComplaint = {
      ...complaint,
      id: `complaint_${Date.now()}`,
      status: 'SUBMITTED',
    };
    this.complaints.unshift(item);
    return item;
  }

  public getComplaints(): PoliceComplaint[] {
    return [...this.complaints];
  }
}

export const safetyDataService = SafetyDataService.getInstance();

