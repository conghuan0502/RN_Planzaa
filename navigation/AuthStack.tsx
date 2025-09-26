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
        name="login"
        options={{
          title: 'Login',
        }}
      />
      <Stack.Screen
        name="signup"
        options={{
          title: 'Sign Up',
        }}
      />
      <Stack.Screen
        name="forgot-password"
        options={{
          title: 'Forgot Password',
        }}
      />
      <Stack.Screen
        name="connection-test"
        options={{
          title: 'Test Connection',
        }}
      />
      <Stack.Screen
        name="api-status"
        options={{
          title: 'API Status',
        }}
      />
    </Stack>
  );
}
