import React from 'react';
import { Stack } from 'expo-router';

/**
 * AuthStack - Navigation stack for unauthenticated users
 * Contains login, signup, and forgot password screens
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
      <Stack.Screen
        name="(auth)/login"
        options={{
          title: 'Login',
        }}
      />
      <Stack.Screen
        name="(auth)/signup"
        options={{
          title: 'Sign Up',
        }}
      />
      <Stack.Screen
        name="(auth)/forgot-password"
        options={{
          title: 'Forgot Password',
        }}
      />
    </Stack>
  );
}
