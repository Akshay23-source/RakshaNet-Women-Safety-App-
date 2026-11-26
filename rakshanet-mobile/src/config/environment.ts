/**
 * environment.ts
 *
 * Production Environment Configuration for RakshaNet Mobile.
 * Enforces strict separation between Development, Testing, Staging, and Production.
 *
 * In PRODUCTION:
 * - Mock data is strictly prohibited.
 * - Simulated emergency success messages are disabled.
 * - All emergency alerts require verified external confirmation.
 * - Missing integrations fail safely with direct emergency calling fallbacks.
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
  logLevel: 'debug' | 'info' | 'warn' | 'error';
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
    logLevel: 'debug',
  },
  testing: {
    environment: 'testing',
    allowMockData: true,
    allowSimulatedEmergencyHops: false,
    allowSimulatedResponders: false,
    requireLiveGPS: true,
    strictDeliveryVerification: true,
    failSafelyOnMissingIntegrations: true,
    logLevel: 'warn',
  },
  staging: {
    environment: 'staging',
    allowMockData: false,
    allowSimulatedEmergencyHops: false,
    allowSimulatedResponders: false,
    requireLiveGPS: true,
    strictDeliveryVerification: true,
    failSafelyOnMissingIntegrations: true,
    logLevel: 'info',
  },
  production: {
    environment: 'production',
    allowMockData: false,
    allowSimulatedEmergencyHops: false,
    allowSimulatedResponders: false,
    requireLiveGPS: true,
    strictDeliveryVerification: true,
    failSafelyOnMissingIntegrations: true,
    logLevel: 'error',
  },
};

class EnvironmentService {
  private static instance: EnvironmentService;
  // Default to production for mission-critical safety
  private currentEnv: AppEnvironment = 'production';

  private constructor() {
    // If __DEV__ is defined by React Native packager and explicitly not overridden
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      // Keep configurable: can still be set to production for audit/testing
      this.currentEnv = 'production';
    }
  }

  public static getInstance(): EnvironmentService {
    if (!EnvironmentService.instance) {
      EnvironmentService.instance = new EnvironmentService();
    }
    return EnvironmentService.instance;
  }

  public getEnvironment(): AppEnvironment {
    return this.currentEnv;
  }

  public setEnvironment(env: AppEnvironment): void {
    this.currentEnv = env;
  }

  public isProduction(): boolean {
    return this.currentEnv === 'production';
  }

  public getPolicy(): EnvironmentPolicy {
    return POLICIES[this.currentEnv];
  }
}

export const environmentService = EnvironmentService.getInstance();
