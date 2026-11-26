/**
 * RAKSHANET ACTION-ORIENTED AI SAFETY ASSISTANT
 * 
 * Strict safety rules:
 * 1. Immediate Danger Priority (Non-negotiable order):
 *    - Step 1: Call Emergency Services (112, 1091, 100)
 *    - Step 2: Activate SOS (Loud/Silent)
 *    - Step 3: Share Live Location
 *    - Step 4: Contact Trusted People
 *    - Step 5: Find Nearest Safe Location
 * 2. Never block or delay SOS activation behind an AI response or text generation.
 * 3. Specialized Action Modules:
 *    - Self-defence education (practical escapes, legal self-defence IPC 96-106 / BNS 34-44)
 *    - Cyber harassment guidance (1930 Cyber helpline, screenshot evidence, blocking)
 *    - Domestic violence support (181 women helpline, Sakhi One Stop Centres, PWDVA 2005)
 *    - Legal resources (Zero FIR Sec 154 CrPC / BNSS, Free Legal Aid DLSA/NALSA 15100)
 *    - Medical first-aid (pepper spray decontamination, trauma pressure dressing, lateral recovery)
 *    - Safe travel recommendations (cab child locks, route verification, conductor proximity)
 * 4. 100% Offline Capability: Offline rule-based intent engine guarantees zero-network survival.
 */

import { RakshaIntentCategory, RakshaActionType } from '../types';
import { localizationService } from './localizationService';

export interface RakshaAIAction {
  id: string;
  label: string;
  actionType: RakshaActionType;
  priority: number; // 1 = highest emergency priority, 5 = lowest
  payload?: any;
  icon?: string;
  isEmergency?: boolean;
}

export interface RakshaAIResponse {
  intent: RakshaIntentCategory;
  urgency: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'INFORMATIONAL';
  primaryMessage: string;
  secondaryAdvice: string[];
  actions: RakshaAIAction[];
  requiresImmediateEmergencyBar: boolean;
  timestamp: string;
  language: string;
  disclaimer: string;
}

class RakshaAIService {
  private dangerKeywords = [
    'help', 'danger', 'attack', 'attacked', 'following me', 'stalking', 'chasing',
    'harass', 'molest', 'kidnap', 'grabbed', 'knife', 'gun', 'threat', 'emergency',
    'save me', 'beat', 'beating', 'hit me', 'rape', 'assault', 'bachao', 'madad',
    'chhed', 'peeta', 'hamla', 'khatra', 'mar raha', 'pichha'
  ];

  private cyberKeywords = [
    'cyber', 'online', 'blackmail', 'morphed', 'photo', 'video', 'leak', 'whatsapp',
    'instagram', 'facebook', 'troll', 'hack', 'otpphishing', 'fake account', 'threaten online',
    'doxx', 'stalking online', '1930'
  ];

  private domesticKeywords = [
    'husband', 'in-laws', 'inlaws', 'sasural', 'domestic', 'patie', 'marpeet', 'beaten at home',
    'dowry', 'dahej', 'torture', 'locked in', 'ghar pe', 'domestic violence', 'pwdva', 'shelter',
    'one stop centre', 'sakhi'
  ];

  private legalKeywords = [
    'legal', 'zero fir', 'rights', 'arrest', 'bail',
    'complaint', 'lawyer', 'legal aid', 'nalsa', 'dlsa', 'court', 'bns', 'ipc', 'police station refused',
    'file fir', 'register fir', 'fir '
  ];

  private medicalKeywords = [
    'first aid', 'bleeding', 'cut', 'wound', 'pepper spray in eyes', 'unconscious',
    'fainted', 'asthma', 'heart attack', 'burn', 'fracture', 'ambulance', '108', 'injury'
  ];

  private travelKeywords = [
    'cab', 'taxi', 'uber', 'ola', 'auto', 'rickshaw', 'bus', 'train', 'metro',
    'driver', 'route deviated', 'child lock', 'night travel', 'walking alone', 'dark street'
  ];

  private selfDefenceKeywords = [
    'self defence', 'self-defense', 'escape', 'grip', 'wrist grab', 'choke', 'pepper spray',
    'how to fight back', 'vulnerable targets', 'groin kick', 'palm strike', 'defend myself'
  ];

