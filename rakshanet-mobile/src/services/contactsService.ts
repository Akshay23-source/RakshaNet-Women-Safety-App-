import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import { Platform } from 'react-native';
import type { EmergencyContact, Location } from '../types';
import { AppConfig } from '../config';
import { environmentService } from '../config/environment';

export class ContactsService {
  private static instance: ContactsService;
  private contactsCache: EmergencyContact[] | null = null;

  private constructor() {}

  public static getInstance(): ContactsService {
    if (!ContactsService.instance) {
      ContactsService.instance = new ContactsService();
    }
    return ContactsService.instance;
  }

  /**
   * Retrieve all saved emergency contacts.
   *
   * PRODUCTION GUARANTEE:
   * In production mode, never silently seeds fake contacts.
   * Only returns genuinely saved user contacts.
   */
  public async getContacts(): Promise<EmergencyContact[]> {
    if (this.contactsCache) {
      return this.contactsCache;
    }

    try {
      const stored = await AsyncStorage.getItem(AppConfig.storageKeys.contacts);
      if (stored) {
        this.contactsCache = JSON.parse(stored);
        return this.contactsCache!;
      }
    } catch (error) {
      console.warn('[ContactsService] Failed to load contacts from storage:', error);
    }

    // In production, return empty array so user is prompted to add real contacts
    if (environmentService.isProduction()) {
      this.contactsCache = [];
      return [];
    }

    // Demo/Development only seed
    this.contactsCache = [];
    return this.contactsCache;
  }

  /**
   * Add a new emergency contact
   */
  public async addContact(contact: Omit<EmergencyContact, 'id'>): Promise<EmergencyContact> {
    const contacts = await this.getContacts();
    const newContact: EmergencyContact = {
      ...contact,
      id: `contact_${Date.now()}`,
    };

    contacts.push(newContact);
    contacts.sort((a, b) => a.priority - b.priority);
    this.contactsCache = contacts;
    await this.persist();
    return newContact;
  }

  /**
   * Update an existing emergency contact
   */
  public async updateContact(id: string, updates: Partial<EmergencyContact>): Promise<EmergencyContact | null> {
    const contacts = await this.getContacts();
    const index = contacts.findIndex((c) => c.id === id);
    if (index === -1) return null;

    contacts[index] = { ...contacts[index], ...updates };
    contacts.sort((a, b) => a.priority - b.priority);
    this.contactsCache = contacts;
    await this.persist();
    return contacts[index];
  }

  /**
   * Delete an emergency contact
   */
  public async deleteContact(id: string): Promise<boolean> {
    const contacts = await this.getContacts();
    const filtered = contacts.filter((c) => c.id !== id);
    this.contactsCache = filtered;
    await this.persist();
    return true;
  }

  /**
   * Generate emergency message content.
   * Strictly avoids fabricating fake coordinates when GPS is unavailable.
   * Supports medical details and silent distress mode indications.
   */
  public generateEmergencyMessage(
    userName: string,
    location?: Location | null,
    emergencyType: string = 'EMERGENCY',
    options?: {
      category?: string;
      alertMode?: 'LOUD' | 'SILENT';
      medicalDetails?: {
        bloodGroup?: string;
        allergies?: string;
        medications?: string;
        emergencyNotes?: string;
      };
      incidentId?: string;
    }
  ): string {
    const hasValidCoords = location && !location.isUnavailable && (location.lat !== 0 || location.lng !== 0);
    const lat = location?.latitude || location?.lat;
    const lng = location?.longitude || location?.lng;
    const mapLink = hasValidCoords && lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : 'GPS coordinates unavailable';
    const accuracyInfo = location?.accuracy ? ` (Accuracy: ±${Math.round(location.accuracy)}m)` : '';
    const address = location?.isUnavailable
      ? 'Location: GPS signal unavailable or permission denied'
      : (location?.address || 'Current coordinates');

    const isSilent = options?.alertMode === 'SILENT';
    const silentBanner = isSilent ? '⚠️ [SILENT DISTRESS ALERT: DO NOT CALL BACK, SEND HELP DISCREETLY]\n' : '';
    const incidentBanner = options?.incidentId ? `INCIDENT ID: ${options.incidentId}\n` : '';

    let medicalInfo = '';
    if (options?.category === 'MEDICAL_EMERGENCY' || options?.medicalDetails?.bloodGroup || options?.medicalDetails?.allergies) {
      medicalInfo = '\n--- MEDICAL PROFILE ---\n';
      if (options?.medicalDetails?.bloodGroup) medicalInfo += `Blood Group: ${options.medicalDetails.bloodGroup}\n`;
      if (options?.medicalDetails?.allergies) medicalInfo += `Allergies: ${options.medicalDetails.allergies}\n`;
      if (options?.medicalDetails?.medications) medicalInfo += `Medications: ${options.medicalDetails.medications}\n`;
      if (options?.medicalDetails?.emergencyNotes) medicalInfo += `Notes: ${options.medicalDetails.emergencyNotes}\n`;
    }

    return `${silentBanner}🚨 EMERGENCY SOS ALERT from ${userName || 'RakshaNet Citizen'}!\n` +
      incidentBanner +
      `TYPE: ${options?.category || emergencyType}\n` +
      `MODE: ${isSilent ? 'SILENT COVERT' : 'LOUD ALARM'}\n` +
      `TIME: ${new Date().toLocaleTimeString()}\n` +
      `LOCATION: ${address}${accuracyInfo}\n` +
      `MAP: ${mapLink}${medicalInfo}\n` +
      `Please respond immediately or dial 112!\n- Sent via RakshaNet Civic Safety Platform`;
  }

  /**
   * Open native telephone dialer
   */
  public async callContact(phone: string): Promise<boolean> {
    const cleanNumber = phone.replace(/[^0-9+]/g, '');
    const url = `tel:${cleanNumber}`;
    try {
      const can = await Linking.canOpenURL(url);
      if (can) {
        await Linking.openURL(url);
        return true;
      }
      return false;
    } catch (err) {
      console.error('[ContactsService] Failed to open dialer:', err);
      return false;
    }
  }

  /**
   * Open native SMS messaging client with pre-filled distress message
   */
  public async sendSMS(phone: string, message: string): Promise<boolean> {
    const cleanNumber = phone.replace(/[^0-9+]/g, '');
    const encoded = encodeURIComponent(message);
    const separator = Platform.OS === 'ios' ? '&' : '?';
    const url = `sms:${cleanNumber}${separator}body=${encoded}`;

    try {
      const can = await Linking.canOpenURL(url);
      if (can) {
        await Linking.openURL(url);
        return true;
      }
      return false;
    } catch (err) {
      console.error('[ContactsService] Failed to open SMS client:', err);
      return false;
    }
  }

  private async persist(): Promise<void> {
    try {
      if (this.contactsCache) {
        await AsyncStorage.setItem(AppConfig.storageKeys.contacts, JSON.stringify(this.contactsCache));
      }
    } catch (error) {
      console.error('[ContactsService] Error saving contacts to AsyncStorage:', error);
    }
  }
}

export const contactsService = ContactsService.getInstance();
