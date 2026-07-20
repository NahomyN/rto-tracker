import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Switch,
  TouchableOpacity,
  Alert,
  Platform,
} from 'react-native';
import { AppSettings } from '../types';
import { COLORS, SPACING, FONT } from '../constants/theme';

interface Props {
  settings: AppSettings;
  onSave: (settings: AppSettings) => Promise<void>;
}

export default function SettingsScreen({ settings, onSave }: Props) {
  const [draft, setDraft] = useState<AppSettings>({ ...settings });
  const [dirty, setDirty] = useState(false);

  const update = (partial: Partial<AppSettings>) => {
    setDraft((prev) => ({ ...prev, ...partial }));
    setDirty(true);
  };

  const handleSave = async () => {
    await onSave(draft);
    setDirty(false);
    Alert.alert('Saved', 'Settings updated.');
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.sectionTitle}>Compliance Policy</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Required days in window</Text>
        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          value={String(draft.requiredDays)}
          onChangeText={(v) => update({ requiredDays: parseInt(v) || 0 })}
          placeholderTextColor={COLORS.textMuted}
        />
        <Text style={styles.hint}>
          Currently 20 days per 13-week window. Update if policy changes.
        </Text>
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Window size (weeks)</Text>
        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          value={String(draft.windowWeeks)}
          onChangeText={(v) => update({ windowWeeks: parseInt(v) || 13 })}
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Deliberation interval (weeks)</Text>
        <TextInput
          style={styles.input}
          keyboardType="number-pad"
          value={String(draft.deliberationIntervalWeeks)}
          onChangeText={(v) =>
            update({ deliberationIntervalWeeks: parseInt(v) || 4 })
          }
          placeholderTextColor={COLORS.textMuted}
        />
      </View>

      <View style={styles.field}>
        <Text style={styles.label}>Next deliberation date</Text>
        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          value={draft.nextDeliberationDate}
          onChangeText={(v) => update({ nextDeliberationDate: v })}
          placeholderTextColor={COLORS.textMuted}
        />
        <Text style={styles.hint}>
          Auto-populated from schedule. Set manually to override.
        </Text>
      </View>

      <Text style={[styles.sectionTitle, { marginTop: SPACING.lg }]}>
        Geofence (v2)
      </Text>

      <View style={styles.fieldRow}>
        <Text style={styles.label}>Enable geofence reminders</Text>
        <Switch
          value={draft.geofenceEnabled}
          onValueChange={(v) => update({ geofenceEnabled: v })}
          trackColor={{ false: COLORS.surfaceLight, true: COLORS.primary }}
          thumbColor={COLORS.white}
        />
      </View>
      <Text style={styles.hint}>
        Get a notification when you're near the office asking if you've badged in.
      </Text>

      {dirty && (
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>Save Changes</Text>
        </TouchableOpacity>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  sectionTitle: {
    fontSize: FONT.lg,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: SPACING.md,
    marginTop: SPACING.sm,
  },
  field: {
    marginBottom: SPACING.md,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  label: {
    fontSize: FONT.md,
    color: COLORS.text,
    marginBottom: SPACING.xs,
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 10,
    padding: SPACING.md,
    fontSize: FONT.md,
    color: COLORS.text,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  hint: {
    fontSize: FONT.xs,
    color: COLORS.textMuted,
    marginTop: SPACING.xs,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: SPACING.lg,
  },
  saveButtonText: {
    fontSize: FONT.md,
    fontWeight: '600',
    color: COLORS.white,
  },
});