  /**
   * Process user input with action-oriented emergency priority
   */
  public async analyzeSafetyQuery(userInput: string, targetLanguage = 'en'): Promise<RakshaAIResponse> {
    const normalizedInput = userInput.trim().toLowerCase();
    const isHindi = targetLanguage === 'hi';

    // 1. EMERGENCY PRIORITY CHECK: Detect immediate danger
    const isImmediateDanger = this.checkDangerKeywords(normalizedInput);

    if (isImmediateDanger) {
      return this.generateImmediateEmergencyResponse(targetLanguage);
    }

    // 2. DOMAIN INTENT CLASSIFICATION
    if (this.matchesAny(normalizedInput, this.selfDefenceKeywords)) {
      return this.generateSelfDefenceResponse(targetLanguage);
    }

    if (this.matchesAny(normalizedInput, this.cyberKeywords)) {
      return this.generateCyberSafetyResponse(targetLanguage);
    }

    if (this.matchesAny(normalizedInput, this.domesticKeywords)) {
      return this.generateDomesticSafetyResponse(targetLanguage);
    }

    if (this.matchesAny(normalizedInput, this.legalKeywords)) {
      return this.generateLegalRightsResponse(targetLanguage);
    }

    if (this.matchesAny(normalizedInput, this.medicalKeywords)) {
      return this.generateMedicalFirstAidResponse(targetLanguage);
    }

    if (this.matchesAny(normalizedInput, this.travelKeywords)) {
      return this.generateSafeTravelResponse(targetLanguage);
    }

    // Default: General Safety Guidance
    return this.generateGeneralGuidanceResponse(normalizedInput, targetLanguage);
  }

  /**
   * Compatibility adapter for legacy chat UI components
   */
  public generateResponse(userInput: string, contactName?: string) {
    const normalizedInput = userInput.trim().toLowerCase();
    const isImmediate = this.checkDangerKeywords(normalizedInput);

    if (isImmediate) {
      return {
        intent: 'EMERGENCY' as RakshaIntentCategory,
        intentLabel: 'CRITICAL EMERGENCY PRIORITY',
        confidence: 1.0,
        headline: '🚨 IMMEDIATE DEFENSIVE INTERVENTION',
        conciseMessage: 'Potential emergency detected. Direct 112 speed-dial and instant SOS broadcast are ready.',
        actionCards: [
          {
            id: 'act_112',
            type: 'CALL_EMERGENCY' as RakshaActionType,
            title: 'Call 112 (National Emergency)',
            subtitle: 'Immediate connection to emergency services',
            priority: 1,
            variant: 'critical' as const,
            badge: 'PRIORITY 1',
          },
          {
            id: 'act_sos',
            type: 'START_SOS' as RakshaActionType,
            title: 'Activate Loud SOS Siren',
            subtitle: 'Sounds siren & alerts verified contacts',
            priority: 2,
            variant: 'critical' as const,
            badge: 'PRIORITY 2',
          },
          {
            id: 'act_share',
            type: 'SHARE_LOCATION' as RakshaActionType,
            title: 'Broadcast Live GPS Location',
            subtitle: 'Share live coordinates with family',
            priority: 3,
            variant: 'primary' as const,
          },
          {
            id: 'act_safe_place',
            type: 'FIND_SAFE_PLACE' as RakshaActionType,
            title: 'Find Nearest Safe Haven',
            subtitle: 'Police stations, hospitals, Sakhi centres',
            priority: 4,
            variant: 'primary' as const,
          },
        ],
      };
    }

    return {
      intent: 'SAFETY_ADVICE' as RakshaIntentCategory,
      intentLabel: 'ACTIONABLE SAFETY GUIDANCE',
      confidence: 0.95,
      headline: '🛡️ RAKSHA DEFENSIVE INTELLIGENCE',
      conciseMessage: 'Safety actions are active. Choose an action below or ask about self-defense, cyber harassment, domestic support, or legal rights.',
      actionCards: [
        {
          id: 'card_safe_haven',
          type: 'FIND_SAFE_PLACE' as RakshaActionType,
          title: 'Find Nearest Safe Haven',
          subtitle: 'Verified police stations, hospitals & Sakhi centres',
          priority: 1,
          variant: 'primary' as const,
        },
        {
          id: 'card_threat_mode',
          type: 'ACTIVATE_THREAT_MODE' as RakshaActionType,
          title: 'Activate Discreet Threat Mode',
          subtitle: 'Stealth interface if followed or under surveillance',
          priority: 2,
          variant: 'warning' as const,
        },
        {
          id: 'card_fake_call',
          type: 'TRIGGER_FAKE_CALL' as RakshaActionType,
          title: 'Trigger Discreet Interruption Call',
          subtitle: 'Creates an urgent phone exit pretext',
          priority: 3,
          variant: 'secondary' as const,
        },
      ],
    };
  }

