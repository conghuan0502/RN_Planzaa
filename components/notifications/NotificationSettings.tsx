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
import { NotificationSettings } from '../../services/fcmService';
import { notificationSettingsStyles as styles } from '../../styles/notifications';

interface NotificationSettingsProps {
  onClose?: () => void;
}

export default function NotificationSettingsComponent({ onClose }: NotificationSettingsProps) {
  const {
    notificationSettings,
    isFCMInitialized,
    updateNotificationSettings,
    refreshNotificationSettings,
    initializeFCM,
  } = useNotifications();

  const [localSettings, setLocalSettings] = useState<NotificationSettings>({
    pushNotifications: true,
    eventUpdates: true,
    eventReminders: true,
    weatherAlerts: true,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (notificationSettings) {
      setLocalSettings(notificationSettings);
    }
  }, [notificationSettings]);

  useEffect(() => {
    // Refresh settings when component mounts
    refreshNotificationSettings();
  }, [refreshNotificationSettings]);

  const handleSettingChange = async (key: keyof NotificationSettings, value: boolean) => {
    setIsSaving(true);
    
    try {
      const newSettings = { ...localSettings, [key]: value };
      setLocalSettings(newSettings);
      
      const success = await updateNotificationSettings({ [key]: value });
      
      if (!success) {
        // Revert the change if the update failed
        setLocalSettings(prev => ({ ...prev, [key]: !value }));
        Alert.alert(
          'Error',
          'Failed to update notification settings. Please try again.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error updating notification settings:', error);
      // Revert the change
      setLocalSettings(prev => ({ ...prev, [key]: !value }));
      Alert.alert(
        'Error',
        'Failed to update notification settings. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleReinitializeFCM = async () => {
    setIsLoading(true);
    try {
      const success = await initializeFCM();
      if (success) {
        Alert.alert(
          'Success',
          'Push notifications have been reinitialized successfully.',
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert(
          'Error',
          'Failed to initialize push notifications. Please check your permissions and try again.',
          [{ text: 'OK' }]
        );
      }
    } catch (error) {
      console.error('Error reinitializing FCM:', error);
      Alert.alert(
        'Error',
        'Failed to initialize push notifications. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsLoading(false);
    }
  };

  const renderSettingRow = (
    title: string,
    description: string,
    key: keyof NotificationSettings,
    disabled: boolean = false
  ) => (
    <View style={styles.settingRow}>
      <View style={styles.settingContent}>
        <Text style={[styles.settingTitle, disabled && styles.disabledText]}>
          {title}
        </Text>
        <Text style={[styles.settingDescription, disabled && styles.disabledText]}>
          {description}
        </Text>
      </View>
      <Switch
        value={localSettings[key]}
        onValueChange={(value) => handleSettingChange(key, value)}
        disabled={disabled || isSaving}
        trackColor={{ false: '#E5E5E5', true: '#007AFF' }}
        thumbColor={localSettings[key] ? '#FFFFFF' : '#FFFFFF'}
      />
    </View>
  );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Notification Settings</Text>
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Text style={styles.closeButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.statusContainer}>
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Push Notifications Status:</Text>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: isFCMInitialized ? '#4CAF50' : '#F44336' }
          ]}>
            <Text style={styles.statusText}>
              {isFCMInitialized ? 'Active' : 'Inactive'}
            </Text>
          </View>
        </View>
        
        {!isFCMInitialized && (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleReinitializeFCM}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.retryButtonText}>Reinitialize</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.settingsContainer}>
        {renderSettingRow(
          'Push Notifications',
          'Master switch for all push notifications',
          'pushNotifications'
        )}
        
        {renderSettingRow(
          'Event Updates',
          'Notifications when events are created, updated, or cancelled',
          'eventUpdates',
          !localSettings.pushNotifications
        )}
        
        {renderSettingRow(
          'Event Reminders',
          'Scheduled notifications before events start',
          'eventReminders',
          !localSettings.pushNotifications
        )}
        
        {renderSettingRow(
          'Weather Alerts',
          'Weather-related notifications for events',
          'weatherAlerts',
          !localSettings.pushNotifications
        )}
      </View>

      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>About Notifications</Text>
        <Text style={styles.infoText}>
          • Push notifications help you stay updated about your events
        </Text>
        <Text style={styles.infoText}>
          • You can customize which types of notifications you receive
        </Text>
        <Text style={styles.infoText}>
          • Disabling push notifications will prevent all notification types
        </Text>
        <Text style={styles.infoText}>
          • You can change these settings at any time
        </Text>
      </View>
    </ScrollView>
  );
}

