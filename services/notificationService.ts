import { Notification } from '../contexts/NotificationContext';

class NotificationService {
  private baseUrl = 'https://api.planzaa.com'; // Replace with your actual API URL

  async getNotifications(): Promise<Notification[]> {
    try {
      // In a real app, this would be an API call
      // const response = await fetch(`${this.baseUrl}/notifications`, {
      //   headers: {
      //     'Authorization': `Bearer ${token}`,
      //     'Content-Type': 'application/json',
      //   },
      // });
      // return await response.json();

      // For now, return mock data
      return [
        {
          id: '1',
          type: 'event',
          title: 'New Event Created',
          message: 'Sarah created "Weekend Beach Party" - check it out!',
          timestamp: new Date(Date.now() - 5 * 60 * 1000),
          isRead: false,
          eventId: 'event-1',
        },
        {
          id: '2',
          type: 'rsvp',
          title: 'RSVP Confirmed',
          message: 'You confirmed your attendance for "Tech Meetup 2024"',
          timestamp: new Date(Date.now() - 15 * 60 * 1000),
          isRead: false,
          eventId: 'event-2',
        },
        {
          id: '3',
          type: 'reminder',
          title: 'Event Reminder',
          message: 'Your event "Birthday Party" starts in 2 hours',
          timestamp: new Date(Date.now() - 30 * 60 * 1000),
          isRead: true,
          eventId: 'event-3',
        },
        {
          id: '4',
          type: 'system',
          title: 'Welcome to Planzaa!',
          message: 'Get started by creating your first event or exploring events near you.',
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          isRead: true,
        },
        {
          id: '5',
          type: 'event',
          title: 'Event Updated',
          message: 'The location for "Music Festival" has been updated',
          timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000),
          isRead: true,
          eventId: 'event-4',
        },
      ];
    } catch (error) {
      console.error('Error fetching notifications:', error);
      throw error;
    }
  }

  async markAsRead(notificationId: string): Promise<void> {
    try {
      // In a real app, this would be an API call
      // await fetch(`${this.baseUrl}/notifications/${notificationId}/read`, {
      //   method: 'PUT',
      //   headers: {
      //     'Authorization': `Bearer ${token}`,
      //     'Content-Type': 'application/json',
      //   },
      // });

      // For now, just simulate success
      console.log(`Marked notification ${notificationId} as read`);
    } catch (error) {
      console.error('Error marking notification as read:', error);
      throw error;
    }
  }

  async markAllAsRead(): Promise<void> {
    try {
      // In a real app, this would be an API call
      // await fetch(`${this.baseUrl}/notifications/read-all`, {
      //   method: 'PUT',
      //   headers: {
      //     'Authorization': `Bearer ${token}`,
      //     'Content-Type': 'application/json',
      //   },
      // });

      // For now, just simulate success
      console.log('Marked all notifications as read');
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      throw error;
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      // In a real app, this would be an API call
      // await fetch(`${this.baseUrl}/notifications/${notificationId}`, {
      //   method: 'DELETE',
      //   headers: {
      //     'Authorization': `Bearer ${token}`,
      //     'Content-Type': 'application/json',
      //   },
      // });

      // For now, just simulate success
      console.log(`Deleted notification ${notificationId}`);
    } catch (error) {
      console.error('Error deleting notification:', error);
      throw error;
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
      // const response = await fetch(`${this.baseUrl}/notification-preferences`, {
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
      // await fetch(`${this.baseUrl}/notification-preferences`, {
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
