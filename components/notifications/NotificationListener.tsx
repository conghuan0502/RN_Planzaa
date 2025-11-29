import { useEffect, useRef } from 'react';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { Subscription } from 'expo-notifications';

/**
 * NotificationListener - Handles notification interactions
 * This component sets up listeners for notification taps and responds
 * by navigating to the appropriate screen
 */
export default function NotificationListener() {
  const notificationListener = useRef<Subscription>();
  const responseListener = useRef<Subscription>();

  useEffect(() => {
    // Set up notification handler - this controls how notifications appear when app is in foreground
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });

    // This listener is fired whenever a notification is received while the app is foregrounded
    // This happens when the scheduled time is reached and notification fires
    notificationListener.current = Notifications.addNotificationReceivedListener(notification => {
      console.log('📬 Notification received:', notification.request.content.title);
    });

    // This listener is fired whenever a user taps on or interacts with a notification
    responseListener.current = Notifications.addNotificationResponseReceivedListener(response => {
      console.log('👆 Notification tapped:', response);

      const data = response.notification.request.content.data;
      const { eventId, eventTitle, notificationType } = data;

      // Navigate to event detail if eventId exists
      if (eventId) {
        console.log('🚀 Navigating to event:', eventId);
        router.push({
          pathname: '/(app)/event-detail',
          params: { eventId },
        });
      }
    });

    return () => {
      if (notificationListener.current) {
        notificationListener.current.remove();
      }
      if (responseListener.current) {
        responseListener.current.remove();
      }
    };
  }, []);

  return null; // This component doesn't render anything
}
