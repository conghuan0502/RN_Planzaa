import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  ScrollView,
  Alert,
  ActivityIndicator,
  TouchableOpacity,
} from 'react-native';
import { useNotifications } from '../../contexts/NotificationContext';
import { notificationHandler } from '../../services/notificationHandler';
import { notificationSettingsComponentStyles as styles } from '../../styles/notifications';

const NotificationSettingsComponent: React.FC = () => {
  const {
    notificationSettings,
    isFCMInitialized,
    updateNotificationSettings,
    refreshNotificationSettings,
    initializeFCM,
  } = useNotifications();

  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    // Refresh settings when component mounts
    refreshNotificationSettings();
  }, [refreshNotificationSettings]);

  const handleSettingChange = async (key: keyof NonNullable<typeof notificationSettings>, value: boolean) => {
    if (!notificationSettings) return;

    const newSettings = { ...notificationSettings, [key]: value };
    
    try {
      setLoading(true);
      const success = await updateNotificationSettings(newSettings);
      
      if (!success) {
        Alert.alert('Error', 'Failed to update notification settings');
      }
    } catch (error) {
      console.error('Error updating notification settings:', error);
      Alert.alert('Error', 'Failed to update notification settings');
    } finally {
      setLoading(false);
    }
  };

  const handleInitializeFCM = async () => {
    try {
      setLoading(true);
      const success = await initializeFCM();
      
      if (success) {
        Alert.alert('Success', 'FCM initialized successfully');
      } else {
        Alert.alert('Error', 'Failed to initialize FCM');
      }
    } catch (error) {
      console.error('Error initializing FCM:', error);
      Alert.alert('Error', 'Failed to initialize FCM');
    } finally {
      setLoading(false);
    }
  };

  const handleTestNotification = async () => {
    try {
      setTesting(true);
      await notificationHandler.testNotification();
    } catch (error) {
      console.error('Error testing notification:', error);
      Alert.alert('Error', 'Failed to test notification');
    } finally {
      setTesting(false);
    }
  };

  const SettingRow: React.FC<{
    label: string;
    value: boolean;
    onValueChange: (value: boolean) => void;
    disabled?: boolean;
  }> = ({ label, value, onValueChange, disabled = false }) => (
    <View style={styles.settingRow}>
      <Text style={styles.settingLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        disabled={disabled || loading}
        trackColor={{ false: '#3f3f46', true: '#3b82f6' }}
        thumbColor={value ? '#ffffff' : '#a1a1aa'}
      />
    </View>
  );

  if (!notificationSettings) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading notification settings...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Notification Settings</Text>
      
      {/* FCM Status */}
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>FCM Status:</Text>
        <Text style={[styles.statusText, { color: isFCMInitialized ? '#4CAF50' : '#F44336' }]}>
          {isFCMInitialized ? 'Initialized' : 'Not Initialized'}
        </Text>
      </View>

      {/* Initialize FCM Button */}
      {!isFCMInitialized && (
        <TouchableOpacity
          style={styles.initButton}
          onPress={handleInitializeFCM}
          disabled={loading}
        >
          <Text style={styles.initButtonText}>
            {loading ? 'Initializing...' : 'Initialize FCM'}
          </Text>
        </TouchableOpacity>
      )}

      {/* Test Notification Button */}
      {isFCMInitialized && (
        <TouchableOpacity
          style={styles.testButton}
          onPress={handleTestNotification}
          disabled={testing}
        >
          <Text style={styles.testButtonText}>
            {testing ? 'Testing...' : 'Test Notification'}
          </Text>
        </TouchableOpacity>
      )}

      {/* Notification Settings */}
      <View style={styles.settingsContainer}>
        <Text style={styles.sectionTitle}>Notification Preferences</Text>
        
        <SettingRow
          label="Push Notifications"
          value={notificationSettings.pushNotifications}
          onValueChange={(value) => handleSettingChange('pushNotifications', value)}
        />

        <SettingRow
          label="Event Updates"
          value={notificationSettings.eventUpdates}
          onValueChange={(value) => handleSettingChange('eventUpdates', value)}
          disabled={!notificationSettings.pushNotifications}
        />

        <SettingRow
          label="Event Reminders"
          value={notificationSettings.eventReminders}
          onValueChange={(value) => handleSettingChange('eventReminders', value)}
          disabled={!notificationSettings.pushNotifications}
        />

        <SettingRow
          label="Weather Alerts"
          value={notificationSettings.weatherAlerts}
          onValueChange={(value) => handleSettingChange('weatherAlerts', value)}
          disabled={!notificationSettings.pushNotifications}
        />
      </View>

      {/* Info Section */}
      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>About Notifications</Text>
        <Text style={styles.infoText}>
          • Event Updates: Get notified when events you're interested in are modified
        </Text>
        <Text style={styles.infoText}>
          • Event Reminders: Receive reminders before events start (24h, 2h, 30m)
        </Text>
        <Text style={styles.infoText}>
          • Weather Alerts: Get weather updates for outdoor events
        </Text>
        <Text style={styles.infoText}>
          • Push Notifications must be enabled for other settings to work
        </Text>
      </View>
    </ScrollView>
  );
};

export default NotificationSettingsComponent;
