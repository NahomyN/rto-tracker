import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Calendar, DateData } from 'react-native-calendars';
import { BadgeIn, AppSettings } from '../types';
import { getWindowBounds, generateId } from '../domain/compliance';
import { todayLocalString } from '../domain/dates';
import { HOLIDAY_DATES, CLOSURE_DATES, isBlockedDate } from '../constants/schedule';
import { COLORS, SPACING, FONT } from '../constants/theme';

interface Props {
  badgeIns: BadgeIn[];
  settings: AppSettings;
  onAddBadgeIn: (badgeIn: BadgeIn) => Promise<void>;
  onRemoveBadgeIn: (id: string) => Promise<void>;
}

export default function HistoryScreen({
  badgeIns,
  settings,
  onAddBadgeIn,
  onRemoveBadgeIn,
}: Props) {
  const today = todayLocalString();
  const bounds = getWindowBounds(settings);
  const windowStartStr = bounds.startStr;
  const windowEndStr = bounds.endStr;

  const badgeInMap = useMemo(() => {
    const map: Record<string, BadgeIn> = {};
    for (const b of badgeIns) {
      map[b.date] = b;
    }
    return map;
  }, [badgeIns]);

  const inWindowCount = useMemo(
    () => badgeIns.filter((b) => b.date >= windowStartStr && b.date <= windowEndStr && !isBlockedDate(b.date)).length,
    [badgeIns, windowStartStr, windowEndStr, today]
  );

  const markedDates = useMemo(() => {
    const marks: Record<string, any> = {};

    // Mark holidays (blocked — red dot)
    for (const dateStr of HOLIDAY_DATES) {
      marks[dateStr] = {
        marked: true,
        dotColor: COLORS.critical,
        disabled: true,
        disableTouchEvent: true,
      };
    }

    // Mark closures (tappable — yellow dot)
    for (const dateStr of CLOSURE_DATES) {
      marks[dateStr] = {
        marked: true,
        dotColor: COLORS.warning,
      };
    }

    // Mark badge-ins (overlay on top of exclusion marks if any)
    for (const b of badgeIns) {
      if (isBlockedDate(b.date)) continue; // skip holiday/weekend badge-ins
      const inWindow = b.date >= windowStartStr && b.date <= windowEndStr;
      marks[b.date] = {
        ...marks[b.date],
        marked: true,
        dotColor: inWindow ? COLORS.good : COLORS.textMuted,
        selected: true,
        selectedColor: inWindow ? 'rgba(52, 211, 153, 0.15)' : 'rgba(100, 116, 139, 0.1)',
        selectedTextColor: inWindow ? COLORS.good : COLORS.textMuted,
      };
    }
    return marks;
  }, [badgeIns, windowStartStr, windowEndStr, today]);

  const handleDayPress = (day: DateData) => {
    if (day.dateString > today) return;
    if (isBlockedDate(day.dateString)) return;

    const existing = badgeInMap[day.dateString];
    if (existing) {
      onRemoveBadgeIn(existing.id);
    } else {
      onAddBadgeIn({
        id: generateId(),
        date: day.dateString,
        timestamp: Date.now(),
      });
    }
  };

  return (
    <View style={styles.container}>
      <Calendar
        onDayPress={handleDayPress}
        markedDates={markedDates}
        maxDate={today}
        theme={{
          calendarBackground: COLORS.background,
          dayTextColor: COLORS.text,
          textDisabledColor: COLORS.textMuted,
          monthTextColor: COLORS.text,
          arrowColor: COLORS.primary,
          todayTextColor: COLORS.primary,
          textSectionTitleColor: COLORS.textSecondary,
          textMonthFontWeight: '700',
          textMonthFontSize: FONT.lg,
          textDayFontSize: FONT.md,
          textDayHeaderFontSize: FONT.xs,
        }}
      />
      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          {inWindowCount} of {settings.requiredDays} in current window
        </Text>
        <Text style={styles.hint}>Tap a date to toggle badge-in</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  summary: {
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginHorizontal: SPACING.md,
  },
  summaryText: {
    fontSize: FONT.md,
    fontWeight: '600',
    color: COLORS.text,
  },
  hint: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
});
