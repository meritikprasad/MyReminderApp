import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';

import { scheduleReminderNotification, requestAllPermissions } from '../services/notificationService';
import styles from '../styles/globalStyles';

export default function HomeScreen() {
  const [message, setMessage]       = useState('');
  const [loading, setLoading]       = useState(false);
  const [permissionsOk, setPermissionsOk] = useState(false);

  // Request all permissions on mount
  useEffect(() => {
    (async () => {
      const granted = await requestAllPermissions();
      setPermissionsOk(granted);
    })();
  }, []);

  const handleSetReminder = async () => {
    if (!message.trim()) {
      Alert.alert('Empty Message', 'Please enter a reminder message.');
      return;
    }

    if (!permissionsOk) {
      Alert.alert(
        'Permissions Required',
        'Please grant the required permissions to set reminders.',
        [
          {
            text: 'Retry',
            onPress: async () => {
              const granted = await requestAllPermissions();
              setPermissionsOk(granted);
            },
          },
        ],
      );
      return;
    }

    setLoading(true);
    try {
      await scheduleReminderNotification(message.trim());
      Alert.alert(
        'Reminder Set! ✅',
        'You will be notified in 30 seconds, even if the app is closed.',
      );
      setMessage('');
    } catch (error) {
      Alert.alert('Error', 'Failed to set reminder. Please try again.');
      console.error('scheduleReminderNotification error:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container}>

        <Text style={styles.heading}>Create Reminder</Text>
        <Text style={styles.subheading}>
          Your reminder will fire in 30 seconds, even if the app is killed.
        </Text>

        {/* Permission warning banner */}
        {!permissionsOk && (
          <View style={styles.warningBanner}>
            <Text style={styles.warningText}>
              ⚠️ Some permissions are missing. Reminders may not fire correctly.
            </Text>
            <TouchableOpacity
              onPress={async () => {
                const granted = await requestAllPermissions();
                setPermissionsOk(granted);
              }}>
              <Text style={styles.warningLink}>Grant Permissions</Text>
            </TouchableOpacity>
          </View>
        )}

        <TextInput
          style={styles.input}
          placeholder="e.g. Doctor appointment at 5 PM"
          placeholderTextColor="#9CA3AF"
          value={message}
          onChangeText={setMessage}
          multiline
          maxLength={200}
        />

        <Text style={styles.charCount}>{message.length}/200</Text>

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleSetReminder}
          disabled={loading}>
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Set Reminder 🔔</Text>
          )}
        </TouchableOpacity>

      </ScrollView>
    </KeyboardAvoidingView>
  );
}