  /**
   * IMMEDIATE DANGER RESPONSE: Enforces the strict 5-step emergency sequence
   * Step 1: Call Emergency Services (112)
   * Step 2: Activate SOS
   * Step 3: Share Live Location
   * Step 4: Contact Trusted People
   * Step 5: Find Nearest Safe Place
   */
  private generateImmediateEmergencyResponse(lang: string): RakshaAIResponse {
    const t = (k: string, f: string) => localizationService.t(k, f);

    return {
      intent: 'EMERGENCY_SOS',
      urgency: 'CRITICAL',
      primaryMessage: t('danger_detected_warning', 'CRITICAL SAFETY ALERT: Potential immediate danger detected. Do not read long text. Execute emergency actions below right now.'),
      secondaryAdvice: [
        '1. Direct Call: Dial 112 (National Emergency Helpline).',
        '2. Trigger SOS: Tap below to trigger siren or silent broadcast.',
        '3. Location Broadcast: Share coordinates with verified contacts.',
        '4. Reach Public Havens: Move towards nearest police station, hospital, or open business.',
        '5. Make noise if safe: Attract immediate public attention.'
      ],
      actions: [
        {
          id: 'act_call_112',
          label: t('call_112_button', 'Call 112 (National Emergency)'),
          actionType: 'CALL_112',
          priority: 1,
          isEmergency: true,
          icon: 'phone-alert'
        },
        {
          id: 'act_start_sos',
          label: t('sos_active_button', 'Activate SOS Now'),
          actionType: 'START_SOS',
          priority: 2,
          isEmergency: true,
          icon: 'alert-octagon'
        },
        {
          id: 'act_share_location',
          label: t('share_location_button', 'Broadcast Live GPS Location'),
          actionType: 'SHARE_LOCATION',
          priority: 3,
          isEmergency: true,
          icon: 'map-marker-radius'
        },
        {
          id: 'act_contact_trusted',
          label: t('contact_trusted_button', 'Alert Trusted Contacts'),
          actionType: 'CONTACT_TRUSTED',
          priority: 4,
          isEmergency: false,
          icon: 'account-group'
        },
        {
          id: 'act_find_safe_place',
          label: t('find_safe_place_button', 'Find Nearest Safe Location'),
          actionType: 'FIND_SAFE_PLACE',
          priority: 5,
          isEmergency: false,
          icon: 'shield-home'
        }
      ],
      requiresImmediateEmergencyBar: true,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'RakshaNet Emergency Priority Engine operates 100% offline without server delay.'
    };
  }

  /**
   * SELF DEFENCE RESPONSE: Escape techniques, vulnerable areas, legal rights
   */
  private generateSelfDefenceResponse(lang: string): RakshaAIResponse {
    return {
      intent: 'SELF_DEFENCE',
      urgency: 'HIGH',
      primaryMessage: 'SELF-DEFENCE & ESCAPE PROTOCOL: Your primary objective is always safe escape, not winning a fight.',
      secondaryAdvice: [
        'Wrist Grab Escape: Rotate your wrist sharply toward the attacker\'s thumb (the weakest point of the grip) and yank your arm backward.',
        'Vulnerable Target Points: Eyes (finger gouge), Nose (upward palm strike), Throat (base of neck thrust), Groin (knee drive), Shin/Foot (hard heel stomp).',
        'Body Mechanics: Keep your chin tucked, hands up open in defensive negotiation posture, maintain balanced base with knees slightly bent.',
        'Improvised Tools: Keys between knuckles, umbrella tip, heavy handbag swing, high-pitched personal alarm, pepper spray aimed at eye level.',
        'Legal Right to Private Defence: Under Indian Penal Code (Sec 96-106) / Bharatiya Nyaya Sanhita (Sec 34-44), you have the legal right to defend your body and life against reasonable apprehension of grievous hurt or assault.'
      ],
      actions: [
        {
          id: 'act_loud_siren',
          label: 'Sound Loud Deterrent Siren',
          actionType: 'START_SOS',
          priority: 1,
          icon: 'volume-high',
          isEmergency: true
        },
        {
          id: 'act_defensive_mode',
          label: 'Open Defensive Tools & Guides',
          actionType: 'START_DEFENSIVE_MODE',
          priority: 2,
          icon: 'shield-sword'
        },
        {
          id: 'act_call_police',
          label: 'Call Women Helpline (1091)',
          actionType: 'CALL_112',
          priority: 3,
          payload: { phone: '1091' },
          icon: 'phone'
        }
      ],
      requiresImmediateEmergencyBar: false,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'Physical techniques should be used solely when avoidance or escape is impossible.'
    };
  }

