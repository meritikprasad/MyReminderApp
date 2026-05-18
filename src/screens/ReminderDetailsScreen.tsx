import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../App';
import styles from '../styles/globalStyles';

type Props = NativeStackScreenProps<RootStackParamList, 'ReminderDetails'>;

export default function ReminderDetailsScreen({ route, navigation }: Props) {
  const { reminderMessage } = route.params ?? {};

  return (
    <View style={styles.container}>

      <Text style={styles.reminderIcon}>🔔</Text>
      <Text style={styles.heading}>Your Reminder</Text>

      <View style={styles.reminderCard}>
        <Text style={styles.reminderText}>
          {reminderMessage ?? 'No reminder message found.'}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('Home')}>
        <Text style={styles.buttonText}>Set Another Reminder</Text>
      </TouchableOpacity>

    </View>
  );
}