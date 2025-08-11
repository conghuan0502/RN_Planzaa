import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import AuthStack from './AuthStack';
import AppStack from './AppStack';

/**
 * RootNavigator - Main navigation component that decides which stack to show
 * Based on authentication state from AuthContext
 */
export default function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuth();

  // Show loading spinner while checking authentication state
  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#18181b' }}>
        <ActivityIndicator size="large" color="#ffffff" />
      </View>
    );
  }

  // Render appropriate stack based on authentication state
  return isAuthenticated ? <AppStack /> : <AuthStack />;
}
