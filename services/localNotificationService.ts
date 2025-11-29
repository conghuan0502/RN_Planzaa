import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const REMINDERS_STORAGE_KEY = '@planzaa_event_reminders';

export interface EventReminder {
  eventId: string;
  eventTitle: string;
  eventStartDate: string;
  reminderTime: string; // ISO string
  notificationId: string;
  createdAt: string;
}

interface StoredReminders {
  [eventId: string]: EventReminder;
}

class LocalNotificationService {
  constructor() {
    // Note: We don't set up the notification handler here anymore
    // It's handled in NotificationListener component to avoid conflicts
  }

  /**
   * Request notification permissions from the user
   */
  async requestPermissions(): Promise<boolean> {
    try {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('❌ Notification permissions not granted');
        return false;
      }

      // Configure notification channel for Android
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('event-reminders', {
          name: 'Event Reminders',
          importance: Notifications.AndroidImportance.HIGH,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#3b82f6',
          sound: 'default',
        });
      }

      console.log('✅ Notification permissions granted');
      return true;
    } catch (error) {
      console.error('❌ Error requesting notification permissions:', error);
      return false;
    }
  }

  /**
   * Schedule a local notification for an event
   */
  async scheduleReminder(
    eventId: string,
    eventTitle: string,
    eventStartDate: Date,
    reminderTime: Date
  ): Promise<{ success: boolean; notificationId?: string; error?: string }> {
    try {
      // Check if reminder time is in the future
      const now = new Date();


      if (reminderTime <= now) {
        console.error('❌ Reminder time is in the past!');
        return {
          success: false,
          error: 'Reminder time must be in the future',
        };
      }

      // Additional check: ensure reminder is before event
      if (reminderTime >= eventStartDate) {
        console.error('❌ Reminder time is after event start!');
        return {
          success: false,
          error: 'Reminder must be before event starts',
        };
      }

      // Request permissions first
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        return {
          success: false,
          error: 'Notification permissions not granted',
        };
      }

      // Cancel existing reminder for this event if any
      await this.cancelReminder(eventId);

      // Calculate seconds until the reminder time
      const secondsUntilReminder = Math.floor((reminderTime.getTime() - now.getTime()) / 1000);

      // Use TimeIntervalNotificationTrigger with explicit type
      const trigger = {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: secondsUntilReminder,
        repeats: false,
      };

      const notificationId = await Notifications.scheduleNotificationAsync({
        content: {
          title: '🔔 Event Reminder',
          body: `${eventTitle} is coming up soon!`,
          data: {
            eventId,
            eventTitle,
            notificationType: 'event_reminder',
          },
        },
        trigger,
      });

      // Store reminder info
      const reminder: EventReminder = {
        eventId,
        eventTitle,
        eventStartDate: eventStartDate.toISOString(),
        reminderTime: reminderTime.toISOString(),
        notificationId,
        createdAt: new Date().toISOString(),
      };

      await this.saveReminder(reminder);

      return {
        success: true,
        notificationId,
      };
    } catch (error) {
      console.error('❌ Error scheduling reminder:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to schedule reminder',
      };
    }
  }

  /**
   * Cancel a reminder for a specific event
   */
  async cancelReminder(eventId: string): Promise<boolean> {
    try {
      const reminder = await this.getReminder(eventId);

      if (reminder) {
        // Cancel the scheduled notification
        await Notifications.cancelScheduledNotificationAsync(reminder.notificationId);

        // Remove from storage
        await this.removeReminder(eventId);

        console.log('✅ Reminder cancelled for event:', eventId);
        return true;
      }

      return false;
    } catch (error) {
      console.error('❌ Error cancelling reminder:', error);
      return false;
    }
  }

  /**
   * Get reminder for a specific event
   */
  async getReminder(eventId: string): Promise<EventReminder | null> {
    try {
      const reminders = await this.getAllReminders();
      return reminders[eventId] || null;
    } catch (error) {
      console.error('❌ Error getting reminder:', error);
      return null;
    }
  }

  /**
   * Get all stored reminders
   */
  async getAllReminders(): Promise<StoredReminders> {
    try {
      const remindersJson = await AsyncStorage.getItem(REMINDERS_STORAGE_KEY);
      if (!remindersJson) {
        return {};
      }
      return JSON.parse(remindersJson);
    } catch (error) {
      console.error('❌ Error getting all reminders:', error);
      return {};
    }
  }

  /**
   * Save a reminder to storage
   */
  private async saveReminder(reminder: EventReminder): Promise<void> {
    try {
      const reminders = await this.getAllReminders();
      reminders[reminder.eventId] = reminder;
      await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
    } catch (error) {
      console.error('❌ Error saving reminder:', error);
      throw error;
    }
  }

  /**
   * Remove a reminder from storage
   */
  private async removeReminder(eventId: string): Promise<void> {
    try {
      const reminders = await this.getAllReminders();
      delete reminders[eventId];
      await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
    } catch (error) {
      console.error('❌ Error removing reminder:', error);
      throw error;
    }
  }

  /**
   * Clean up expired reminders (reminders that have already passed)
   */
  async cleanupExpiredReminders(): Promise<void> {
    try {
      const reminders = await this.getAllReminders();
      const now = new Date();
      let hasChanges = false;

      for (const [eventId, reminder] of Object.entries(reminders)) {
        const reminderTime = new Date(reminder.reminderTime);
        if (reminderTime <= now) {
          // Remove expired reminder
          delete reminders[eventId];
          hasChanges = true;
          console.log('🧹 Cleaned up expired reminder for event:', eventId);
        }
      }

      if (hasChanges) {
        await AsyncStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(reminders));
      }
    } catch (error) {
      console.error('❌ Error cleaning up expired reminders:', error);
    }
  }

  /**
   * Get all scheduled notifications
   */
  async getAllScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    try {
      return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
      console.error('❌ Error getting scheduled notifications:', error);
      return [];
    }
  }

  /**
   * Cancel all scheduled notifications
   */
  async cancelAllReminders(): Promise<void> {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
      await AsyncStorage.removeItem(REMINDERS_STORAGE_KEY);
      console.log('✅ All reminders cancelled');
    } catch (error) {
      console.error('❌ Error cancelling all reminders:', error);
    }
  }

  /**
   * Calculate reminder time based on preset option
   */
  calculateReminderTime(eventStartDate: Date, minutesBefore: number): Date {
    const reminderTime = new Date(eventStartDate);
    reminderTime.setMinutes(reminderTime.getMinutes() - minutesBefore);
    return reminderTime;
  }

  /**
   * Check if reminder is set for an event
   */
  async hasReminder(eventId: string): Promise<boolean> {
    const reminder = await this.getReminder(eventId);
    return reminder !== null;
  }

  /**
   * Format reminder time for display
   */
  formatReminderTime(reminderTimeStr: string): string {
    const reminderTime = new Date(reminderTimeStr);
    const now = new Date();
    const diffMs = reminderTime.getTime() - now.getTime();
    const diffMinutes = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMinutes / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMinutes < 0) {
      return 'Expired';
    } else if (diffMinutes < 60) {
      return `in ${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''}`;
    } else if (diffHours < 24) {
      return `in ${diffHours} hour${diffHours !== 1 ? 's' : ''}`;
    } else if (diffDays < 7) {
      return `in ${diffDays} day${diffDays !== 1 ? 's' : ''}`;
    } else {
      return reminderTime.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      });
    }
  }
}

export const localNotificationService = new LocalNotificationService();