  /**
   * CYBER HARASSMENT RESPONSE: Evidence preservation, 1930, IT Act
   */
  private generateCyberSafetyResponse(lang: string): RakshaAIResponse {
    return {
      intent: 'CYBER_HARASSMENT',
      urgency: 'MEDIUM',
      primaryMessage: 'CYBER HARASSMENT & ONLINE ABUSE DEFENCE: Immediate steps to preserve legal evidence and secure your identity.',
      secondaryAdvice: [
        '1. Do Not Delete Messages Yet: Take clear full-screen screenshots displaying sender phone number, handle, URL, and system timestamp.',
        '2. National Cyber Crime Helpline: Dial 1930 immediately or file an online complaint at cybercrime.gov.in.',
        '3. Blackmail / Non-consensual Media: Do not pay extortion money; report to StopNCII.org to generate hash fingerprint that prevents cross-platform sharing.',
        '4. Legal Protection: Online stalking and cyber harassment are non-bailable offences under IT Act 2000 (Sec 66E, 67, 67A) and BNS Sec 78 (IPC 354D).',
        '5. Immediate Account Hardening: Enable Two-Factor Authentication (2FA), log out of unfamiliar active sessions, and restrict profile visibility to trusted friends.'
      ],
      actions: [
        {
          id: 'act_call_1930',
          label: 'Call Cyber Helpline (1930)',
          actionType: 'CALL_112',
          priority: 1,
          payload: { phone: '1930' },
          icon: 'shield-account'
        },
        {
          id: 'act_view_cyber_guide',
          label: 'View Evidence Capture Guide',
          actionType: 'VIEW_CYBER_SAFETY',
          priority: 2,
          icon: 'camera-document'
        },
        {
          id: 'act_legal_aid',
          label: 'Free Legal Advice (NALSA 15100)',
          actionType: 'VIEW_LEGAL_RIGHTS',
          priority: 3,
          icon: 'scale-balance'
        }
      ],
      requiresImmediateEmergencyBar: false,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'Preserving raw screenshot and chat log metadata is vital before blocking perpetrators.'
    };
  }

  /**
   * DOMESTIC VIOLENCE RESPONSE: Confidential exit, 181, Sakhi One Stop Centres
   */
  private generateDomesticSafetyResponse(lang: string): RakshaAIResponse {
    return {
      intent: 'DOMESTIC_VIOLENCE',
      urgency: 'HIGH',
      primaryMessage: 'CONFIDENTIAL DOMESTIC ABUSE & CRISIS ASSISTANCE: You are entitled to safety, shelter, and legal protection under Indian law.',
      secondaryAdvice: [
        '1. Immediate 24/7 Helpline: Call 181 (Women in Distress National Helpline) for counseling, rescue, and shelter coordination.',
        '2. Sakhi One Stop Centres: Verified government centers offering medical aid, police assistance, psycho-social counseling, legal aid, and temporary shelter under one roof.',
        '3. Safe Exit Planning: Keep original IDs (Aadhaar, Voter ID, PAN), bank passbook, cash, medications, and clothes packed in an accessible spot or at a trusted friend\'s place.',
        '4. Protection Orders: Protection of Women from Domestic Violence Act (PWDVA 2005) grants right to residence in shared household, protection from physical contact, and emergency monetary maintenance.',
        '5. Silent SOS: If your device may be inspected, use RakshaNet Silent SOS which sends location alerts without ringing or lighting up.'
      ],
      actions: [
        {
          id: 'act_call_181',
          label: 'Call 181 Women in Distress',
          actionType: 'CALL_112',
          priority: 1,
          payload: { phone: '181' },
          icon: 'phone-in-talk'
        },
        {
          id: 'act_find_sakhi',
          label: 'Locate Nearest One Stop Centre',
          actionType: 'FIND_SAFE_PLACE',
          priority: 2,
          payload: { category: 'ONE_STOP_CENTRE' },
          icon: 'home-heart'
        },
        {
          id: 'act_silent_sos',
          label: 'Enable Silent Distress Mode',
          actionType: 'START_SOS',
          priority: 3,
          payload: { silent: true },
          icon: 'volume-off'
        }
      ],
      requiresImmediateEmergencyBar: false,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'Your privacy is paramount. RakshaNet does not log your address or send unprompted reminders.'
    };
  }

