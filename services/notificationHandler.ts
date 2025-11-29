import { Alert, Linking } from 'react-native';
import { router } from 'expo-router';

export interface NotificationData {
  eventId?: string;
  eventTitle?: string;
  notificationType: 'event_created' | 'event_update' | 'event_cancelled' | 'event_reminder' | 'weather_alert' | 'settings' | 'profile' | 'manual' | 'local_reminder';
  timestamp?: string;
  customData?: string;
  actionUrl?: string;
}

export interface NotificationMessage {
  notification: {
    title: string;
    body: string;
    image?: string;
  };
  data: NotificationData;
}

class NotificationHandler {
  private static instance: NotificationHandler;

  static getInstance(): NotificationHandler {
    if (!NotificationHandler.instance) {
      NotificationHandler.instance = new NotificationHandler();
    }
    return NotificationHandler.instance;
  }

  constructor() {
    this.setupNotificationHandlers();
  }

  private setupNotificationHandlers(): void {
    console.log('🔔 NotificationHandler: Setting up handlers...');
  }

  handleForegroundNotification(remoteMessage: any): void {
    try {
      console.log('🔔 NotificationHandler: Processing foreground notification:', remoteMessage);
      
      const { notification, data } = remoteMessage;
      const { eventId, notificationType, eventTitle } = data || {};
      
      // Create contextual alert based on notification type
      let alertTitle = notification?.title || 'New Notification';
      let alertMessage = notification?.body || 'You have a new message';
      let actionText = 'View';
      
      // Customize alert based on notification type
      switch (notificationType) {
        case 'event_created':
          actionText = 'View Event';
          break;
        case 'event_update':
          actionText = 'View Updates';
          break;
        case 'event_cancelled':
          actionText = 'View Details';
          break;
        case 'event_reminder':
          actionText = 'View Event';
          break;
        case 'weather_alert':
          actionText = 'View Weather';
          break;
        case 'settings':
          actionText = 'Open Settings';
          break;
        default:
          actionText = 'View';
          break;
      }
      
      // Show in-app notification or custom UI
      Alert.alert(
        alertTitle,
        alertMessage,
        [
          {
            text: actionText,
            onPress: () => this.handleNotificationPress(remoteMessage)
          },
          { text: 'Dismiss', style: 'cancel' }
        ]
      );
    } catch (error) {
      console.error('🔔 NotificationHandler: Error handling foreground notification:', error);
    }
  }

  handleBackgroundMessage(remoteMessage: any): void {
    try {
      console.log('🔔 NotificationHandler: Processing background message:', remoteMessage);
      
      // Additional background processing
      // You can add specific background processing logic here:
      // - Update local storage
      // - Schedule local notifications
      // - Update app state
      // - Sync data with backend
      
    } catch (error) {
      console.error('🔔 NotificationHandler: Error handling background message:', error);
    }
  }

  handleNotificationPress(remoteMessage: any): void {
    try {
      // Navigate based on notification data
      const { eventId, notificationType, customData, eventTitle, actionUrl } = remoteMessage.data || {};
      
      console.log('🔔 NotificationHandler: Handling notification tap:', {
        eventId,
        notificationType,
        customData,
        eventTitle,
        actionUrl
      });
      
      // Handle different notification types with proper navigation
      switch (notificationType) {
        case 'event_update':
        case 'event_created':
        case 'event_cancelled':
          if (eventId) {
            this.navigateToEvent(eventId, eventTitle);
          }
          break;
          
        case 'event_reminder':
          if (eventId) {
            this.navigateToEvent(eventId, eventTitle);
          }
          break;
          
        case 'weather_alert':
          if (eventId) {
            this.navigateToEvent(eventId, eventTitle);
          }
          break;
          
        case 'settings':
          this.navigateToSettings();
          break;
          
        case 'profile':
          this.navigateToProfile();
          break;
          
        default:
          // Handle custom deep links
          if (actionUrl) {
            this.handleDeepLink(actionUrl);
          } else if (eventId) {
            this.navigateToEvent(eventId, eventTitle);
          }
          break;
      }
    } catch (error) {
      console.error('🔔 NotificationHandler: Error handling notification press:', error);
    }
  }

  private navigateToEvent(eventId: string, eventTitle?: string): void {
    try {
      console.log('🔔 NotificationHandler: Navigating to event:', eventId, eventTitle);
      
      // Use Expo Router for navigation
      router.push({
        pathname: '/event-detail',
        params: { 
          eventId,
          eventTitle: eventTitle || 'Event Details'
        }
      });
    } catch (error) {
      console.error('🔔 NotificationHandler: Error navigating to event:', error);
      // Fallback to home screen
      router.push('/');
    }
  }

  private navigateToSettings(): void {
    try {
      console.log('🔔 NotificationHandler: Navigating to settings');
      
      // Use Expo Router for navigation
      router.push('/notification-settings');
    } catch (error) {
      console.error('🔔 NotificationHandler: Error navigating to settings:', error);
      // Fallback to home screen
      router.push('/');
    }
  }

  private navigateToProfile(): void {
    try {
      console.log('🔔 NotificationHandler: Navigating to profile');
      
      // Use Expo Router for navigation
      router.push('/profile');
    } catch (error) {
      console.error('🔔 NotificationHandler: Error navigating to profile:', error);
      // Fallback to home screen
      router.push('/');
    }
  }

  private handleDeepLink(url: string): void {
    try {
      console.log('🔔 NotificationHandler: Handling deep link:', url);
      Linking.openURL(url);
    } catch (error) {
      console.error('🔔 NotificationHandler: Error handling deep link:', error);
    }
  }

  // Request notification permission
  async requestPermission(requestPermissionFn: () => Promise<boolean>): Promise<boolean> {
    try {
      return await requestPermissionFn();
    } catch (error) {
      console.error('🔔 NotificationHandler: Error requesting permission:', error);
      return false;
    }
  }

  // Test notification (for development)
  async testNotification(): Promise<void> {
    try {
      const testMessage = {
        notification: {
          title: 'Test Notification',
          body: 'This is a test notification from Planzaa'
        },
        data: {
          notificationType: 'manual',
          eventId: 'test-event',
          eventTitle: 'Test Event'
        }
      };

      this.handleForegroundNotification(testMessage);
    } catch (error) {
      console.error('🔔 NotificationHandler: Error testing notification:', error);
    }
  }
}

export const notificationHandler = NotificationHandler.getInstance();
