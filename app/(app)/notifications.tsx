import React, { useState, useCallback } from 'react';
import { StyleSheet, Text, View, ScrollView, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useNotifications, Notification } from '../../contexts/NotificationContext';

export default function NotificationsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Simulate API call to refresh notifications
      await new Promise(resolve => setTimeout(resolve, 1000));
      // In a real app, you would fetch notifications from your API
    } finally {
      setRefreshing(false);
    }
  }, []);

  const handleNotificationPress = useCallback((notification: Notification) => {
    // Mark as read
    markAsRead(notification.id);
    
    // Navigate based on notification type
    if (notification.eventId) {
      router.push({
        pathname: '/(app)/event-detail',
        params: { eventId: notification.eventId }
      });
    } else if (notification.actionUrl) {
      // Handle custom action URLs
      router.push(notification.actionUrl as any);
    }
  }, [markAsRead]);

  const formatTimestamp = useCallback((timestamp: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - timestamp.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays < 7) return `${diffInDays}d ago`;
    return timestamp.toLocaleDateString();
  }, []);

  const getNotificationIcon = (type: Notification['type']) => {
    switch (type) {
      case 'event':
        return { name: 'calendar-plus', color: '#3b82f6' };
      case 'rsvp':
        return { name: 'check-circle', color: '#10b981' };
      case 'reminder':
        return { name: 'bell', color: '#f59e0b' };
      case 'system':
        return { name: 'info-circle', color: '#8b5cf6' };
      default:
        return { name: 'bell', color: '#71717a' };
    }
  };

  const getNotificationBackground = (type: Notification['type']) => {
    switch (type) {
      case 'event':
        return '#1e3a8a';
      case 'rsvp':
        return '#064e3b';
      case 'reminder':
        return '#78350f';
      case 'system':
        return '#581c87';
      default:
        return '#374151';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <FontAwesome5 name="arrow-left" size={16} color="#ffffff" />
        </Pressable>
        <Text style={styles.title}>Notifications</Text>
        <View style={styles.headerActions}>
          {unreadCount > 0 && (
            <Pressable style={styles.markAllReadButton} onPress={markAllAsRead}>
              <Text style={styles.markAllReadText}>Mark all read</Text>
            </Pressable>
          )}
          <Pressable 
            style={styles.settingsButton} 
            onPress={() => router.push('/(app)/notification-settings')}
          >
            <FontAwesome5 name="cog" size={16} color="#71717a" />
          </Pressable>
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ffffff"
            colors={["#ffffff"]}
          />
        }
      >
        {notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome5 name="bell-slash" size={48} color="#71717a" />
            <Text style={styles.emptyStateTitle}>No Notifications</Text>
            <Text style={styles.emptyStateText}>
              You're all caught up! New notifications will appear here.
            </Text>
          </View>
        ) : (
          <View style={styles.notificationsList}>
            {notifications.map((notification) => {
              const icon = getNotificationIcon(notification.type);
              const bgColor = getNotificationBackground(notification.type);
              
              return (
                <Pressable
                  key={notification.id}
                  style={[
                    styles.notificationItem,
                    !notification.isRead && styles.unreadNotification
                  ]}
                  onPress={() => handleNotificationPress(notification)}
                >
                  <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
                    <FontAwesome5 name={icon.name as any} size={16} color="#ffffff" />
                  </View>
                  
                  <View style={styles.notificationContent}>
                    <View style={styles.notificationHeader}>
                      <Text style={[
                        styles.notificationTitle,
                        !notification.isRead && styles.unreadTitle
                      ]}>
                        {notification.title}
                      </Text>
                      <Text style={styles.timestamp}>
                        {formatTimestamp(notification.timestamp)}
                      </Text>
                    </View>
                    
                    <Text style={styles.notificationMessage}>
                      {notification.message}
                    </Text>
                    
                    {!notification.isRead && (
                      <View style={styles.unreadIndicator} />
                    )}
                  </View>
                  
                  <FontAwesome5 
                    name="chevron-right" 
                    size={12} 
                    color="#71717a" 
                    style={styles.chevron}
                  />
                </Pressable>
              );
            })}
          </View>
        )}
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
    justifyContent: 'space-between',
    alignItems: 'center',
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
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  markAllReadButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#3b82f6',
  },
  markAllReadText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  settingsButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#71717a',
    textAlign: 'center',
    lineHeight: 24,
  },
  notificationsList: {
    padding: 20,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 16,
    paddingHorizontal: 16,
    backgroundColor: '#27272a',
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  unreadNotification: {
    borderColor: '#3b82f6',
    backgroundColor: '#1e293b',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
    marginRight: 8,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    marginRight: 8,
  },
  unreadTitle: {
    fontWeight: '700',
  },
  timestamp: {
    fontSize: 12,
    color: '#71717a',
    fontWeight: '500',
  },
  notificationMessage: {
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
  },
  unreadIndicator: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#3b82f6',
  },
  chevron: {
    alignSelf: 'center',
    marginTop: 8,
  },
});
