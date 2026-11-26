/**
 * environment.ts
 *
 * Production Environment Configuration for RakshaNet Web.
 * Enforces strict separation between Development, Testing, Staging, and Production.
 */

export type AppEnvironment = 'development' | 'testing' | 'staging' | 'production';

export interface EnvironmentPolicy {
  environment: AppEnvironment;
  allowMockData: boolean;
  allowSimulatedEmergencyHops: boolean;
  allowSimulatedResponders: boolean;
  requireLiveGPS: boolean;
  strictDeliveryVerification: boolean;
  failSafelyOnMissingIntegrations: boolean;
}

const POLICIES: Record<AppEnvironment, EnvironmentPolicy> = {
  development: {
    environment: 'development',
    allowMockData: true,
    allowSimulatedEmergencyHops: true,
    allowSimulatedResponders: true,
    requireLiveGPS: false,
    strictDeliveryVerification: false,
    failSafelyOnMissingIntegrations: false,
  },
  testing: {
    environment: 'testing',
    allowMockData: true,
    allowSimulatedEmergencyHops: false,
    allowSimulatedResponders: false,
    requireLiveGPS: true,
    strictDeliveryVerification: true,
    failSafelyOnMissingIntegrations: true,
  },
  staging: {
    environment: 'staging',
    allowMockData: false,
    allowSimulatedEmergencyHops: false,
    allowSimulatedResponders: false,
    requireLiveGPS: true,
    strictDeliveryVerification: true,
    failSafelyOnMissingIntegrations: true,
  },
  production: {
    environment: 'production',
    allowMockData: false,
    allowSimulatedEmergencyHops: false,
    allowSimulatedResponders: false,
    requireLiveGPS: true,
    strictDeliveryVerification: true,
    failSafelyOnMissingIntegrations: true,
  },
};

// Web default to production unless VITE_APP_ENV is explicitly set
const envVar = (import.meta.env.VITE_APP_ENV as AppEnvironment) || 'production';
export const currentEnvironment: AppEnvironment = envVar;
export const currentPolicy: EnvironmentPolicy = POLICIES[currentEnvironment] || POLICIES.production;

export function isProduction(): boolean {
  return currentEnvironment === 'production';
}

export function allowMockData(): boolean {
  return currentPolicy.allowMockData;
}
