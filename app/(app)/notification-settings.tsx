import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Switch, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { notificationService } from '../../services/notificationService';

interface NotificationPreferences {
  pushEnabled: boolean;
  emailEnabled: boolean;
  eventReminders: boolean;
  rsvpUpdates: boolean;
  newEvents: boolean;
  systemUpdates: boolean;
}

export default function NotificationSettingsScreen() {
  const [preferences, setPreferences] = useState<NotificationPreferences>({
    pushEnabled: true,
    emailEnabled: true,
    eventReminders: true,
    rsvpUpdates: true,
    newEvents: true,
    systemUpdates: true,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      const prefs = await notificationService.getNotificationPreferences();
      setPreferences(prefs);
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const updatePreference = async (key: keyof NotificationPreferences, value: boolean) => {
    try {
      const newPreferences = { ...preferences, [key]: value };
      setPreferences(newPreferences);
      await notificationService.updateNotificationPreferences({ [key]: value });
    } catch (error) {
      console.error('Error updating preference:', error);
      // Revert the change if the API call fails
      setPreferences(preferences);
    }
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'push':
        return 'bell';
      case 'email':
        return 'envelope';
      case 'eventReminders':
        return 'calendar-check';
      case 'rsvpUpdates':
        return 'user-check';
      case 'newEvents':
        return 'calendar-plus';
      case 'systemUpdates':
        return 'info-circle';
      default:
        return 'cog';
    }
  };

  const getTitleForType = (type: string) => {
    switch (type) {
      case 'push':
        return 'Push Notifications';
      case 'email':
        return 'Email Notifications';
      case 'eventReminders':
        return 'Event Reminders';
      case 'rsvpUpdates':
        return 'RSVP Updates';
      case 'newEvents':
        return 'New Events';
      case 'systemUpdates':
        return 'System Updates';
      default:
        return type;
    }
  };

  const getDescriptionForType = (type: string) => {
    switch (type) {
      case 'push':
        return 'Receive notifications on your device';
      case 'email':
        return 'Receive notifications via email';
      case 'eventReminders':
        return 'Get reminded about upcoming events';
      case 'rsvpUpdates':
        return 'Notifications about RSVP changes';
      case 'newEvents':
        return 'When new events are created nearby';
      case 'systemUpdates':
        return 'App updates and important announcements';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.loadingContainer}>
          <FontAwesome5 name="spinner" size={24} color="#3b82f6" />
          <Text style={styles.loadingText}>Loading preferences...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <FontAwesome5 name="arrow-left" size={16} color="#ffffff" />
        </Pressable>
        <Text style={styles.title}>Notification Settings</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notification Channels</Text>
          <Text style={styles.sectionDescription}>
            Choose how you want to receive notifications
          </Text>
        </View>

        <View style={styles.preferencesList}>
          {Object.entries(preferences).map(([key, value]) => (
            <View key={key} style={styles.preferenceItem}>
              <View style={styles.preferenceInfo}>
                <View style={styles.iconContainer}>
                  <FontAwesome5 
                    name={getIconForType(key) as any} 
                    size={16} 
                    color="#3b82f6" 
                  />
                </View>
                <View style={styles.preferenceText}>
                  <Text style={styles.preferenceTitle}>
                    {getTitleForType(key)}
                  </Text>
                  <Text style={styles.preferenceDescription}>
                    {getDescriptionForType(key)}
                  </Text>
                </View>
              </View>
              <Switch
                value={value}
                onValueChange={(newValue) => updatePreference(key as keyof NotificationPreferences, newValue)}
                trackColor={{ false: '#3f3f46', true: '#3b82f6' }}
                thumbColor={value ? '#ffffff' : '#71717a'}
                ios_backgroundColor="#3f3f46"
              />
            </View>
          ))}
        </View>

        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <FontAwesome5 name="info-circle" size={20} color="#3b82f6" />
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>About Notifications</Text>
              <Text style={styles.infoText}>
                You can customize which notifications you receive. Disabling certain types may affect your experience with the app.
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.actionsSection}>
          <Pressable 
            style={styles.actionButton}
            onPress={() => {
              // Reset to default preferences
              const defaultPrefs = {
                pushEnabled: true,
                emailEnabled: true,
                eventReminders: true,
                rsvpUpdates: true,
                newEvents: true,
                systemUpdates: true,
              };
              setPreferences(defaultPrefs);
              notificationService.updateNotificationPreferences(defaultPrefs);
            }}
          >
            <Text style={styles.actionButtonText}>Reset to Default</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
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
    borderRadius: 20,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#71717a',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#71717a',
  },
  preferencesList: {
    paddingHorizontal: 20,
  },
  preferenceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#27272a',
    borderRadius: 12,
    marginBottom: 12,
  },
  preferenceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  preferenceText: {
    flex: 1,
  },
  preferenceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  preferenceDescription: {
    fontSize: 14,
    color: '#71717a',
    lineHeight: 20,
  },
  infoSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  infoCard: {
    flexDirection: 'row',
    padding: 16,
    backgroundColor: '#1e293b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  infoContent: {
    flex: 1,
    marginLeft: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
  },
  actionsSection: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    backgroundColor: '#374151',
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ffffff',
  },
});
