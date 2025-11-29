import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, Platform, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getPermissionSummary, requestCameraPermission, requestMediaPermission, requestCalendarPermission, requestNotificationPermission, openAppSettings } from '../../utils/permissions';

export default function AppPermissions() {
  const [cameraGranted, setCameraGranted] = useState<boolean>(true);
  const [mediaGranted, setMediaGranted] = useState<boolean>(true);
  const [calendarGranted, setCalendarGranted] = useState<boolean>(true);
  const [notificationGranted, setNotificationGranted] = useState<boolean>(true);

  useEffect(() => {
    const refreshPermissions = async () => {
      const summary = await getPermissionSummary();
      setCameraGranted(summary.cameraGranted);
      setMediaGranted(summary.mediaGranted);
      setCalendarGranted(summary.calendarGranted);
      setNotificationGranted(summary.notificationGranted);
    };
    refreshPermissions();
  }, []);

  const handleRequestMedia = async () => {
    const granted = await requestMediaPermission();
    setMediaGranted(granted);
  };

  const handleRequestCamera = async () => {
    const granted = await requestCameraPermission();
    setCameraGranted(granted);
  };

  const handleRequestCalendar = async () => {
    const granted = await requestCalendarPermission();
    setCalendarGranted(granted);
  };

  const handleRequestNotification = async () => {
    const granted = await requestNotificationPermission();
    setNotificationGranted(granted);
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <FontAwesome5 name="arrow-left" size={20} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>App Permissions</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Description */}
        <View style={styles.descriptionSection}>
          <Text style={styles.description}>
            Manage app permissions for notifications, calendar, camera, and media library access. These permissions help provide better functionality for the app.
          </Text>
        </View>

        {/* Permissions List */}
        <View style={styles.permissionsContainer}>
          {/* Notification Permission */}
          <View style={styles.permissionCard}>
            <View style={styles.permissionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: '#f59e0b20' }]}>
                <FontAwesome5 name="bell" size={20} color="#f59e0b" />
              </View>
              <View style={styles.permissionInfo}>
                <Text style={styles.permissionLabel}>Notifications</Text>
                <Text style={styles.permissionDescription}>Receive event reminders and updates</Text>
              </View>
            </View>
            <View style={styles.permissionActions}>
              <View style={[styles.statusBadge, notificationGranted ? styles.statusGrantedBg : styles.statusDeniedBg]}>
                <Text style={notificationGranted ? styles.statusGrantedText : styles.statusDeniedText}>
                  {notificationGranted ? 'Granted' : 'Denied'}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.actionButton, notificationGranted && styles.actionButtonDisabled]}
                onPress={handleRequestNotification}
                disabled={notificationGranted}
              >
                <Text style={styles.actionButtonText}>Request</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.settingsButton} onPress={openAppSettings}>
                <FontAwesome5 name="cog" size={16} color="#71717a" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Calendar Permission */}
          <View style={styles.permissionCard}>
            <View style={styles.permissionHeader}>
              <View style={[styles.iconContainer, { backgroundColor: '#3b82f620' }]}>
                <FontAwesome5 name="calendar-alt" size={20} color="#3b82f6" />
              </View>
              <View style={styles.permissionInfo}>
                <Text style={styles.permissionLabel}>Calendar</Text>
                <Text style={styles.permissionDescription}>Add events to your device calendar</Text>
              </View>
            </View>
            <View style={styles.permissionActions}>
              <View style={[styles.statusBadge, calendarGranted ? styles.statusGrantedBg : styles.statusDeniedBg]}>
                <Text style={calendarGranted ? styles.statusGrantedText : styles.statusDeniedText}>
                  {calendarGranted ? 'Granted' : 'Denied'}
                </Text>
              </View>
              <TouchableOpacity
                style={[styles.actionButton, calendarGranted && styles.actionButtonDisabled]}
                onPress={handleRequestCalendar}
                disabled={calendarGranted}
              >
                <Text style={styles.actionButtonText}>Request</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.settingsButton} onPress={openAppSettings}>
                <FontAwesome5 name="cog" size={16} color="#71717a" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Android-only permissions */}
          {Platform.OS === 'android' && (
            <>
              {/* Media Library Permission */}
              <View style={styles.permissionCard}>
                <View style={styles.permissionHeader}>
                  <View style={[styles.iconContainer, { backgroundColor: '#10b98120' }]}>
                    <FontAwesome5 name="images" size={20} color="#10b981" />
                  </View>
                  <View style={styles.permissionInfo}>
                    <Text style={styles.permissionLabel}>Media Library</Text>
                    <Text style={styles.permissionDescription}>Access device images for poster selection</Text>
                  </View>
                </View>
                <View style={styles.permissionActions}>
                  <View style={[styles.statusBadge, mediaGranted ? styles.statusGrantedBg : styles.statusDeniedBg]}>
                    <Text style={mediaGranted ? styles.statusGrantedText : styles.statusDeniedText}>
                      {mediaGranted ? 'Granted' : 'Denied'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.actionButton, mediaGranted && styles.actionButtonDisabled]}
                    onPress={handleRequestMedia}
                    disabled={mediaGranted}
                  >
                    <Text style={styles.actionButtonText}>Request</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.settingsButton} onPress={openAppSettings}>
                    <FontAwesome5 name="cog" size={16} color="#71717a" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Camera Permission */}
              <View style={styles.permissionCard}>
                <View style={styles.permissionHeader}>
                  <View style={[styles.iconContainer, { backgroundColor: '#f59e0b20' }]}>
                    <FontAwesome5 name="camera" size={20} color="#f59e0b" />
                  </View>
                  <View style={styles.permissionInfo}>
                    <Text style={styles.permissionLabel}>Camera</Text>
                    <Text style={styles.permissionDescription}>Take photos for event posters</Text>
                  </View>
                </View>
                <View style={styles.permissionActions}>
                  <View style={[styles.statusBadge, cameraGranted ? styles.statusGrantedBg : styles.statusDeniedBg]}>
                    <Text style={cameraGranted ? styles.statusGrantedText : styles.statusDeniedText}>
                      {cameraGranted ? 'Granted' : 'Denied'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.actionButton, cameraGranted && styles.actionButtonDisabled]}
                    onPress={handleRequestCamera}
                    disabled={cameraGranted}
                  >
                    <Text style={styles.actionButtonText}>Request</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.settingsButton} onPress={openAppSettings}>
                    <FontAwesome5 name="cog" size={16} color="#71717a" />
                  </TouchableOpacity>
                </View>
              </View>
            </>
          )}
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <FontAwesome5 name="info-circle" size={18} color="#3b82f6" />
            <Text style={styles.infoText}>
              Tap "Settings" to open system settings if a permission was previously denied.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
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
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  description: {
    fontSize: 15,
    color: '#a1a1aa',
    lineHeight: 22,
  },
  permissionsContainer: {
    paddingHorizontal: 20,
    gap: 16,
  },
  permissionCard: {
    backgroundColor: '#18181b',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#27272a',
    gap: 16,
  },
  permissionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permissionInfo: {
    flex: 1,
    gap: 4,
  },
  permissionLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
  permissionDescription: {
    fontSize: 14,
    color: '#71717a',
    lineHeight: 18,
  },
  permissionActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    flex: 1,
    alignItems: 'center',
  },
  statusGrantedBg: {
    backgroundColor: '#10b98120',
  },
  statusDeniedBg: {
    backgroundColor: '#ef444420',
  },
  statusGrantedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#10b981',
  },
  statusDeniedText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ef4444',
  },
  actionButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 10,
  },
  actionButtonDisabled: {
    opacity: 0.5,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  settingsButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#27272a',
    borderRadius: 10,
  },
  infoSection: {
    paddingHorizontal: 20,
    paddingVertical: 24,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#18181b',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3b82f630',
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
  },
});
