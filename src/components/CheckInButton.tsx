import React from 'react';
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { COLORS, SPACING, FONT } from '../constants/theme';

interface Props {
  onCheckIn: () => Promise<void>;
  alreadyCheckedIn: boolean;
  loading: boolean;
  blocked?: boolean;
}

export default function CheckInButton({ onCheckIn, alreadyCheckedIn, loading, blocked }: Props) {
  const handlePress = () => {
    if (blocked || alreadyCheckedIn) {
      if (alreadyCheckedIn) {
        Alert.alert('Already Checked In', "You've already recorded today's badge-in.");
      }
      return;
    }
    Alert.alert(
      'Badge In',
      'Record that you badged into the office today?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Yes, Badge In', onPress: onCheckIn },
      ]
    );
  };

  const buttonStyle = blocked
    ? styles.buttonBlocked
    : alreadyCheckedIn
    ? styles.buttonDisabled
    : styles.buttonActive;

  const label = blocked
    ? 'Office Closed Today'
    : alreadyCheckedIn
    ? '✓ Badged In Today'
    : 'Badge In';

  return (
    <TouchableOpacity
      style={[styles.button, buttonStyle]}
      onPress={handlePress}
      disabled={loading || blocked}
      activeOpacity={0.7}
    >
      {loading ? (
        <ActivityIndicator color={COLORS.white} />
      ) : (
        <Text style={[styles.text, blocked && styles.textBlocked]}>{label}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: SPACING.md,
    marginVertical: SPACING.md,
  },
  buttonActive: {
    backgroundColor: COLORS.primary,
  },
  buttonDisabled: {
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.good,
  },
  buttonBlocked: {
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.textMuted,
  },
  text: {
    fontSize: FONT.lg,
    fontWeight: '600',
    color: COLORS.white,
  },
  textBlocked: {
    color: COLORS.textMuted,
  },
});
