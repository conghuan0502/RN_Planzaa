import { Stack } from 'expo-router';

/**
 * Layout for the (app) route group
 * This contains screens that are only accessible to authenticated users
 * and are outside of the main tab navigation
 */
export default function AppLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#18181b' },
        animation: 'fade',
      }}
    >
      <Stack.Screen
        name="event-config"
        options={{
          title: 'Event Configuration',
          presentation: 'modal',
        }}
      />
      <Stack.Screen
        name="event-detail"
        options={{
          title: 'Event Details',
        }}
      />
      <Stack.Screen
        name="fcm-test"
        options={{
          title: 'FCM Test',
        }}
      />
      <Stack.Screen
        name="firebase-debug"
        options={{
          title: 'Firebase Debug',
        }}
      />
      <Stack.Screen
        name="firebase-init-test"
        options={{
          title: 'Firebase Init Test',
        }}
      />
      <Stack.Screen
        name="firebase-test"
        options={{
          title: 'Firebase Test',
        }}
      />
      <Stack.Screen
        name="notification-settings"
        options={{
          title: 'Notification Settings',
        }}
      />
      <Stack.Screen
        name="notifications"
        options={{
          title: 'Notifications',
        }}
      />
      <Stack.Screen
        name="profile-update"
        options={{
          title: 'Update Profile',
        }}
      />
      <Stack.Screen
        name="profile"
        options={{
          title: 'Profile',
        }}
      />
    </Stack>
  );
}
