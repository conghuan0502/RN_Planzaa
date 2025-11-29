import { Notification } from '../contexts/NotificationContext';
import { apiService } from './api';
import { ApiNotification, NotificationType, NOTIFICATION_TYPE_MAP } from '../types/notification';

class NotificationService {
  async getNotifications(params?: { page?: number; limit?: number; unreadOnly?: boolean }): Promise<Notification[]> {
    try {
      // Check if user is authenticated before making API call
      if (!apiService.isAuthenticated()) {
        console.log('⚠️ NotificationService: User not authenticated, skipping API call');
        return [];
      }

      console.log('🔗 Fetching notifications from API with params:', params);
      const response = await apiService.getNotifications(params);

      // Transform API notifications to our local notification format
      const notifications: Notification[] = response.notifications.map((apiNotification: ApiNotification) => ({
        id: apiNotification.id,
        type: this.mapNotificationType(apiNotification.type),
        title: apiNotification.title,
        message: apiNotification.body,
        timestamp: new Date(apiNotification.createdAt),
        isRead: apiNotification.isRead,
        eventId: apiNotification.data?.eventId,
        actionUrl: apiNotification.data?.actionUrl,
      }));

      console.log(`✅ Fetched ${notifications.length} notifications from API`);
      return notifications;
    } catch (error) {
      console.error('❌ Error fetching notifications:', error);

      // Return empty array on error to prevent app crashes
      // In production, you might want to show cached notifications or an error state
      return [];
    }
  }

  private mapNotificationType(apiType: NotificationType): Notification['type'] {
    switch (apiType) {
      case 'event_created':
      case 'event_updated':
      case 'event_cancelled':
        return 'event';
      case 'event_reminder_24h':
      case 'event_reminder_2h':
      case 'event_reminder_30m':
        return 'reminder';
      case 'rsvp_confirmed':
      case 'rsvp_declined':
      case 'rsvp_maybe':
        return 'rsvp';
      case 'host_announcement':
      case 'weather_alert':
      case 'system':
      default:
        return 'system';
    }
  }

  // Helper method to get notification type info for UI
  getNotificationTypeInfo(apiType: NotificationType) {
    return NOTIFICATION_TYPE_MAP[apiType] || NOTIFICATION_TYPE_MAP.system;
  }

  async markAsRead(notificationId: string): Promise<void> {
    try {
      console.log(`🔗 Marking notification ${notificationId} as read...`);
      await apiService.markNotificationAsRead(notificationId);
      console.log(`✅ Notification ${notificationId} marked as read`);
    } catch (error) {
      console.error('❌ Error marking notification as read:', error);
      throw error;
    }
  }

  async markAllAsRead(): Promise<void> {
    try {
      console.log('🔗 Marking all notifications as read...');
      await apiService.markAllNotificationsAsRead();
      console.log('✅ All notifications marked as read');
    } catch (error) {
      console.error('❌ Error marking all notifications as read:', error);
      throw error;
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      console.log(`🔗 Deleting notification ${notificationId}...`);
      await apiService.deleteNotification(notificationId);
      console.log(`✅ Notification ${notificationId} deleted`);
    } catch (error) {
      console.error('❌ Error deleting notification:', error);
      throw error;
    }
  }

  async getNotificationStats(): Promise<{
    totalCount: number;
    unreadCount: number;
    readCount: number;
  }> {
    try {
      console.log('🔗 Fetching notification stats...');
      const stats = await apiService.getNotificationStats();
      console.log('✅ Notification stats fetched:', stats);
      return stats;
    } catch (error) {
      console.error('❌ Error fetching notification stats:', error);
      // Return default stats on error
      return {
        totalCount: 0,
        unreadCount: 0,
        readCount: 0,
      };
    }
  }

  async getNotificationPreferences(): Promise<{
    pushEnabled: boolean;
    emailEnabled: boolean;
    eventReminders: boolean;
    rsvpUpdates: boolean;
    newEvents: boolean;
    systemUpdates: boolean;
  }> {
    try {
      // In a real app, this would be an API call
      // const response = await fetch(`${this.getBaseUrl()}/notification-preferences`, {
      //   headers: {
      //     'Authorization': `Bearer ${token}`,
      //     'Content-Type': 'application/json',
      //   },
      // });
      // return await response.json();

      // For now, return default preferences
      return {
        pushEnabled: true,
        emailEnabled: true,
        eventReminders: true,
        rsvpUpdates: true,
        newEvents: true,
        systemUpdates: true,
      };
    } catch (error) {
      console.error('Error fetching notification preferences:', error);
      throw error;
    }
  }

  async updateNotificationPreferences(preferences: {
    pushEnabled?: boolean;
    emailEnabled?: boolean;
    eventReminders?: boolean;
    rsvpUpdates?: boolean;
    newEvents?: boolean;
    systemUpdates?: boolean;
  }): Promise<void> {
    try {
      // In a real app, this would be an API call
      // await fetch(`${this.getBaseUrl()}/notification-preferences`, {
      //   method: 'PUT',
      //   headers: {
      //     'Authorization': `Bearer ${token}`,
      //     'Content-Type': 'application/json',
      //   },
      //   body: JSON.stringify(preferences),
      // });

      // For now, just simulate success
      console.log('Updated notification preferences:', preferences);
    } catch (error) {
      console.error('Error updating notification preferences:', error);
      throw error;
    }
  }

  // Helper method to create notifications for different events
  createEventNotification(eventId: string, eventTitle: string, type: 'created' | 'updated' | 'reminder'): Omit<Notification, 'id' | 'timestamp' | 'isRead'> {
    switch (type) {
      case 'created':
        return {
          type: 'event',
          title: 'New Event Created',
          message: `A new event "${eventTitle}" has been created - check it out!`,
          eventId,
        };
      case 'updated':
        return {
          type: 'event',
          title: 'Event Updated',
          message: `The event "${eventTitle}" has been updated`,
          eventId,
        };
      case 'reminder':
        return {
          type: 'reminder',
          title: 'Event Reminder',
          message: `Your event "${eventTitle}" starts soon`,
          eventId,
        };
    }
  }

  createRSVPNotification(eventId: string, eventTitle: string, action: 'confirmed' | 'declined'): Omit<Notification, 'id' | 'timestamp' | 'isRead'> {
    return {
      type: 'rsvp',
      title: `RSVP ${action === 'confirmed' ? 'Confirmed' : 'Declined'}`,
      message: `You ${action} your attendance for "${eventTitle}"`,
      eventId,
    };
  }

  createSystemNotification(title: string, message: string, actionUrl?: string): Omit<Notification, 'id' | 'timestamp' | 'isRead'> {
    return {
      type: 'system',
      title,
      message,
      actionUrl,
    };
  }
}

export const notificationService = new NotificationService();
