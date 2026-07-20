export interface BadgeIn {
  id: string;
  date: string; // ISO date string YYYY-MM-DD
  timestamp: number; // when the badge-in was recorded
}

export type WindowMode = 'rolling' | 'schedule';

export interface AppSettings {
  requiredDays: number; // days required in the window (default: 20)
  windowWeeks: number; // rolling window size in weeks (default: 13)
  windowMode: WindowMode; // 'rolling' = last N weeks ending today; 'schedule' = fixed window of the next deliberation cycle
  deliberationIntervalWeeks: number; // how often deliberations happen (default: 6)
  nextDeliberationDate: string; // ISO date of next deliberation
  officeLocation?: {
    latitude: number;
    longitude: number;
    radiusMeters: number;
  };
  geofenceEnabled: boolean;
}

export interface ComplianceStatus {
  badgeInsInWindow: number;
  required: number;
  remaining: number;
  isCompliant: boolean;
  windowStart: string;
  windowEnd: string;
  nextDeliberation: string;
  daysUntilDeliberation: number;
  weeksElapsedInWindow: number;
  weeksRemainingInWindow: number;
  currentPacePerWeek: number;
  eligibleDaysRemaining: number; // eligible business days from tomorrow to the projection horizon
  projectedTotal: number;
  projectedCompliant: boolean;
  surplusDays: number; // positive = wiggle room, negative = deficit
}

export const DEFAULT_SETTINGS: AppSettings = {
  requiredDays: 20,
  windowWeeks: 13,
  windowMode: 'rolling',
  deliberationIntervalWeeks: 4,
  nextDeliberationDate: '', // auto-populated from hardcoded schedule
  officeLocation: {
    latitude: 38.9339, // Capital One HQ, McLean VA
    longitude: -77.2228,
    radiusMeters: 1609, // ~1 mile
  },
  geofenceEnabled: false,
};
