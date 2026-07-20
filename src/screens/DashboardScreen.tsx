import React from 'react';
import { View, Text, ScrollView, StyleSheet, RefreshControl } from 'react-native';
import ComplianceRing from '../components/ComplianceRing';
import StatCard from '../components/StatCard';
import CheckInButton from '../components/CheckInButton';
import { ComplianceStatus, BadgeIn, AppSettings } from '../types';
import {
  calculateCompliance,
  hasBadgeInForDate,
  generateId,
  getUrgencyLevel,
  getRequiredPace,
} from '../domain/compliance';
import { todayLocalString } from '../domain/dates';
import { isBlockedDate } from '../constants/schedule';
import { COLORS, SPACING, FONT } from '../constants/theme';

const DANGER_THRESHOLD_DAYS = 7;

function formatCountdown(days: number): { text: string; sublabel: string; isDanger: boolean } {
  if (days <= DANGER_THRESHOLD_DAYS) {
    return {
      text: `${days} day${days !== 1 ? 's' : ''}`,
      sublabel: days === 0 ? 'TODAY' : `day${days !== 1 ? 's' : ''} left`,
      isDanger: true,
    };
  }
  const weeks = Math.floor(days / 7);
  const remainingDays = days % 7;
  const parts = [`${weeks}w`];
  if (remainingDays > 0) parts.push(`${remainingDays}d`);
  return { text: parts.join(' '), sublabel: 'until deliberation', isDanger: false };
}

interface Props {
  badgeIns: BadgeIn[];
  settings: AppSettings;
  onAddBadgeIn: (badgeIn: BadgeIn) => Promise<void>;
  onRefresh: () => Promise<void>;
}

export default function DashboardScreen({
  badgeIns,
  settings,
  onAddBadgeIn,
  onRefresh,
}: Props) {
  const [loading, setLoading] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);

  const today = todayLocalString();
  const alreadyCheckedIn = hasBadgeInForDate(badgeIns, today);
  const todayBlocked = isBlockedDate(today);
  const status = calculateCompliance(badgeIns, settings);
  const urgency = getUrgencyLevel(status);

  const countdown = formatCountdown(status.daysUntilDeliberation);

  const urgencyColor =
    urgency === 'good'
      ? COLORS.good
      : urgency === 'warning'
      ? COLORS.warning
      : COLORS.critical;

  const requiredPace = getRequiredPace(
    status.badgeInsInWindow,
    status.required,
    status.eligibleDaysRemaining / 5
  );

  const handleCheckIn = async () => {
    setLoading(true);
    try {
      await onAddBadgeIn({
        id: generateId(),
        date: today,
        timestamp: Date.now(),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await onRefresh();
    setRefreshing(false);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={COLORS.primary}
        />
      }
    >
      {/* Status banner */}
      <View style={[styles.banner, { backgroundColor: urgencyColor + '18' }]}>
        <Text style={[styles.bannerText, { color: urgencyColor }]}>
          {status.isCompliant
            ? `You're compliant with ${status.surplusDays} days of wiggle room`
            : status.projectedCompliant
            ? `On track — need ${status.remaining} more at ${requiredPace} days/week`
            : `Behind pace — need ${status.remaining} more in ${countdown.text}`}
        </Text>
      </View>

      {/* Main ring */}
      <View style={styles.ringContainer}>
        <ComplianceRing status={status} size={240} />
      </View>

      {/* Check-in button */}
      <CheckInButton
        onCheckIn={handleCheckIn}
        alreadyCheckedIn={alreadyCheckedIn}
        loading={loading}
        blocked={todayBlocked}
      />

      {/* Stats row */}
      <View style={styles.statsRow}>
        <StatCard
          label="Pace"
          value={`${status.currentPacePerWeek}`}
          sublabel="days/week"
          color={urgencyColor}
        />
        <StatCard
          label="Projected"
          value={status.projectedTotal}
          sublabel={`of ${status.required} needed`}
          color={status.projectedCompliant ? COLORS.good : COLORS.critical}
        />
        <StatCard
          label="Deliberation"
          value={countdown.text}
          sublabel={countdown.sublabel}
          color={countdown.isDanger ? COLORS.critical : undefined}
        />
      </View>

      {/* Window info */}
      <View style={styles.windowInfo}>
        <Text style={styles.windowLabel}>
          {settings.windowMode === 'schedule'
            ? 'Official Policy Window'
            : `${settings.windowWeeks}-Week Rolling Window`}
        </Text>
        <Text style={styles.windowDates}>
          {status.windowStart} → {status.windowEnd}
        </Text>
        <Text style={styles.windowDetail}>
          {status.weeksElapsedInWindow} weeks elapsed · {Math.round(status.weeksRemainingInWindow)}{' '}
          remaining
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    paddingBottom: SPACING.xxl,
  },
  banner: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: 10,
  },
  bannerText: {
    fontSize: FONT.sm,
    fontWeight: '600',
    textAlign: 'center',
  },
  ringContainer: {
    alignItems: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  statsRow: {
    flexDirection: 'row',
    marginHorizontal: SPACING.sm,
    marginTop: SPACING.md,
  },
  windowInfo: {
    backgroundColor: COLORS.surface,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: 12,
  },
  windowLabel: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  windowDates: {
    fontSize: FONT.md,
    color: COLORS.text,
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  windowDetail: {
    fontSize: FONT.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
});
