/**
 * offlineSafetyDatabase.ts
 *
 * RAKSHANET 100% OFFLINE SAFETY GUIDES & FIRST-AID REPOSITORY
 *
 * Guaranteed to be available with zero cellular or Wi-Fi connectivity.
 * Sourced from official statutory and clinical guidance:
 * - IPC 96-106 / BNS 34-44 (Private Defence)
 * - NALSA / DLSA 15100 (Free Legal Aid)
 * - PWDVA 2005 (Protection of Women from Domestic Violence)
 * - 1930 Cyber Helpline & IT Act 2000
 * - AIIMS & Red Cross Trauma First Aid Protocols
 */

import { OfflineSafetyGuide, OfflineFirstAidInstruction } from '../types';

export const OFFLINE_SAFETY_GUIDES: OfflineSafetyGuide[] = [
  {
    id: 'guide_wrist_release',
    category: 'SELF_DEFENCE',
    title: 'Wrist Grab Break & Mechanical Escape',
    summary: 'Biomechanical technique to escape single or double wrist grips without superior physical strength.',
    steps: [
      '1. Do not pull directly backward against the attacker’s full fingers.',
      '2. Identify the attacker’s thumb — the single weakest point of any grip.',
      '3. Rotate your wrist sharply towards their thumb opening.',
      '4. Drive your forearm backward with your whole core while stepping back.',
      '5. Immediately create distance, sprint toward lit public spaces, and dial 112.'
    ],
    helpline: '112 / 1091',
    statutorySource: 'Indian Penal Code Sec 96-106 / Bharatiya Nyaya Sanhita Sec 34-44',
    lastVerifiedDate: '2026-11-20',
  },
  {
    id: 'guide_vulnerable_targets',
    category: 'SELF_DEFENCE',
    title: 'High-Impact Defensive Vulnerable Target Points',
    summary: 'Precision counter-measures to incapacitate an assailant solely to enable immediate safe escape.',
    steps: [
      '1. Eyes: Open-finger thrust or gouge directly breaks forward aggression.',
      '2. Nose: Upward palm-heel strike causes involuntary tearing and disorientation.',
      '3. Throat / Windpipe: V-step finger jab at the suprasternal notch disrupts breathing.',
      '4. Groin: Direct upward knee drive when held at close body-to-body distance.',
      '5. Foot / Shin: Downward scrape with shoe edge followed by heavy heel stomp on instep.'
    ],
    helpline: '112',
    statutorySource: 'Self-Defence Immunity under Indian Criminal Jurisprudence',
    lastVerifiedDate: '2026-11-20',
  },
  {
    id: 'guide_zero_fir',
    category: 'LEGAL_RIGHTS',
    title: 'Zero FIR & Police Obligations Under Indian Law',
    summary: 'Statutory mandate preventing police stations from denying complaints based on territorial boundaries.',
    steps: [
      '1. A police station CANNOT refuse your FIR citing jurisdiction (Sec 154 CrPC / BNSS).',
      '2. Demand registration of a "Zero FIR" — it will be recorded and later transferred.',
      '3. You are legally entitled to receive a free certified copy of the FIR on the spot.',
      '4. Women cannot be arrested between 6 PM (sunset) and 6 AM (sunrise) without prior magistrate permission.',
      '5. If a police officer refuses to register your FIR, dial 112 or complain to the SP/DCP immediately.'
    ],
    helpline: '112 / 15100 (NALSA Legal Aid)',
    statutorySource: 'Sec 154 CrPC, Sec 46(4) CrPC, Ministry of Home Affairs Advisory',
    lastVerifiedDate: '2026-11-20',
  },
  {
    id: 'guide_cyber_blackmail',
    category: 'CYBER_CRIME',
    title: 'Online Blackmail, Extortion & Morphed Media Defence',
    summary: 'Immediate critical protocol to preserve legal evidence before perpetrators delete accounts.',
    steps: [
      '1. Do not send extortion money; payment never stops future extortion attempts.',
      '2. Capture full-screen uncropped screenshots showing sender phone numbers, handles, URLs, and system clock.',
      '3. Dial 1930 immediately or submit report at cybercrime.gov.in.',
      '4. For intimate media threats, register at StopNCII.org to generate a cryptographic hash that blocks uploads across platforms.',
      '5. Blackmail and online stalking are non-bailable offences under IT Act Sec 66E, 67, 67A and BNS Sec 78.'
    ],
    helpline: '1930 (National Cyber Crime Helpline)',
    statutorySource: 'Information Technology Act 2000 & BNS 2023',
    lastVerifiedDate: '2026-11-20',
  },
  {
    id: 'guide_domestic_crisis',
    category: 'DOMESTIC_ABUSE',
    title: 'Domestic Abuse Safe Exit & One Stop Centre (Sakhi) Support',
    summary: 'Confidential emergency pathway for women facing domestic physical or psychological violence.',
    steps: [
      '1. Call 181 (Women in Distress National Helpline) for 24/7 rescue, shelter, and legal counseling.',
      '2. Sakhi One Stop Centres provide medical aid, police intervention, psycho-social counseling, and shelter under one roof.',
      '3. Pack an Emergency Go-Bag: Original Aadhaar/Voter ID, bank passbooks, keys, medications, and cash.',
      '4. Under PWDVA 2005, you have an absolute legal right to reside in the shared household.',
      '5. In an active crisis, activate RakshaNet Silent SOS to alert trusted family without alerting perpetrators.'
    ],
    helpline: '181 (Women Helpline) / 112',
    statutorySource: 'Protection of Women from Domestic Violence Act (PWDVA 2005)',
    lastVerifiedDate: '2026-11-20',
  },
  {
    id: 'guide_transit_security',
    category: 'TRAVEL_SECURITY',
    title: 'Cab, Auto & Night Transit Safety Precautions',
    summary: 'Practical verification steps when commuting alone in public or private transit.',
    steps: [
      '1. Check rear door child-lock: Open door from outside, sit inside, and test the internal handle before moving.',
      '2. Verify license plate against booking app before boarding.',
      '3. Share trip tracking or live location with family via WhatsApp or RakshaNet Journey Mode.',
      '4. If driver deviates unexpectedly and refuses to stop, dial 112 immediately and speak loudly on call.',
      '5. In public buses or trains, remain near the driver, conductor, or in the dedicated Women’s coach.'
    ],
    helpline: '112 (Emergency) / 1091 (Women Safety)',
    statutorySource: 'Motor Vehicles Safety Guidelines & ERSS Protocol',
    lastVerifiedDate: '2026-11-20',
  },
];

