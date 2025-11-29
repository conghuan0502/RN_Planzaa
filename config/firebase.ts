// React Native Firebase configuration
import { getApp, getApps, initializeApp } from '@react-native-firebase/app';
import { getMessaging, getToken, onMessage, onTokenRefresh, requestPermission, AuthorizationStatus, onNotificationOpenedApp, getInitialNotification, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { Platform } from 'react-native';

// Firebase configuration from google-services.json
const firebaseConfig = {
  apiKey: "AIzaSyDeq3hgj08AhLI87wNUo0CedBxr8-S_J2E",
  authDomain: "planzaa-1bc8c.firebaseapp.com",
  projectId: "planzaa-1bc8c",
  storageBucket: "planzaa-1bc8c.firebasestorage.app",
  messagingSenderId: "1072560085055",
  appId: "1:1072560085055:android:b8faccfa6ab7838bcb008a"
};

// Initialize Firebase app with enhanced error handling
let app: any = null;
let isInitialized = false;

const initializeFirebase = () => {
  try {
    console.log('🔥 Firebase: Starting initialization...');
    
    // Check if Firebase is already initialized
    if (getApps().length > 0) {
      app = getApp();
      console.log('🔥 Firebase: Using existing app instance');
      isInitialized = true;
      return app;
    }
    
    // Initialize Firebase with explicit configuration
    app = initializeApp(firebaseConfig);
    console.log('🔥 Firebase: App initialized successfully');
    isInitialized = true;
    return app;
    
  } catch (error) {
    console.error('🔥 Firebase: Initialization error:', error);
    
    // Try to get existing app as fallback
    try {
      app = getApp();
      console.log('🔥 Firebase: Fallback to existing app successful');
      isInitialized = true;
      return app;
    } catch (fallbackError) {
      console.error('🔥 Firebase: Fallback failed:', fallbackError);
      isInitialized = false;
      return null;
    }
  }
};

// Initialize Firebase immediately
app = initializeFirebase();

// Enhanced Firebase service class
class FirebaseService {
  private static instance: FirebaseService;
  private app: any = null;
  private isReady = false;

  static getInstance(): FirebaseService {
    if (!FirebaseService.instance) {
      FirebaseService.instance = new FirebaseService();
    }
    return FirebaseService.instance;
  }

  constructor() {
    this.app = app;
    this.isReady = isInitialized;
  }

  getFirebaseApp() {
    return this.app;
  }

  isFirebaseReady(): boolean {
    return this.isReady && this.app !== null;
  }

  async waitForFirebase(): Promise<boolean> {
    if (this.isReady) {
      return true;
    }

    // Wait up to 10 seconds for Firebase to initialize
    const maxWaitTime = 10000;
    const checkInterval = 500;
    let waited = 0;

    while (waited < maxWaitTime && !this.isReady) {
      await new Promise(resolve => setTimeout(resolve, checkInterval));
      waited += checkInterval;
      
      // Check if Firebase is now ready
      try {
        this.app = getApp();
        this.isReady = true;
        console.log('🔥 Firebase: Ready after waiting', waited, 'ms');
        return true;
      } catch (error) {
        // Continue waiting
        console.log('🔥 Firebase: Still waiting for initialization...');
      }
    }

    console.error('🔥 Firebase: Timeout waiting for Firebase to initialize');
    return false;
  }

  async requestNotificationPermission(): Promise<boolean> {
    try {
      if (!this.isReady) {
        const ready = await this.waitForFirebase();
        if (!ready) {
          console.error('🔥 Firebase: Cannot request permission - Firebase not ready');
          return false;
        }
      }

      console.log('🔥 Firebase: Requesting notification permissions...');
      
      const messagingInstance = getMessaging();
      const authStatus = await requestPermission(messagingInstance);
      const isAuthorized = authStatus === AuthorizationStatus.AUTHORIZED;
      console.log('🔥 Firebase: Permission status:', authStatus, 'Authorized:', isAuthorized);
      return isAuthorized;
    } catch (error) {
      console.error('🔥 Firebase: Permission request failed:', error);
      return false;
    }
  }

  async getFCMToken(): Promise<string | null> {
    try {
      if (!this.isReady) {
        const ready = await this.waitForFirebase();
        if (!ready) {
          console.error('🔥 Firebase: Cannot get token - Firebase not ready');
          return null;
        }
      }

      const messagingInstance = getMessaging();
      const token = await getToken(messagingInstance);
      console.log('🔥 Firebase: FCM Token obtained:', token ? 'Yes' : 'No');
      return token;
    } catch (error) {
      console.error('🔥 Firebase: Failed to get FCM token:', error);
      return null;
    }
  }

  onTokenRefresh(callback: (token: string) => void) {
    const messagingInstance = getMessaging();
    return onTokenRefresh(messagingInstance, callback);
  }

  onMessage(callback: (message: any) => void) {
    const messagingInstance = getMessaging();
    return onMessage(messagingInstance, callback);
  }

  onNotificationOpenedApp(callback: (message: any) => void) {
    const messagingInstance = getMessaging();
    return onNotificationOpenedApp(messagingInstance, callback);
  }

  getInitialNotification() {
    const messagingInstance = getMessaging();
    return getInitialNotification(messagingInstance);
  }

  setBackgroundMessageHandler(handler: (message: any) => Promise<void>) {
    const messagingInstance = getMessaging();
    setBackgroundMessageHandler(messagingInstance, handler);
  }
}

export const firebaseService = FirebaseService.getInstance();
export default app;
