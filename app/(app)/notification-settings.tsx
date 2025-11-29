import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Switch, Pressable, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { api } from '../../services/api';

interface NotificationSettings {
  pushNotifications: boolean;
  eventUpdates: boolean;
  eventReminders: boolean;
  weatherAlerts: boolean;
}

export default function NotificationSettingsScreen() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<NotificationSettings>({
    pushNotifications: true,
    eventUpdates: true,
    eventReminders: true,
    weatherAlerts: true,
  });

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);
      const response = await api.getNotificationSettings();
      if (response.success && response.data?.user?.notificationSettings) {
        setSettings(response.data.user.notificationSettings);
      }
    } catch (error) {
      console.error('Error loading notification settings:', error);
      Alert.alert(
        'Error',
        'Failed to load notification settings. Using default settings.',
        [{ text: 'OK' }]
      );
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = async (key: keyof NotificationSettings, value: boolean) => {
    const oldValue = settings[key];

    // Optimistically update UI
    setSettings(prev => ({ ...prev, [key]: value }));

    try {
      setSaving(true);
      const newSettings = { ...settings, [key]: value };
      await api.updateNotificationSettings(newSettings);
    } catch (error) {
      console.error('Error updating notification settings:', error);
      // Revert on error
      setSettings(prev => ({ ...prev, [key]: oldValue }));
      Alert.alert(
        'Error',
        'Failed to update notification settings. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setSaving(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <FontAwesome5 name="arrow-left" size={20} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>Notification Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Description */}
        <View style={styles.descriptionSection}>
          <FontAwesome5 name="bell" size={32} color="#3b82f6" />
          <Text style={styles.description}>
            Customize which notifications you'd like to receive to stay updated on your events.
          </Text>
        </View>

        {/* Settings */}
        <View style={styles.settingsSection}>
          <Text style={styles.sectionTitle}>Notification Preferences</Text>

          {/* Push Notifications */}
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#3b82f620' }]}>
                <FontAwesome5 name="mobile-alt" size={18} color="#3b82f6" />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Push Notifications</Text>
                <Text style={styles.settingDescription}>
                  Enable all push notifications
                </Text>
              </View>
            </View>
            <Switch
              value={settings.pushNotifications}
              onValueChange={(value) => updateSetting('pushNotifications', value)}
              trackColor={{ false: '#3f3f46', true: '#3b82f6' }}
              thumbColor={settings.pushNotifications ? '#ffffff' : '#a1a1aa'}
              disabled={saving}
            />
          </View>

          {/* Event Updates */}
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#10b98120' }]}>
                <FontAwesome5 name="calendar-check" size={18} color="#10b981" />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Event Updates</Text>
                <Text style={styles.settingDescription}>
                  Get notified about changes to your events
                </Text>
              </View>
            </View>
            <Switch
              value={settings.eventUpdates}
              onValueChange={(value) => updateSetting('eventUpdates', value)}
              trackColor={{ false: '#3f3f46', true: '#3b82f6' }}
              thumbColor={settings.eventUpdates ? '#ffffff' : '#a1a1aa'}
              disabled={saving || !settings.pushNotifications}
            />
          </View>

          {/* Event Reminders */}
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#f59e0b20' }]}>
                <FontAwesome5 name="clock" size={18} color="#f59e0b" />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Event Reminders</Text>
                <Text style={styles.settingDescription}>
                  Receive reminders before your events start
                </Text>
              </View>
            </View>
            <Switch
              value={settings.eventReminders}
              onValueChange={(value) => updateSetting('eventReminders', value)}
              trackColor={{ false: '#3f3f46', true: '#3b82f6' }}
              thumbColor={settings.eventReminders ? '#ffffff' : '#a1a1aa'}
              disabled={saving || !settings.pushNotifications}
            />
          </View>

          {/* Weather Alerts */}
          <View style={styles.settingItem}>
            <View style={styles.settingLeft}>
              <View style={[styles.iconContainer, { backgroundColor: '#06b6d420' }]}>
                <FontAwesome5 name="cloud-sun" size={18} color="#06b6d4" />
              </View>
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingTitle}>Weather Alerts</Text>
                <Text style={styles.settingDescription}>
                  Get notified about weather conditions for your events
                </Text>
              </View>
            </View>
            <Switch
              value={settings.weatherAlerts}
              onValueChange={(value) => updateSetting('weatherAlerts', value)}
              trackColor={{ false: '#3f3f46', true: '#3b82f6' }}
              thumbColor={settings.weatherAlerts ? '#ffffff' : '#a1a1aa'}
              disabled={saving || !settings.pushNotifications}
            />
          </View>
        </View>

        {/* Info Card */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <FontAwesome5 name="info-circle" size={16} color="#3b82f6" />
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>
                Disabling push notifications will turn off all notification types. You can enable specific categories above.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* Saving Indicator */}
      {saving && (
        <View style={styles.savingIndicator}>
          <ActivityIndicator size="small" color="#ffffff" />
          <Text style={styles.savingText}>Saving...</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#71717a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  descriptionSection: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    gap: 16,
  },
  description: {
    fontSize: 16,
    color: '#a1a1aa',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 340,
  },
  settingsSection: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 16,
    letterSpacing: -0.3,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#18181b',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingTextContainer: {
    flex: 1,
    gap: 4,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  settingDescription: {
    fontSize: 13,
    color: '#71717a',
    lineHeight: 18,
  },
  infoSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#18181b',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  infoContent: {
    flex: 1,
  },
  infoText: {
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
  },
  savingIndicator: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#27272a',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  savingText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '500',
  },
});
