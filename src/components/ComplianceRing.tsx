import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ComplianceStatus } from '../types';
import { getUrgencyLevel } from '../domain/compliance';
import { COLORS, FONT } from '../constants/theme';

interface Props {
  status: ComplianceStatus;
  size?: number;
}

export default function ComplianceRing({ status, size = 220 }: Props) {
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(status.badgeInsInWindow / status.required, 1);
  const strokeDashoffset = circumference * (1 - progress);

  const urgency = getUrgencyLevel(status);
  const color =
    urgency === 'good'
      ? COLORS.good
      : urgency === 'warning'
      ? COLORS.warning
      : COLORS.critical;

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} style={styles.svg}>
        {/* Background ring */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={COLORS.surfaceLight}
          strokeWidth={strokeWidth}
          fill="none"
        />
        {/* Progress ring */}
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.centerContent}>
        <Text style={[styles.count, { color }]}>
          {status.badgeInsInWindow}
        </Text>
        <Text style={styles.label}>of {status.required}</Text>
        <Text style={styles.sublabel}>
          {status.isCompliant ? 'Compliant ✓' : `${status.remaining} more needed`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svg: {
    position: 'absolute',
  },
  centerContent: {
    alignItems: 'center',
  },
  count: {
    fontSize: FONT.hero,
    fontWeight: '700',
  },
  label: {
    fontSize: FONT.md,
    color: COLORS.textSecondary,
    marginTop: -4,
  },
  sublabel: {
    fontSize: FONT.sm,
    color: COLORS.textMuted,
    marginTop: 4,
  },
});
