import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { AppSettings } from '../types';
import { hasBadgeInForDate } from '../domain/compliance';
import { todayLocalString } from '../domain/dates';
import { loadBadgeIns } from '../storage';

// Configure notification handler
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Request location + notification permissions.
 */
export async function requestPermissions(): Promise<boolean> {
  const { status: notifStatus } = await Notifications.requestPermissionsAsync();
  if (notifStatus !== 'granted') {
    console.warn('Notification permissions not granted');
    return false;
  }

  const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
  if (fgStatus !== 'granted') {
    console.warn('Foreground location permission not granted');
    return false;
  }

  const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
  if (bgStatus !== 'granted') {
    console.warn('Background location permission not granted');
    return false;
  }

  return true;
}

/**
 * Start geofence monitoring around the office.
 */
export async function startGeofence(settings: AppSettings): Promise<void> {
  if (!settings.geofenceEnabled || !settings.officeLocation) return;

  const hasPermission = await requestPermissions();
  if (!hasPermission) return;

  const { latitude, longitude, radiusMeters } = settings.officeLocation;

  // Define the geofence region
  const region: Location.LocationRegion = {
    identifier: 'office-geofence',
    latitude,
    longitude,
    radius: radiusMeters,
    notifyOnEnter: true,
    notifyOnExit: false,
  };

  // Define the background task
  await Location.startGeofencingAsync('OFFICE_GEOFENCE_TASK', [region]);
}

/**
 * Stop geofence monitoring.
 */
export async function stopGeofence(): Promise<void> {
  const isRegistered = await Location.hasStartedGeofencingAsync('OFFICE_GEOFENCE_TASK');
  if (isRegistered) {
    await Location.stopGeofencingAsync('OFFICE_GEOFENCE_TASK');
  }
}

/**
 * Send a local notification asking if user has badged in.
 */
export async function sendBadgeInReminder(): Promise<void> {
  const badgeIns = await loadBadgeIns();
  const today = todayLocalString();

  // Don't nag if already checked in today
  if (hasBadgeInForDate(badgeIns, today)) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Are you in the office?',
      body: "Looks like you're near HQ. Don't forget to badge in!",
      data: { type: 'badge_reminder' },
    },
    trigger: null, // immediate
  });
}
