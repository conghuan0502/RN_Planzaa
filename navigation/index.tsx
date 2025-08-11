import { router, usePathname, useSegments } from 'expo-router';
import { useEffect } from 'react';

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
} as const;

/**
 * Navigation Guards
 * Utility functions to protect routes based on authentication state
 */

// Helper to check if the user is in an authentication flow
const useIsInAuthGroup = () => {
  const segments = useSegments();
  return segments[0] === '(auth)';
};

// Hook to protect routes based on authentication state
export function useProtectedRoute(isSignedIn: boolean) {
  const segments = useSegments();
  const pathname = usePathname();

  useEffect(() => {
    const inAuthGroup = segments[0] === '(auth)';

    if (!isSignedIn && !inAuthGroup) {
      // Redirect to login if not signed in and trying to access protected routes
      router.replace(ROUTES.AUTH.LOGIN);
    } else if (isSignedIn && inAuthGroup) {
      // Redirect to home if signed in and trying to access auth routes
      router.replace(ROUTES.TABS.HOME);
    }
  }, [isSignedIn, segments]);
}

/**
 * Navigation Utilities
 * Helper functions for common navigation tasks
 */

// Navigation action creators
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
      pathname: ROUTES.TABS.PROFILE,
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

// Export a custom hook for navigation state
export const useNavigationState = () => {
  const pathname = usePathname();
  const segments = useSegments();

  return {
    currentRoute: pathname,
    isInAuthGroup: useIsInAuthGroup(),
    segments,
  };
};
