import React, { useEffect, useState, useCallback } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import DashboardScreen from './src/screens/DashboardScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { BadgeIn, AppSettings, DEFAULT_SETTINGS } from './src/types';
import {
  loadBadgeIns,
  addBadgeIn,
  removeBadgeIn,
  loadSettings,
  saveSettings,
} from './src/storage';
import { COLORS } from './src/constants/theme';

const Tab = createBottomTabNavigator();

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  const icons: Record<string, string> = {
    Dashboard: '◉',
    History: '☰',
    Settings: '⚙',
  };
  return (
    <Text
      style={{ fontSize: 20, color: focused ? COLORS.primary : COLORS.textMuted }}
    >
      {icons[label] || '•'}
    </Text>
  );
}

export default function App() {
  const [badgeIns, setBadgeIns] = useState<BadgeIn[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  const loadData = useCallback(async () => {
    const [loadedBadgeIns, loadedSettings] = await Promise.all([
      loadBadgeIns(),
      loadSettings(),
    ]);
    setBadgeIns(loadedBadgeIns);
    setSettings(loadedSettings);
    setReady(true);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddBadgeIn = async (badgeIn: BadgeIn) => {
    const updated = await addBadgeIn(badgeIn);
    setBadgeIns(updated);
  };

  const handleRemoveBadgeIn = async (id: string) => {
    const updated = await removeBadgeIn(id);
    setBadgeIns(updated);
  };

  const handleSaveSettings = async (newSettings: AppSettings) => {
    await saveSettings(newSettings);
    setSettings(newSettings);
  };

  if (!ready) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <NavigationContainer
        theme={{
          dark: true,
          colors: {
            primary: COLORS.primary,
            background: COLORS.background,
            card: COLORS.surface,
            text: COLORS.text,
            border: COLORS.border,
            notification: COLORS.critical,
          },
          fonts: {
            regular: { fontFamily: 'System', fontWeight: '400' },
            medium: { fontFamily: 'System', fontWeight: '500' },
            bold: { fontFamily: 'System', fontWeight: '700' },
            heavy: { fontFamily: 'System', fontWeight: '900' },
          },
        }}
      >
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused }) => (
              <TabIcon label={route.name} focused={focused} />
            ),
            tabBarActiveTintColor: COLORS.primary,
            tabBarInactiveTintColor: COLORS.textMuted,
            tabBarStyle: {
              backgroundColor: COLORS.surface,
              borderTopColor: COLORS.border,
            },
            headerStyle: {
              backgroundColor: COLORS.surface,
            },
            headerTintColor: COLORS.text,
          })}
        >
          <Tab.Screen name="Dashboard">
            {() => (
              <DashboardScreen
                badgeIns={badgeIns}
                settings={settings}
                onAddBadgeIn={handleAddBadgeIn}
                onRefresh={loadData}
              />
            )}
          </Tab.Screen>
          <Tab.Screen name="History">
            {() => (
              <HistoryScreen
                badgeIns={badgeIns}
                settings={settings}
                onAddBadgeIn={handleAddBadgeIn}
                onRemoveBadgeIn={handleRemoveBadgeIn}
              />
            )}
          </Tab.Screen>
          <Tab.Screen name="Settings">
            {() => (
              <SettingsScreen settings={settings} onSave={handleSaveSettings} />
            )}
          </Tab.Screen>
        </Tab.Navigator>
      </NavigationContainer>
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.text,
    fontSize: 16,
  },
});
