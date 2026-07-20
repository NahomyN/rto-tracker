import * as TaskManager from 'expo-task-manager';
import * as Location from 'expo-location';
import { sendBadgeInReminder } from './geofence';

const TASK_NAME = 'OFFICE_GEOFENCE_TASK';

/**
 * Register the background geofence task.
 * This must be called at module scope (top-level) before the app renders.
 */
TaskManager.defineTask(TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.error('Geofence task error:', error.message);
    return;
  }

  if (data) {
    const { eventType, region } = data as {
      eventType: Location.GeofencingEventType;
      region: Location.LocationRegion;
    };

    if (eventType === Location.GeofencingEventType.Enter) {
      console.log('Entered office geofence:', region.identifier);
      await sendBadgeInReminder();
    }
  }
});
