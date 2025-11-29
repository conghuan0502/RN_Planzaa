import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import AuthStack from './AuthStack';
import AppStack from './AppStack';
import { FontAwesome5 } from '@expo/vector-icons';

/**
 * RootNavigator - Main navigation component implementing Flow Separation
 *
 * Navigation Architecture:
 * ┌─────────────────────────────────────────────┐
 * │         RootNavigator (This file)           │
 * │   Decides which flow to show based on auth  │
 * └──────────────┬──────────────────────────────┘
 *                │
 *        ┌───────┴────────┐
 *        │                │
 *        ▼                ▼
 * ┌──────────────┐ ┌──────────────┐
 * │  AuthStack   │ │   AppStack   │
 * │ (Not logged) │ │  (Logged in) │
 * └──────────────┘ └──────────────┘
 *        │                │
 *        │                ├─── (tabs) - Home, Create, Profile
 *        │                └─── (app) - Event Detail, Notifications, etc.
 *        │
 *        ├─── index - Welcome Screen
 *        └─── (auth) - Login, Signup, Forgot Password, etc.
 */
export default function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuth();
  const [showTimeout, setShowTimeout] = useState(false);

  // Show timeout message if loading takes longer than 18 seconds
  useEffect(() => {
    if (isLoading) {
      const timer = setTimeout(() => {
        console.warn('⚠️ RootNavigator: Loading timeout - showing fallback UI');
        setShowTimeout(true);
      }, 18000);

      return () => {
        clearTimeout(timer);
        setShowTimeout(false);
      };
    }
  }, [isLoading]);

  // Show loading spinner while checking authentication state
  if (isLoading) {
    console.log('🔄 RootNavigator: Loading authentication state...');

    if (showTimeout) {
      // Show timeout error after 12 seconds
      return (
        <View style={styles.container}>
          <FontAwesome5 name="exclamation-circle" size={64} color="#ef4444" />
          <Text style={styles.errorTitle}>Connection Issue</Text>
          <Text style={styles.errorText}>
            Unable to connect to the server. Please check your internet connection and try again.
          </Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => {
              // Reset the timeout state to retry
              setShowTimeout(false);
              console.log('🔄 RootNavigator: User requested retry, resetting timeout');
            }}
          >
            <FontAwesome5 name="redo" size={16} color="#ffffff" style={{ marginRight: 8 }} />
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#ffffff" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  // Render appropriate stack based on authentication state
  if (isAuthenticated) {
    console.log('✅ RootNavigator: User authenticated, rendering AppStack');
    return <AppStack />;
  } else {
    console.log('🔓 RootNavigator: User not authenticated, rendering AuthStack');
    return <AuthStack />;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#18181b',
    padding: 20,
  },
  loadingText: {
    color: '#a1a1aa',
    fontSize: 16,
    marginTop: 16,
  },
  errorTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '700',
    marginTop: 24,
    marginBottom: 12,
  },
  errorText: {
    color: '#a1a1aa',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