  /**
   * LEGAL RESOURCES RESPONSE: Zero FIR, Free Legal Aid, Police obligations
   */
  private generateLegalRightsResponse(lang: string): RakshaAIResponse {
    return {
      intent: 'LEGAL_RESOURCES',
      urgency: 'MEDIUM',
      primaryMessage: 'KNOW YOUR LEGAL RIGHTS: Legal safeguards established by the Constitution and Criminal Laws in India.',
      secondaryAdvice: [
        '1. Zero FIR: A police station CANNOT refuse your FIR citing lack of territorial jurisdiction (Sec 154 CrPC / BNSS). They must register a "Zero FIR" and transfer it.',
        '2. Free Legal Aid: Under Legal Services Authorities Act, all women in India are entitled to 100% free legal counsel irrespective of income via NALSA (Call 15100).',
        '3. Arrest Protections: No woman can be arrested after sunset (6 PM) and before sunrise (6 AM) except in exceptional circumstances with prior judicial magistrate permission (Sec 46(4) CrPC). Only a female officer may search or arrest a woman.',
        '4. Confidential Statement: Statements by victims of sexual assault must be recorded by a woman police officer or magistrate with privacy (Sec 164(5A) CrPC).',
        '5. Free FIR Copy: You are legally entitled to receive a free physical copy of your registered FIR on the spot.'
      ],
      actions: [
        {
          id: 'act_nalsa_call',
          label: 'Call Free Legal Aid (15100)',
          actionType: 'CALL_112',
          priority: 1,
          payload: { phone: '15100' },
          icon: 'scale-balance'
        },
        {
          id: 'act_view_rights',
          label: 'View Detailed Legal Rights Manual',
          actionType: 'VIEW_LEGAL_RIGHTS',
          priority: 2,
          icon: 'book-open-page-variant'
        },
        {
          id: 'act_find_police',
          label: 'Locate Nearest Police Station',
          actionType: 'FIND_SAFE_PLACE',
          priority: 3,
          payload: { category: 'POLICE_STATION' },
          icon: 'shield-account'
        }
      ],
      requiresImmediateEmergencyBar: false,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'Legal summaries provide practical empowerment and do not constitute formal legal counsel.'
    };
  }

  /**
   * MEDICAL FIRST AID RESPONSE: Pepper spray decontamination, trauma dressing, 108
   */
  private generateMedicalFirstAidResponse(lang: string): RakshaAIResponse {
    return {
      intent: 'MEDICAL_FIRST_AID',
      urgency: 'HIGH',
      primaryMessage: 'EMERGENCY MEDICAL FIRST AID: Immediate critical action steps while medical aid is en route.',
      secondaryAdvice: [
        '1. Pepper Spray / OC Inadvertent Exposure: DO NOT rub your eyes. Flush continuously with clean cold water or saline for 15-20 minutes. Milk can soothe skin burns. Remove contaminated clothing.',
        '2. Severe Bleeding / Trauma: Apply direct firm pressure using clean cloth or sterile gauze. Do not remove saturated dressing; add more layers over it. Elevate wound if possible.',
        '3. Unconscious / Fainting: Check airway and breathing. Place in Lateral Recovery Position (on side with upper knee bent) to prevent choking. Do not force water or liquids into mouth.',
        '4. Asthma / Respiratory Distress: Sit upright, loosen restrictive clothing around collar and chest, facilitate use of prescribed bronchodilator inhaler.',
        '5. Call 108 Ambulance: Report exact landmark, victim state, and whether bleeding is controlled.'
      ],
      actions: [
        {
          id: 'act_call_108',
          label: 'Call Ambulance (108)',
          actionType: 'CALL_112',
          priority: 1,
          payload: { phone: '108' },
          icon: 'ambulance'
        },
        {
          id: 'act_view_first_aid',
          label: 'Open Step-by-Step First Aid Cards',
          actionType: 'VIEW_FIRST_AID',
          priority: 2,
          icon: 'medical-bag'
        },
        {
          id: 'act_find_hospital',
          label: 'Locate 24/7 Emergency Hospital',
          actionType: 'FIND_SAFE_PLACE',
          priority: 3,
          payload: { category: 'HOSPITAL' },
          icon: 'hospital-building'
        }
      ],
      requiresImmediateEmergencyBar: false,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'First-aid procedures are stabilization measures while awaiting certified professional paramedical response.'
    };
  }

