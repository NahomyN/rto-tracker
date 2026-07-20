import AsyncStorage from '@react-native-async-storage/async-storage';
import { BadgeIn, AppSettings, DEFAULT_SETTINGS } from '../types';

const KEYS = {
  BADGE_INS: '@rto_badge_ins',
  SETTINGS: '@rto_settings',
};

// ── Badge-Ins ──────────────────────────────────────────────

export async function loadBadgeIns(): Promise<BadgeIn[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.BADGE_INS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveBadgeIns(badgeIns: BadgeIn[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.BADGE_INS, JSON.stringify(badgeIns));
}

export async function addBadgeIn(badgeIn: BadgeIn): Promise<BadgeIn[]> {
  const existing = await loadBadgeIns();
  // Prevent duplicate for same date
  if (existing.some((b) => b.date === badgeIn.date)) {
    return existing;
  }
  const updated = [...existing, badgeIn].sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
  );
  await saveBadgeIns(updated);
  return updated;
}

export async function removeBadgeIn(id: string): Promise<BadgeIn[]> {
  const existing = await loadBadgeIns();
  const updated = existing.filter((b) => b.id !== id);
  await saveBadgeIns(updated);
  return updated;
}

// ── Settings ───────────────────────────────────────────────

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}
