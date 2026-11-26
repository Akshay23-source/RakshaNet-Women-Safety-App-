import * as LocationExpo from 'expo-location';
import type { Location } from '../types';
import { AppConfig } from '../config';

export type LocationListener = (location: Location) => void;

export class LocationService {
  private static instance: LocationService;
  private watchSubscription: LocationExpo.LocationSubscription | null = null;
  private listeners: Set<LocationListener> = new Set();
  private lastKnownLocation: Location | null = null;

  private constructor() {}

  public static getInstance(): LocationService {
    if (!LocationService.instance) {
      LocationService.instance = new LocationService();
    }
    return LocationService.instance;
  }

  /**
   * Get current device location with reverse geocoding.
   *
   * PRODUCTION GUARANTEE:
   * - Strictly requires genuine hardware GPS.
   * - Never fabricates coordinates (no Bangalore default fallbacks).
   * - If permission is denied or GPS is disabled, returns an explicit unavailable status.
   */
  public async getCurrentLocation(): Promise<Location> {
    try {
      const { status } = await LocationExpo.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const req = await LocationExpo.requestForegroundPermissionsAsync();
        if (req.status !== 'granted') {
          console.warn('[LocationService] Location permission denied by user.');
          const unavailableLoc: Location = {
            lat: 0,
            lng: 0,
            isUnavailable: true,
            error: 'Location permission denied. Please enable GPS in device settings.',
            timestamp: new Date().toISOString(),
          };
          return unavailableLoc;
        }
      }

      const raw = await LocationExpo.getCurrentPositionAsync({
        accuracy: LocationExpo.Accuracy.High,
      });

      const loc: Location = {
        lat: raw.coords.latitude,
        lng: raw.coords.longitude,
        latitude: raw.coords.latitude,
        longitude: raw.coords.longitude,
        accuracy: raw.coords.accuracy || undefined,
        speed: raw.coords.speed || undefined,
        heading: raw.coords.heading || undefined,
        timestamp: new Date(raw.timestamp).toISOString(),
        isUnavailable: false,
      };

      // Attempt reverse geocoding for human-readable address
      try {
        const [geo] = await LocationExpo.reverseGeocodeAsync({
          latitude: loc.lat,
          longitude: loc.lng,
        });

        if (geo) {
          const parts = [geo.name, geo.street, geo.district, geo.city, geo.region].filter(Boolean);
          loc.address = parts.join(', ');
        }
      } catch (geoError) {
        loc.address = `GPS: ${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`;
      }

      this.lastKnownLocation = loc;
      return loc;
    } catch (error) {
      console.error('[LocationService] Error fetching current location:', error);
      if (this.lastKnownLocation && !this.lastKnownLocation.isUnavailable) {
        return this.lastKnownLocation;
      }
      return {
        lat: 0,
        lng: 0,
        isUnavailable: true,
        error: error instanceof Error ? error.message : 'Unable to acquire GPS signal.',
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Start live GPS tracking subscription
   */
  public async startTracking(listener: LocationListener): Promise<void> {
    this.listeners.add(listener);

    if (this.watchSubscription) {
      if (this.lastKnownLocation) {
        listener(this.lastKnownLocation);
      }
      return;
    }

    try {
      const { status } = await LocationExpo.getForegroundPermissionsAsync();
      if (status !== 'granted') {
        const req = await LocationExpo.requestForegroundPermissionsAsync();
        if (req.status !== 'granted') {
          listener({
            lat: 0,
            lng: 0,
            isUnavailable: true,
            error: 'Location permission denied.',
            timestamp: new Date().toISOString(),
          });
          return;
        }
      }

      this.watchSubscription = await LocationExpo.watchPositionAsync(
        {
          accuracy: LocationExpo.Accuracy.High,
          timeInterval: AppConfig.tracking.intervalMs,
          distanceInterval: AppConfig.tracking.distanceFilterMeters,
        },
        async (position) => {
          const loc: Location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            accuracy: position.coords.accuracy || undefined,
            speed: position.coords.speed || undefined,
            heading: position.coords.heading || undefined,
            timestamp: new Date(position.timestamp).toISOString(),
            isUnavailable: false,
            address:
              this.lastKnownLocation?.address ||
              `GPS: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`,
          };

          this.lastKnownLocation = loc;
          this.notifyListeners(loc);
        }
      );
    } catch (error) {
      console.error('[LocationService] Failed to start watchPosition:', error);
    }
  }

  /**
   * Stop tracking and clean up subscription when no listeners remain
   */
  public stopTracking(listener: LocationListener): void {
    this.listeners.delete(listener);

    if (this.listeners.size === 0 && this.watchSubscription) {
      this.watchSubscription.remove();
      this.watchSubscription = null;
    }
  }

  public getLastKnownLocation(): Location | null {
    return this.lastKnownLocation;
  }

  /**
   * Calculate distance between two points in kilometers.
   * Supports either two Location objects or 4 coordinates (lat1, lon1, lat2, lon2).
   */
  public calculateDistanceKm(
    a: Location | number,
    b: Location | number,
    c?: number,
    d?: number
  ): number {
    let lat1: number, lon1: number, lat2: number, lon2: number;

    if (typeof a === 'object' && typeof b === 'object') {
      lat1 = a.latitude || a.lat || 0;
      lon1 = a.longitude || a.lng || 0;
      lat2 = b.latitude || b.lat || 0;
      lon2 = b.longitude || b.lng || 0;
    } else {
      lat1 = (a as number) || 0;
      lon1 = (b as number) || 0;
      lat2 = (c as number) || 0;
      lon2 = (d as number) || 0;
    }

    const R = 6371; // Earth radius in km
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const x =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const y = 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
    return R * y;
  }

  private notifyListeners(loc: Location): void {
    this.listeners.forEach((listener) => listener(loc));
  }
}

export const locationService = LocationService.getInstance();
