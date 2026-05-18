import React, { useEffect, useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import notifee, { EventType } from '@notifee/react-native';

import HomeScreen from './src/screens/HomeScreen';
import ReminderDetailsScreen from './src/screens/ReminderDetailsScreen';

export type RootStackParamList = {
  Home: undefined;
  ReminderDetails: { reminderMessage: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// ─── Background Handler ───────────────────────────────────────────────────────
// MUST be registered outside component at module level.
// Runs in headless JS context — no React tree, navigation not available here.
// Navigation for background/killed tap is handled by getInitialNotification()
// inside useEffect once the app mounts.
notifee.onBackgroundEvent(async ({ type, detail }) => {
  if (type === EventType.ACTION_PRESS) {
    // Handle custom action button presses (Dismiss, Snooze, etc.)
    const actionId = detail.pressAction?.id;
    if (actionId === 'dismiss') {
      await notifee.cancelNotification(detail.notification!.id!);
    }
  }
  // EventType.PRESS (notification body tap) → handled by getInitialNotification()
});

// ─── App Component ────────────────────────────────────────────────────────────

export default function App() {
  const navigationRef = useRef<NavigationContainerRef<RootStackParamList>>(null);

  useEffect(() => {
    // FOREGROUND: user taps notification while app is open
    const unsubscribeForeground = notifee.onForegroundEvent(({ type, detail }) => {
      if (type === EventType.PRESS) {
        const message = detail.notification?.data?.reminderMessage as string;
        if (message) {
          navigationRef.current?.navigate('ReminderDetails', {
            reminderMessage: message,
          });
        }
      }
    });

    // BACKGROUND + KILLED: app was launched or resumed by tapping notification
    (async () => {
      const initial = await notifee.getInitialNotification();
      if (initial) {
        const message = initial.notification?.data?.reminderMessage as string;
        if (message) {
          // Small timeout ensures navigator is ready
          setTimeout(() => {
            navigationRef.current?.navigate('ReminderDetails', {
              reminderMessage: message,
            });
          }, 300);
        }
      }
    })();

    return () => unsubscribeForeground();
  }, []);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName="Home"
        screenOptions={{
          headerStyle: { backgroundColor: '#2563EB' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold' },
        }}>
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={{ title: 'Create Reminder' }}
        />
        <Stack.Screen
          name="ReminderDetails"
          component={ReminderDetailsScreen}
          options={{ title: 'Reminder Details' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}