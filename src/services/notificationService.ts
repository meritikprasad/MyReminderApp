import {
  Platform,
  PermissionsAndroid,
  Permission,
  Linking,
  Alert,
} from 'react-native';
import notifee, {
  AndroidImportance,
  AndroidNotificationSetting, // 👈 add this
  TimestampTrigger,
  TriggerType,
} from '@notifee/react-native';

// ─── Channel Setup ────────────────────────────────────────────────────────────

export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await notifee.createChannel({
      id: 'reminders',
      name: 'Reminders',
      importance: AndroidImportance.HIGH,
      vibration: true,
    });
  }
}

// ─── Runtime Permissions ──────────────────────────────────────────────────────

async function requestPostNotificationsPermission(): Promise<boolean> {
  // POST_NOTIFICATIONS only needed on Android 13+ (API 33+)
  if (Platform.OS !== 'android' || Platform.Version < 33) {
    return true;
  }

  const status = await PermissionsAndroid.request(
    'android.permission.POST_NOTIFICATIONS' as Permission,
    {
      title: 'Notification Permission',
      message: 'Allow ReminderApp to send you reminder notifications.',
      buttonPositive: 'Allow',
      buttonNegative: 'Deny',
    },
  );

  if (status === PermissionsAndroid.RESULTS.DENIED) {
    Alert.alert(
      'Permission Denied',
      'Notifications are disabled. You won\'t receive reminders.',
    );
    return false;
  }

  if (status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
    Alert.alert(
      'Permission Required',
      'Please enable notifications in App Settings.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ],
    );
    return false;
  }

  return status === PermissionsAndroid.RESULTS.GRANTED;
}

async function requestScheduleExactAlarmPermission(): Promise<boolean> {
  // Only needed on Android 12+ (API 31+)
  if (Platform.OS !== 'android' || Platform.Version < 31) {
    return true;
  }

  // ✅ Correct Notifee API — returns settings including exact alarm status
  const settings = await notifee.getNotificationSettings();

  const granted =
    settings.android.alarm === AndroidNotificationSetting.ENABLED;

  if (!granted) {
    Alert.alert(
      'Exact Alarm Permission Required',
      'To ensure reminders fire even when the app is closed, please grant Alarms & Reminders permission.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Open Settings',
          onPress: () =>
            // Opens "Alarms & Reminders" page directly on Android 12+
            Linking.sendIntent(
              'android.settings.REQUEST_SCHEDULE_EXACT_ALARM',
            ),
        },
      ],
    );
    return false;
  }

  return true;
}

// Main permission request function — call this on app start
export async function requestAllPermissions(): Promise<boolean> {
  const notifGranted = await requestPostNotificationsPermission();
  if (!notifGranted) return false;

  const alarmGranted = await requestScheduleExactAlarmPermission();
  if (!alarmGranted) return false;

  return true;
}

// ─── Schedule Notification ────────────────────────────────────────────────────

export async function scheduleReminderNotification(
  message: string,
  delaySeconds: number = 30,
): Promise<void> {
  await setupNotificationChannel();

  // 1. Immediate notification — confirms reminder was set
  await notifee.displayNotification({
    title: 'Reminder Set ✅',
    android: {
      channelId: 'reminders',
      pressAction: { id: 'default' },
      smallIcon: 'ic_launcher',
    },
  });

  // 2. Scheduled notification — fires after delaySeconds even if app is killed
  const trigger: TimestampTrigger = {
    type: TriggerType.TIMESTAMP,
    timestamp: Date.now() + delaySeconds * 1000,
    alarmManager: {
      allowWhileIdle: true, // fires even in Doze mode / killed state
    },
  };

  await notifee.createTriggerNotification(
    {
      title: '🔔 Reminder',
      body: 'You have a reminder. Tap to view.',
      data: { reminderMessage: message },
      android: {
        channelId: 'reminders',
        pressAction: { id: 'default' },
        smallIcon: 'ic_launcher',
        importance: AndroidImportance.HIGH,
      },
    },
    trigger,
  );
}