  /**
   * SAFE TRAVEL RESPONSE: Cab checks, child lock, night routes, bus safety
   */
  private generateSafeTravelResponse(lang: string): RakshaAIResponse {
    return {
      intent: 'SAFE_TRAVEL',
      urgency: 'MEDIUM',
      primaryMessage: 'SAFE COMMUTE & TRAVEL PROTOCOL: Practical precautions for transit across autos, cabs, buses, and trains.',
      secondaryAdvice: [
        '1. Before Boarding Cab/Auto: Verify registration number matches app booking. Check child-lock status on rear doors by testing handle from inside before driving off.',
        '2. Live Trip Sharing: Enable RakshaNet Journey Mode or share WhatsApp live location with a trusted contact.',
        '3. Public Buses / Trains: Board the designated Women\'s coach in Metro or sit near the driver/conductor in public buses. Avoid completely vacant compartments at night.',
        '4. Walking at Night: Walk against the flow of vehicle traffic so cars cannot approach unseen from behind. Keep phone in pocket with quick-tap SOS accessible.',
        '5. Suspicious Deviation: Speak loudly on phone: "I am sharing live GPS tracking, approaching in 5 minutes". If driver refuses to correct course, dial 112 immediately.'
      ],
      actions: [
        {
          id: 'act_start_journey',
          label: 'Activate Journey Monitor',
          actionType: 'SHARE_LOCATION',
          priority: 1,
          icon: 'navigation'
        },
        {
          id: 'act_share_location',
          label: 'Share Live Location With Family',
          actionType: 'SHARE_LOCATION',
          priority: 2,
          icon: 'share-variant'
        },
        {
          id: 'act_find_police',
          label: 'Find Safe Haven En Route',
          actionType: 'FIND_SAFE_PLACE',
          priority: 3,
          icon: 'shield-map'
        }
      ],
      requiresImmediateEmergencyBar: false,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'Active vigilance combined with verified safety features drastically reduces transit vulnerability.'
    };
  }

  /**
   * GENERAL SAFETY GUIDANCE FALLBACK
   */
  private generateGeneralGuidanceResponse(query: string, lang: string): RakshaAIResponse {
    return {
      intent: 'GENERAL_SAFETY',
      urgency: 'INFORMATIONAL',
      primaryMessage: 'RakshaNet Safety Intelligence is ready. You can ask about self-defense techniques, cyber harassment remedies, domestic support, legal rights, or transit precautions.',
      secondaryAdvice: [
        'Immediate Danger: Tap the permanent red SOS button at any moment to alert 112 and family.',
        'Emergency Helplines: 112 (National Emergency), 1091 (Women Helpline), 181 (Women in Distress), 1930 (Cyber Crime), 108 (Ambulance).',
        'Safe Locations: Browse nearby verified police stations, hospitals, pharmacies, and Sakhi centres.'
      ],
      actions: [
        {
          id: 'act_view_rights',
          label: 'Legal Rights & Zero FIR',
          actionType: 'VIEW_LEGAL_RIGHTS',
          priority: 1,
          icon: 'scale-balance'
        },
        {
          id: 'act_first_aid',
          label: 'First Aid Emergency Cards',
          actionType: 'VIEW_FIRST_AID',
          priority: 2,
          icon: 'medical-bag'
        },
        {
          id: 'act_safe_places',
          label: 'Find Safe Places',
          actionType: 'FIND_SAFE_PLACE',
          priority: 3,
          icon: 'map-search'
        }
      ],
      requiresImmediateEmergencyBar: false,
      timestamp: new Date().toISOString(),
      language: lang,
      disclaimer: 'Information verified against official Indian statutory sources.'
    };
  }

  private checkDangerKeywords(text: string): boolean {
    return this.matchesAny(text, this.dangerKeywords);
  }

  private matchesAny(text: string, keywords: string[]): boolean {
    return keywords.some(k => text.includes(k));
  }
}

export const rakshaAIService = new RakshaAIService();
export const rakshaAiService = rakshaAIService;