export const OFFLINE_FIRST_AID_INSTRUCTIONS: OfflineFirstAidInstruction[] = [
  {
    id: 'aid_pepper_spray',
    condition: 'Pepper Spray / Tear Gas / OC Exposure',
    criticalStep1: 'DO NOT RUB YOUR EYES (rubbing drives capsaicin crystals deeper into corneal tissue).',
    immediateActions: [
      '1. Remove contaminated contact lenses immediately with clean hands.',
      '2. Continuously flush eyes with copious clean cold water or sterile saline for 15 to 20 minutes.',
      '3. Blink rapidly during water rinse to wash out lingering chemical residue.',
      '4. Wash skin with soap and cold water or apply cold whole milk to soothe chemical capsaicin burn.',
      '5. Remove contaminated upper garments by pulling away from head, not over face.'
    ],
    contraindications: [
      'DO NOT rub or press eyes with towels or hands.',
      'DO NOT apply oil-based lotions, petroleum jelly, or salves (traps the pepper oil).'
    ],
    callEmergencyNumber: '108 (Ambulance) / 112',
  },
  {
    id: 'aid_heavy_bleeding',
    condition: 'Trauma & Severe Bleeding Wounds',
    criticalStep1: 'APPLY DIRECT CONTINUOUS FIRM PRESSURE ON THE WOUND.',
    immediateActions: [
      '1. Place a clean cloth, sterile gauze, or clothing pad directly over the bleeding site.',
      '2. Press down firmly with both hands without letting go.',
      '3. If blood soaks through, DO NOT remove the pad; place another thick pad directly over it.',
      '4. Elevate the injured limb above heart level if no bone fracture is suspected.',
      '5. Keep patient warm and lying down while awaiting emergency medical personnel.'
    ],
    contraindications: [
      'DO NOT remove saturated dressings (disturbs early blood clot formation).',
      'DO NOT apply improvised tourniquets unless arterial hemorrhage is uncontrollable and trained.'
    ],
    callEmergencyNumber: '108 (Ambulance)',
  },
  {
    id: 'aid_unconscious_breathing',
    condition: 'Unconscious Patient (Breathing Normally) / Fainting',
    criticalStep1: 'PLACE IN THE LATERAL RECOVERY POSITION TO PREVENT AIRWAY BLOCKAGE.',
    immediateActions: [
      '1. Kneel beside patient, extend arm nearest you at right angles to body.',
      '2. Bring far arm across chest, placing back of their hand against nearest cheek.',
      '3. Bend far knee, roll patient gently towards you onto their side.',
      '4. Tilt head back gently and lift chin to keep airway open and clear.',
      '5. Monitor breathing rhythm continuously until paramedics arrive.'
    ],
    contraindications: [
      'DO NOT give liquids, water, or food to an unconscious person (causes choking/aspiration).',
      'DO NOT leave patient on their back if vomiting or nauseous.'
    ],
    callEmergencyNumber: '108 (Ambulance)',
  },
  {
    id: 'aid_panic_hyperventilation',
    condition: 'Acute Panic Attack & Hyperventilation',
    criticalStep1: 'RESTORE CONTROLLED RHYTHMIC BREATHING IN A GROUNDED POSTURE.',
    immediateActions: [
      '1. Move person to a safe, quiet space away from noise or crowding.',
      '2. Guide the "Box Breathing" method: Inhale 4s -> Hold 4s -> Exhale 4s -> Hold 4s.',
      '3. Use the 5-4-3-2-1 Sensory Grounding: Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.',
      '4. Provide gentle reassurance: "You are physically safe right now; this panic wave will pass in minutes."',
      '5. Loosen constrictive clothing around the collar and chest.'
    ],
    contraindications: [
      'DO NOT shout, shake, or tell the person to "just calm down".',
      'DO NOT breathe into a paper bag if heart or asthma conditions exist.'
    ],
    callEmergencyNumber: '112 / 181 (Psychological Support)',
  },
];
