import messaging from '@react-native-firebase/messaging';
import { Alert, Platform, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { apiService } from './api';
import { firebaseService } from '../config/firebase';
import { notificationHandler } from './notificationHandler';

export interface NotificationSettings {
  pushNotifications: boolean;
  eventUpdates: boolean;
  eventReminders: boolean;
  weatherAlerts: boolean;
}

export interface NotificationPayload {
  notification: {
    title: string;
    body: string;
    image?: string;
  };
  data: {
    eventId?: string;
    eventTitle?: string;
    notificationType: 'event_created' | 'event_update' | 'event_cancelled' | 'event_reminder' | 'weather_alert' | 'settings' | 'profile' | 'manual';
    timestamp?: string;
    customData?: string;
    actionUrl?: string;
  };
  android?: {
    priority: 'high' | 'normal';
    notification: {
      sound: string;
      channelId: string;
    };
  };
  apns?: {
    payload: {
      aps: {
        sound: string;
        badge: number;
        category: string;
      };
    };
  };
}

export interface FCMTokenResponse {
  success: boolean;
  message: string;
}

export interface NotificationSettingsResponse {
  success: boolean;
  data: {
    user: {
      notificationSettings: NotificationSettings;
    };
  };
}

class FCMService {
  private token: string | null = null;
  private isInitialized = false;
  private unsubscribeForeground: (() => void) | null = null;
  private unsubscribeTokenRefresh: (() => void) | null = null;
  private unsubscribeNotificationOpened: (() => void) | null = null;
  private failedTokenAttempts: string[] = [];
  private maxRetryAttempts = 3;
  
  private async waitForAuthentication(maxWaitMs: number = 30000, intervalMs: number = 1000): Promise<boolean> {
    try {
      const start = Date.now();
      while (Date.now() - start < maxWaitMs) {
        if (apiService.isAuthenticated()) return true;
        await new Promise(resolve => setTimeout(resolve, intervalMs));
      }
      console.log('🔥 FCM: Authentication not available within wait window');
      return false;
    } catch (error) {
      console.error('🔥 FCM: Error while waiting for authentication:', error);
      return false;
    }
  }

  async initialize(): Promise<boolean> {
    try {
      console.log('🔥 FCM: Initializing Firebase Cloud Messaging...');
      
      // Wait for Firebase to be ready
      const firebaseReady = await firebaseService.waitForFirebase();
      if (!firebaseReady) {
        console.error('🔥 FCM: Firebase not ready after waiting');
        return false;
      }
      
      // Request permission first
      const hasPermission = await this.requestPermission();
      if (!hasPermission) {
        console.log('🔥 FCM: Notification permission denied');
        return false;
      }

      // Get FCM token
      await this.getToken();
      
      // Set up message handlers
      this.setupMessageHandlers();
      
      this.isInitialized = true;
      console.log('🔥 FCM: Initialization completed successfully');
      return true;
    } catch (error) {
      console.error('🔥 FCM: Initialization failed:', error);
      return false;
    }
  }

  async requestPermission(): Promise<boolean> {
    try {
      return await firebaseService.requestNotificationPermission();
    } catch (error) {
      console.error('🔥 FCM: Permission request failed:', error);
      return false;
    }
  }

  async getToken(): Promise<string | null> {
    try {
      this.token = await firebaseService.getFCMToken();
      console.log('🔥 FCM: Token obtained:', this.token ? 'Yes' : 'No');
      
      if (this.token) {
        // Store token locally
        await AsyncStorage.setItem('fcm_token', this.token);
        
        // Wait for user authentication before attempting registration
        const isAuthed = await this.waitForAuthentication();
        if (!isAuthed) {
          console.log('🔥 FCM: Skipping token registration until user authenticates');
        } else {
          // Send to backend with retry logic
          await this.sendTokenToBackendWithRetry(this.token);
        }
      }
      
      return this.token;
    } catch (error) {
      console.error('🔥 FCM: Failed to get token:', error);
      return null;
    }
  }

  private async sendTokenToBackendWithRetry(token: string): Promise<boolean> {
    const attemptKey = `${token}-${Date.now()}`;
    
    for (let attempt = 1; attempt <= this.maxRetryAttempts; attempt++) {
      console.log(`🔥 FCM: Token registration attempt ${attempt}/${this.maxRetryAttempts}`);
      
      const success = await this.sendTokenToBackend(token);
      
      if (success) {
        // Remove from failed attempts if it was there
        this.failedTokenAttempts = this.failedTokenAttempts.filter(t => t !== attemptKey);
        return true;
      }
      
      if (attempt < this.maxRetryAttempts) {
        const delay = Math.pow(2, attempt) * 1000; // Exponential backoff: 2s, 4s, 8s
        console.log(`🔥 FCM: Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        // Add to failed attempts for later retry
        this.failedTokenAttempts.push(attemptKey);
        console.error('🔥 FCM: All retry attempts failed for token registration');
      }
    }
    
    return false;
  }

  async sendTokenToBackend(token: string): Promise<boolean> {
    try {
      if (!apiService.isAuthenticated()) {
        console.log('🔥 FCM: No user token found, skipping FCM token registration');
        return false;
      }

      console.log('🔥 FCM: Sending token to backend...');
      const response = await apiService.registerFCMToken(token);

      // Log the full response structure for debugging
      console.log('🔥 FCM: API Response structure:', {
        hasResponse: !!response,
        responseKeys: response ? Object.keys(response) : 'No response',
        success: response?.success,
        message: response?.message
      });

      if (response && response.success) {
        console.log('🔥 FCM: Token registered successfully');
        return true;
      } else {
        const errorMessage = response?.message || 'Unknown error - no message provided';
        console.error('🔥 FCM: Failed to register token:', errorMessage);
        console.error('🔥 FCM: Full response:', response);
        return false;
      }
    } catch (error) {
      console.error('🔥 FCM: Error sending token to backend:', error);
      
      // Enhanced error logging
      if (error instanceof Error) {
        console.error('🔥 FCM: Error details:', {
          name: error.name,
          message: error.message,
          stack: error.stack
        });
      } else {
        console.error('🔥 FCM: Unknown error type:', typeof error, error);
      }
      
      return false;
    }
  }

  setupMessageHandlers(): void {
    console.log('🔥 FCM: Setting up message handlers...');
    
    // Handle foreground messages
    this.unsubscribeForeground = firebaseService.onMessage(async remoteMessage => {
      console.log('🔥 FCM: Foreground message received:', remoteMessage);
      this.handleForegroundMessage(remoteMessage);
    });

    // Handle background messages
    firebaseService.setBackgroundMessageHandler(async remoteMessage => {
      console.log('🔥 FCM: Background message received:', remoteMessage);
      this.handleBackgroundMessage(remoteMessage);
    });

    // Handle notification taps when app is in background
    this.unsubscribeNotificationOpened = firebaseService.onNotificationOpenedApp(remoteMessage => {
      console.log('🔥 FCM: Notification tapped (background):', remoteMessage);
      this.handleNotificationTap(remoteMessage);
    });

    // Handle notification taps when app is completely closed
    firebaseService.getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('🔥 FCM: Notification tapped (closed):', remoteMessage);
          this.handleNotificationTap(remoteMessage);
        }
      });

    // Handle token refresh
    this.unsubscribeTokenRefresh = firebaseService.onTokenRefresh(async (token) => {
      console.log('🔥 FCM: Token refreshed:', token);
      this.token = token;
      await AsyncStorage.setItem('fcm_token', token);
      
      // Wait for authentication before registering refreshed token
      const isAuthed = await this.waitForAuthentication();
      if (!isAuthed) {
        console.log('🔥 FCM: Skipping refreshed token registration until user authenticates');
        return;
      }
      await this.sendTokenToBackendWithRetry(token);
    });
  }

  handleForegroundMessage(remoteMessage: any): void {
    try {
      // Process the notification message with enhanced validation
      this.processNotificationMessage(remoteMessage);
      
      // Delegate to notification handler
      notificationHandler.handleForegroundNotification(remoteMessage);
    } catch (error) {
      this.logError('Foreground message handling', error, { remoteMessage });
    }
  }

  handleBackgroundMessage(remoteMessage: any): void {
    try {
      // Process the notification message with enhanced validation
      this.processNotificationMessage(remoteMessage);
      
      // Delegate to notification handler
      notificationHandler.handleBackgroundMessage(remoteMessage);
    } catch (error) {
      this.logError('Background message handling', error, { remoteMessage });
    }
  }

  handleNotificationTap(remoteMessage: any): void {
    try {
      // Delegate to notification handler
      notificationHandler.handleNotificationPress(remoteMessage);
    } catch (error) {
      this.logError('Notification tap handling', error, { remoteMessage });
    }
  }

  private navigateToEvent(eventId: string, eventTitle?: string): void {
    console.log('🔥 FCM: Navigating to event:', eventId, eventTitle);
    // Use Expo Router for navigation
    // This will be handled by the notification handler service
  }

  private navigateToSettings(): void {
    console.log('🔥 FCM: Navigating to settings');
    // Use Expo Router for navigation
    // This will be handled by the notification handler service
  }

  private navigateToProfile(): void {
    console.log('🔥 FCM: Navigating to profile');
    // Use Expo Router for navigation
    // This will be handled by the notification handler service
  }

  private handleDeepLink(url: string): void {
    console.log('🔥 FCM: Handling deep link:', url);
    try {
      Linking.openURL(url);
    } catch (error) {
      console.error('🔥 FCM: Failed to open deep link:', error);
    }
  }

  async updateNotificationSettings(settings: Partial<NotificationSettings>): Promise<boolean> {
    try {
      if (!apiService.isAuthenticated()) {
        console.log('🔥 FCM: No user token found, cannot update settings');
        return false;
      }

      console.log('🔥 FCM: Updating notification settings:', settings);
      const response = await apiService.updateNotificationSettings(settings);

      if (response.success) {
        console.log('🔥 FCM: Notification settings updated successfully');
        // Store settings locally as backup
        await AsyncStorage.setItem('notification_settings', JSON.stringify(response.data.user.notificationSettings));
        return true;
      } else {
        console.error('🔥 FCM: Failed to update settings: Unknown error');
        return false;
      }
    } catch (error) {
      console.error('🔥 FCM: Error updating notification settings:', error);
      
      // If API fails, store settings locally as fallback
      try {
        const fallbackSettings = {
          pushNotifications: true,
          eventUpdates: true,
          eventReminders: true,
          weatherAlerts: true,
          ...settings
        };
        await AsyncStorage.setItem('notification_settings', JSON.stringify(fallbackSettings));
        console.log('🔥 FCM: Settings stored locally as fallback');
        return true; // Return true since we stored locally
      } catch (storageError) {
        console.error('🔥 FCM: Failed to store settings locally:', storageError);
        return false;
      }
    }
  }

  async getNotificationSettings(): Promise<NotificationSettings | null> {
    try {
      if (!apiService.isAuthenticated()) {
        console.log('🔥 FCM: No user token found, cannot get settings');
        // Try to get from local storage as fallback
        try {
          const localSettings = await AsyncStorage.getItem('notification_settings');
          if (localSettings) {
            console.log('🔥 FCM: Using local notification settings');
            return JSON.parse(localSettings);
          }
        } catch (storageError) {
          console.error('🔥 FCM: Failed to read local settings:', storageError);
        }
        return null;
      }

      console.log('🔥 FCM: Fetching notification settings...');
      const response = await apiService.getNotificationSettings();
      
      if (response.success && response.data?.user?.notificationSettings) {
        console.log('🔥 FCM: Settings retrieved:', response.data.user.notificationSettings);
        // Store settings locally as backup
        await AsyncStorage.setItem('notification_settings', JSON.stringify(response.data.user.notificationSettings));
        return response.data.user.notificationSettings;
      }
      
      // If API doesn't return settings, try local storage
      try {
        const localSettings = await AsyncStorage.getItem('notification_settings');
        if (localSettings) {
          console.log('🔥 FCM: Using local notification settings as fallback');
          return JSON.parse(localSettings);
        }
      } catch (storageError) {
        console.error('🔥 FCM: Failed to read local settings:', storageError);
      }
      
      // Return default settings if nothing else works
      const defaultSettings: NotificationSettings = {
        pushNotifications: true,
        eventUpdates: true,
        eventReminders: true,
        weatherAlerts: true
      };
      console.log('🔥 FCM: Using default notification settings');
      return defaultSettings;
    } catch (error) {
      console.error('🔥 FCM: Error fetching notification settings:', error);
      
      // Try to get from local storage as fallback
      try {
        const localSettings = await AsyncStorage.getItem('notification_settings');
        if (localSettings) {
          console.log('🔥 FCM: Using local notification settings after error');
          return JSON.parse(localSettings);
        }
      } catch (storageError) {
        console.error('🔥 FCM: Failed to read local settings:', storageError);
      }
      
      // Return default settings if everything fails
      const defaultSettings: NotificationSettings = {
        pushNotifications: true,
        eventUpdates: true,
        eventReminders: true,
        weatherAlerts: true
      };
      console.log('🔥 FCM: Using default notification settings after error');
      return defaultSettings;
    }
  }

  getCurrentToken(): string | null {
    return this.token;
  }

  isServiceInitialized(): boolean {
    return this.isInitialized;
  }

  async retryFailedTokenRegistrations(): Promise<void> {
    if (this.failedTokenAttempts.length === 0) {
      console.log('🔥 FCM: No failed token registrations to retry');
      return;
    }

    console.log(`🔥 FCM: Retrying ${this.failedTokenAttempts.length} failed token registrations`);
    
    if (this.token) {
      await this.sendTokenToBackendWithRetry(this.token);
    }
  }

  destroy(): void {
    console.log('🔥 FCM: Destroying FCM service...');
    if (this.unsubscribeForeground) {
      this.unsubscribeForeground();
      this.unsubscribeForeground = null;
    }
    if (this.unsubscribeTokenRefresh) {
      this.unsubscribeTokenRefresh();
      this.unsubscribeTokenRefresh = null;
    }
    if (this.unsubscribeNotificationOpened) {
      this.unsubscribeNotificationOpened();
      this.unsubscribeNotificationOpened = null;
    }
    this.isInitialized = false;
  }

  // Enhanced error handling and logging
  private logError(operation: string, error: any, context?: any): void {
    const errorMessage = error?.message || error?.toString() || 'Unknown error';
    const errorCode = error?.code || 'UNKNOWN';
    
    console.error(`🔥 FCM: ${operation} failed:`, {
      error: errorMessage,
      code: errorCode,
      context,
      timestamp: new Date().toISOString()
    });
    
    // You can add error reporting service here (e.g., Sentry, Crashlytics)
    // Example: Sentry.captureException(error, { tags: { operation, context } });
  }

  private logSuccess(operation: string, data?: any): void {
    console.log(`🔥 FCM: ${operation} successful:`, {
      data,
      timestamp: new Date().toISOString()
    });
  }

  // Validate notification payload structure
  private validateNotificationPayload(payload: any): boolean {
    try {
      if (!payload || typeof payload !== 'object') {
        this.logError('Payload validation', new Error('Invalid payload structure'));
        return false;
      }

      if (!payload.notification || !payload.data) {
        this.logError('Payload validation', new Error('Missing required payload fields'));
        return false;
      }

      const { notification, data } = payload;
      
      if (!notification.title || !notification.body) {
        this.logError('Payload validation', new Error('Missing notification title or body'));
        return false;
      }

      if (!data.notificationType) {
        this.logError('Payload validation', new Error('Missing notification type'));
        return false;
      }

      return true;
    } catch (error) {
      this.logError('Payload validation', error);
      return false;
    }
  }

  // Enhanced message processing with validation
  private processNotificationMessage(remoteMessage: any): void {
    try {
      if (!this.validateNotificationPayload(remoteMessage)) {
        this.logError('Message processing', new Error('Invalid notification payload'));
        return;
      }

      const { notification, data } = remoteMessage;
      const { notificationType, eventId, eventTitle } = data;

      this.logSuccess('Message processing', {
        type: notificationType,
        eventId,
        eventTitle,
        title: notification.title
      });

      // Process based on notification type
      switch (notificationType) {
        case 'event_created':
          this.handleEventCreatedNotification(data);
          break;
        case 'event_update':
          this.handleEventUpdateNotification(data);
          break;
        case 'event_cancelled':
          this.handleEventCancelledNotification(data);
          break;
        case 'event_reminder':
          this.handleEventReminderNotification(data);
          break;
        case 'weather_alert':
          this.handleWeatherAlertNotification(data);
          break;
        default:
          this.logError('Message processing', new Error(`Unknown notification type: ${notificationType}`));
          break;
      }
    } catch (error) {
      this.logError('Message processing', error, { remoteMessage });
    }
  }

  // Specific notification type handlers
  private handleEventCreatedNotification(data: any): void {
    console.log('🔥 FCM: Processing event created notification:', data);
    // Add specific logic for event created notifications
  }

  private handleEventUpdateNotification(data: any): void {
    console.log('🔥 FCM: Processing event update notification:', data);
    // Add specific logic for event update notifications
  }

  private handleEventCancelledNotification(data: any): void {
    console.log('🔥 FCM: Processing event cancelled notification:', data);
    // Add specific logic for event cancelled notifications
  }

  private handleEventReminderNotification(data: any): void {
    console.log('🔥 FCM: Processing event reminder notification:', data);
    // Add specific logic for event reminder notifications
  }

  private handleWeatherAlertNotification(data: any): void {
    console.log('🔥 FCM: Processing weather alert notification:', data);
    // Add specific logic for weather alert notifications
  }
}

export const fcmService = new FCMService();
