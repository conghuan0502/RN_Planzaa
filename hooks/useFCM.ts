import { useNotifications } from '../contexts/NotificationContext';
import { fcmService } from '../services/fcmService';

export function useFCM() {
  const {
    notificationSettings,
    isFCMInitialized,
    updateNotificationSettings,
    refreshNotificationSettings,
    initializeFCM,
  } = useNotifications();

  return {
    // FCM Service methods
    getCurrentToken: () => fcmService.getCurrentToken(),
    isServiceInitialized: () => fcmService.isServiceInitialized(),
    
    // Context methods
    notificationSettings,
    isFCMInitialized,
    updateNotificationSettings,
    refreshNotificationSettings,
    initializeFCM,
  };
}
