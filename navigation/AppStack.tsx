import React from 'react';
import { Stack } from 'expo-router';

/**
 * AppStack - Navigation stack for authenticated users
 * Contains main app screens including tabs and profile
 */
export default function AppStack() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#18181b' },
        animation: 'fade',
      }}
    >
      <Stack.Screen
        name="(tabs)"
        options={{
          title: 'Home',
        }}
      />
      <Stack.Screen
        name="(app)/profile"
        options={{
          title: 'User Profile',
        }}
      />
      <Stack.Screen
        name="(app)/profile-update"
        options={{
          title: 'Update Profile',
        }}
      />
      <Stack.Screen
        name="(app)/event-detail"
        options={{
          title: 'Event Details',
        }}
      />
      <Stack.Screen
        name="(app)/event-config"
        options={{
          title: 'Event Configuration',
        }}
      />
      <Stack.Screen
        name="(app)/notifications"
        options={{
          title: 'Notifications',
        }}
      />
      <Stack.Screen
        name="(app)/notification-settings"
        options={{
          title: 'Notification Settings',
        }}
      />
    </Stack>
  );
}
