import React, { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { fcmService, NotificationSettings } from '../services/fcmService';
import { notificationService } from '../services/notificationService';
import { useAuth } from './AuthContext';

export interface Notification {
  id: string;
  type: 'event' | 'rsvp' | 'reminder' | 'system';
  title: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
  eventId?: string;
  actionUrl?: string;
}

interface NotificationContextType {
  notifications: Notification[];
  unreadCount: number;
  notificationSettings: NotificationSettings | null;
  isFCMInitialized: boolean;
  isLoading: boolean;
  error: string | null;
  hasMore: boolean;
  totalCount: number;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'isRead'>) => void;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearNotifications: () => void;
  removeNotification: (notificationId: string) => Promise<void>;
  loadNotifications: (refresh?: boolean) => Promise<void>;
  loadMoreNotifications: () => Promise<void>;
  updateNotificationSettings: (settings: Partial<NotificationSettings>) => Promise<boolean>;
  refreshNotificationSettings: () => Promise<void>;
  initializeFCM: () => Promise<boolean>;
  clearError: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const currentPageRef = useRef(1);

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings | null>(null);
  const [isFCMInitialized, setIsFCMInitialized] = useState(false);
  const isLoadingRef = useRef(false);

  const unreadCount = useMemo(() => {
    return notifications.filter(notification => !notification.isRead).length;
  }, [notifications]);

  const loadNotifications = useCallback(async (refresh: boolean = false) => {
    // Prevent multiple simultaneous calls
    if (isLoadingRef.current) {
      console.log('🔗 Load notifications already in progress, skipping...');
      return;
    }

    try {
      isLoadingRef.current = true;
      setIsLoading(true);
      setError(null);
      
      if (refresh) {
        currentPageRef.current = 1;
        setNotifications([]);
      }
      
      const page = refresh ? 1 : currentPageRef.current;
      console.log(`🔗 Loading notifications - page: ${page}, refresh: ${refresh}`);
      
      const fetchedNotifications = await notificationService.getNotifications({
        page,
        limit: 20,
      });
      
      if (refresh) {
        setNotifications(fetchedNotifications);
      } else {
        setNotifications(prev => [...prev, ...fetchedNotifications]);
      }
      
      currentPageRef.current = page + 1;
      setHasMore(fetchedNotifications.length === 20); // Assuming 20 is the page size
      
      console.log(`✅ Loaded ${fetchedNotifications.length} notifications`);
    } catch (error: any) {
      console.error('❌ Error loading notifications:', error);
      setError(error.message || 'Failed to load notifications');
      // Keep existing notifications on error
    } finally {
      isLoadingRef.current = false;
      setIsLoading(false);
    }
  }, []); // Empty dependency array to prevent recreation

  const loadMoreNotifications = useCallback(async () => {
    if (!hasMore || isLoading || isLoadingRef.current) {
      console.log('🔗 Load more skipped - hasMore:', hasMore, 'isLoading:', isLoading, 'isLoadingRef:', isLoadingRef.current);
      return;
    }
    console.log('🔗 Loading more notifications...');
    await loadNotifications(false);
  }, [hasMore, isLoading, loadNotifications]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const addNotification = useCallback((notificationData: Omit<Notification, 'id' | 'timestamp' | 'isRead'>) => {
    const newNotification: Notification = {
      ...notificationData,
      id: Date.now().toString(),
      timestamp: new Date(),
      isRead: false,
    };

    setNotifications(prev => [newNotification, ...prev]);
  }, []);

  const markAsRead = useCallback(async (notificationId: string) => {
    try {
      await notificationService.markAsRead(notificationId);
      setNotifications(prev => 
        prev.map(notification => 
          notification.id === notificationId 
            ? { ...notification, isRead: true }
            : notification
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => 
        prev.map(notification => ({ ...notification, isRead: true }))
      );
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const removeNotification = useCallback(async (notificationId: string) => {
    try {
      await notificationService.deleteNotification(notificationId);
      setNotifications(prev => 
        prev.filter(notification => notification.id !== notificationId)
      );
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  }, []);

  const updateNotificationSettings = useCallback(async (settings: Partial<NotificationSettings>): Promise<boolean> => {
    try {
      const success = await fcmService.updateNotificationSettings(settings);
      if (success) {
        // Refresh settings after update
        await refreshNotificationSettings();
      }
      return success;
    } catch (error) {
      console.error('Error updating notification settings:', error);
      return false;
    }
  }, []);

  const refreshNotificationSettings = useCallback(async (): Promise<void> => {
    try {
      const settings = await fcmService.getNotificationSettings();
      setNotificationSettings(settings);
    } catch (error) {
      console.error('Error fetching notification settings:', error);
    }
  }, []);

  const initializeFCM = useCallback(async (): Promise<boolean> => {
    try {
      const success = await fcmService.initialize();
      setIsFCMInitialized(success);
      if (success) {
        // Load notification settings after FCM initialization
        await refreshNotificationSettings();
      }
      return success;
    } catch (error) {
      console.error('Error initializing FCM:', error);
      setIsFCMInitialized(false);
      return false;
    }
  }, [refreshNotificationSettings]);

  // Initialize FCM and load notifications only when authenticated
  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) {
      console.log('🔗 NotificationContext: Waiting for auth to complete...');
      return;
    }

    // Only initialize FCM and load notifications if user is authenticated
    if (isAuthenticated) {
      console.log('🔗 NotificationContext: User authenticated, initializing FCM and loading notifications...');
      initializeFCM();
      loadNotifications(true);
    } else {
      console.log('🔗 NotificationContext: User not authenticated, skipping notification load');
      setIsLoading(false);
      setNotifications([]);
    }
  }, [isAuthenticated, authLoading, initializeFCM, loadNotifications]);

  const value = useMemo(() => ({
    notifications,
    unreadCount,
    notificationSettings,
    isFCMInitialized,
    isLoading,
    error,
    hasMore,
    totalCount,
    addNotification,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    removeNotification,
    loadNotifications,
    loadMoreNotifications,
    updateNotificationSettings,
    refreshNotificationSettings,
    initializeFCM,
    clearError,
  }), [
    notifications, 
    unreadCount, 
    notificationSettings, 
    isFCMInitialized,
    isLoading,
    error,
    hasMore,
    totalCount,
    addNotification, 
    markAsRead, 
    markAllAsRead, 
    clearNotifications, 
    removeNotification,
    loadNotifications,
    loadMoreNotifications,
    updateNotificationSettings,
    refreshNotificationSettings,
    initializeFCM,
    clearError
  ]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationContext);
  if (context === undefined) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
}
