import React from 'react';
import { Stack } from 'expo-router';

/**
 * AppStack - Navigation stack for authenticated users
 * Handles main app navigation including:
 * - (tabs): Bottom tab navigation (Home, Create, Profile)
 * - (app): Additional authenticated screens (Event Details, Notifications, Settings, etc.)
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
      {/* Main Tab Navigation (Home, Create, Profile) */}
      <Stack.Screen
        name="(tabs)"
        options={{
          headerShown: false,
        }}
      />

      {/* Additional App Screens (Event Detail, Notifications, etc.) */}
      <Stack.Screen
        name="(app)"
        options={{
          headerShown: false,
        }}
      />
    </Stack>
  );
}
