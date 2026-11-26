import AsyncStorage from '@react-native-async-storage/async-storage';
import type {
  DomesticSupportService,
  DiscreetSafetyPlan,
  StealthDisguiseMode,
} from '../types';
import { AppConfig } from '../config';
import { notificationService } from './notificationService';

export const VERIFIED_DOMESTIC_SERVICES: DomesticSupportService[] = [
  {
    id: 'dom_181',
    name: 'Women in Distress Helpline',
    helpline: '181',
    category: 'GOVERNMENT_HELPLINE',
    stateOrCity: 'All India (National)',
    description: '24x7 emergency response, crisis intervention, medical and police assistance for domestic violence.',
    verified: true,
  },
  {
    id: 'dom_1091',
    name: 'National Women Helpline',
    helpline: '1091',
    category: 'GOVERNMENT_HELPLINE',
    stateOrCity: 'All India',
    description: 'Immediate police rescue and crisis support for women in distress.',
    verified: true,
  },
  {
    id: 'dom_ncw',
    name: 'National Commission for Women (NCW 24/7)',
    helpline: '7827170170',
    category: 'GOVERNMENT_HELPLINE',
    stateOrCity: 'All India',
    description: 'Direct 24/7 helpline for domestic abuse, cyber harassment, and emergency legal intervention.',
    verified: true,
  },
  {
    id: 'dom_sakhi',
    name: 'One Stop Centre (Sakhi Scheme)',
    helpline: '011-23386408',
    category: 'ONE_STOP_CENTRE',
    stateOrCity: 'All States / District HQs',
    description: 'Integrated support under one roof: medical aid, legal counseling, psychological support, and temporary shelter.',
    verified: true,
  },
  {
    id: 'dom_nalsa',
    name: 'NALSA Free Legal Aid for Women',
    helpline: '15100',
    category: 'LEGAL_AID',
    stateOrCity: 'National',
    description: 'Free legal aid and protection orders under the Protection of Women from Domestic Violence Act 2005.',
    verified: true,
  },
];

const DEFAULT_SAFETY_PLAN: DiscreetSafetyPlan = {
  id: 'plan_default',
  emergencyPackList: [
    'Aadhaar / Voter ID / Passport',
    'Bank passbook, ATM card, emergency cash',
    'Keys (house, vehicle, safe locker)',
    'Prescription medications and medical records',
    'Children birth certificates and school records',
    'Phone charger and emergency power bank',
  ],
  trustedNeighborContact: '+91 98765 00000',
  safePlaceAddress: 'Trusted Relative / Verified Shelter Home',
  codeWordAlertMessage: 'Red Apple (Safe code meaning: Send help immediately to my address)',
  quickExitPin: '1234',
  lastUpdated: new Date().toISOString(),
};

/**
 * DomesticSafetyService
 *
 * Dedicated privacy-preserving safety for domestic environments:
 * - Stealth disguise mode (disguises app as Calculator, Notes, Weather)
 * - Quick access to verified helplines (181, 1091, NCW 7827170170, Sakhi OSC)
 * - Legal rights under Protection of Women from Domestic Violence Act (PWDVA 2005)
 * - Discreet safety planning
 * - Instant panic exit from sensitive screens
 */
export class DomesticSafetyService {
  private static instance: DomesticSafetyService;
  private currentDisguise: StealthDisguiseMode = 'NONE';
  private safetyPlan: DiscreetSafetyPlan = DEFAULT_SAFETY_PLAN;

  private constructor() {
    this.bootstrap();
  }

  public static getInstance(): DomesticSafetyService {
    if (!DomesticSafetyService.instance) {
      DomesticSafetyService.instance = new DomesticSafetyService();
    }
    return DomesticSafetyService.instance;
  }

  private async bootstrap(): Promise<void> {
    try {
      const storedDisguise = await AsyncStorage.getItem(AppConfig.storageKeys.stealthDisguise);
      if (storedDisguise) this.currentDisguise = storedDisguise as StealthDisguiseMode;

      const storedPlan = await AsyncStorage.getItem(AppConfig.storageKeys.domesticSafetyPlan);
      if (storedPlan) this.safetyPlan = JSON.parse(storedPlan);
    } catch (err) {
      console.warn('[DomesticSafetyService] Bootstrap error:', err);
    }
  }

  public getDisguiseMode(): StealthDisguiseMode {
    return this.currentDisguise;
  }

  public async setDisguiseMode(mode: StealthDisguiseMode): Promise<void> {
    this.currentDisguise = mode;
    await AsyncStorage.setItem(AppConfig.storageKeys.stealthDisguise, mode);
  }

  public getVerifiedServices(): DomesticSupportService[] {
    return VERIFIED_DOMESTIC_SERVICES;
  }

  public async getSafetyPlan(): Promise<DiscreetSafetyPlan> {
    return { ...this.safetyPlan };
  }

  public async updateSafetyPlan(updates: Partial<DiscreetSafetyPlan>): Promise<DiscreetSafetyPlan> {
    this.safetyPlan = {
      ...this.safetyPlan,
      ...updates,
      lastUpdated: new Date().toISOString(),
    };
    await AsyncStorage.setItem(
      AppConfig.storageKeys.domesticSafetyPlan,
      JSON.stringify(this.safetyPlan)
    );
    return this.safetyPlan;
  }

  /**
   * Instant Panic Exit:
   * Called when a user needs to immediately disguise or clear the screen.
   * Can instantly route to a neutral calculator/notes screen.
   */
  public executeInstantPanicExit(): void {
    // Can be hooked by UI components to reset navigation state immediately
    console.log('[DomesticSafetyService] Instant panic exit triggered. Resetting view.');
  }

  /**
   * PWDVA 2005 Legal Rights Summary for Women
   */
  public getLegalRightsSummary(): { title: string; detail: string }[] {
    return [
      {
        title: 'Right to Reside (Section 17)',
        detail: 'Every woman has the right to reside in the shared household, regardless of whether she has any legal right, title, or equity in the property. An abuser cannot evict you.',
      },
      {
        title: 'Protection Orders (Section 18)',
        detail: 'Courts can issue immediate orders prohibiting the abuser from entering your workplace, contacting you, or alienating shared financial assets.',
      },
      {
        title: 'Monetary Relief & Maintenance (Section 20)',
        detail: 'Right to claim medical expenses, loss of earnings, destruction of property, and regular monthly maintenance for you and your children.',
      },
      {
        title: 'Temporary Custody of Children (Section 21)',
        detail: 'Judicial magistrates can grant temporary custody of children to the mother and restrain the respondent from visiting without court permission.',
      },
    ];
  }
}

export const domesticSafetyService = DomesticSafetyService.getInstance();
