import React from 'react';
import { Stack } from 'expo-router';

/**
 * AuthStack - Navigation stack for unauthenticated users
 * Handles all authentication-related screens including welcome, login, signup, etc.
 */
export default function AuthStack() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#18181b' },
        animation: 'fade',
      }}
    >
      {/* Welcome/Landing Screen */}
      <Stack.Screen
        name="index"
        options={{
          headerShown: false,
        }}
      />

      {/* Auth Flow Screens (login, signup, forgot-password, etc.) */}
      <Stack.Screen
        name="(auth)"
        options={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      />
    </Stack>
  );
}
