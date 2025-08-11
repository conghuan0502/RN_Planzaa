import { router } from 'expo-router';

/**
 * Navigation Constants
 * Centralized place for route names and navigation-related constants
 */
export const ROUTES = {
  AUTH: {
    LOGIN: '/(auth)/login' as const,
    SIGNUP: '/(auth)/signup' as const,
    FORGOT_PASSWORD: '/(auth)/forgot-password' as const,
  },
  TABS: {
    HOME: '/(tabs)' as const,
    CREATE: '/(tabs)/create' as const,
    PROFILE: '/(tabs)/profile' as const,
  },
  APP: {
    USER_PROFILE: '/(app)/profile' as const,
  },
} as const;

/**
 * Navigation Utilities
 * Helper functions for common navigation tasks
 */
export const navigationActions = {
  // Auth actions
  navigateToLogin: () => router.push(ROUTES.AUTH.LOGIN),
  navigateToSignup: () => router.push(ROUTES.AUTH.SIGNUP),
  navigateToForgotPassword: () => router.push(ROUTES.AUTH.FORGOT_PASSWORD),

  // Tab actions
  navigateToHome: () => router.push(ROUTES.TABS.HOME),
  navigateToCreate: () => router.push(ROUTES.TABS.CREATE),
  navigateToProfile: () => router.push(ROUTES.TABS.PROFILE),

  // App actions
  navigateToUserProfile: (userId?: string) => {
    router.push({
      pathname: ROUTES.APP.USER_PROFILE,
      params: userId ? { userId } : undefined,
    });
  },

  // Special actions
  logout: () => {
    // Add any cleanup logic here
    router.replace(ROUTES.AUTH.LOGIN);
  },
};

/**
 * Deep Linking Configuration
 * Define how external URLs map to internal routes
 */
export const linking = {
  prefixes: ['planzaa://', 'https://planzaa.app'],
  config: {
    screens: {
      '/(auth)': {
        screens: {
          login: 'login',
          signup: 'signup',
          'forgot-password': 'forgot-password',
        },
      },
      '/(tabs)': {
        screens: {
          index: '',
          create: 'create',
          profile: 'profile',
        },
      },
      '/(app)': {
        screens: {
          profile: 'profile/:userId?',
        },
      },
    },
  },
};
