import { useState, useCallback } from 'react';
import { Alert } from 'react-native';
import { router } from 'expo-router';
import authService, { UserData, LoginCredentials } from '../services/authService';

interface AuthState {
  isLoading: boolean;
  error: string | null;
}

interface UseAuthReturn extends AuthState {
  signUp: (userData: UserData) => Promise<void>;
  signIn: (credentials: LoginCredentials) => Promise<void>;
  signOut: () => Promise<void>;
  clearError: () => void;
}

export function useAuth(): UseAuthReturn {
  const [state, setState] = useState<AuthState>({
    isLoading: false,
    error: null,
  });

  const setLoading = useCallback((loading: boolean) => {
    setState(prev => ({ ...prev, isLoading: loading }));
  }, []);

  const setError = useCallback((error: string | null) => {
    setState(prev => ({ ...prev, error }));
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, [setError]);

  const signUp = useCallback(async (userData: UserData) => {
    setLoading(true);
    setError(null);

    try {
      console.log('🔄 useAuth: Starting signup process...');
      await authService.register(userData);
      console.log('✅ useAuth: Signup successful, navigating to main app');
      router.replace('/(tabs)');
    } catch (error) {
      console.error('❌ useAuth: Signup failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred during sign-up.';
      setError(errorMessage);
      Alert.alert('Sign-up Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  const signIn = useCallback(async (credentials: LoginCredentials) => {
    setLoading(true);
    setError(null);

    try {
      console.log('🔄 useAuth: Starting signin process...');
      await authService.login(credentials);
      console.log('✅ useAuth: Signin successful, navigating to main app');
      router.replace('/(tabs)');
    } catch (error) {
      console.error('❌ useAuth: Signin failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred during sign-in.';
      setError(errorMessage);
      Alert.alert('Sign-in Failed', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [setLoading, setError]);

  const signOut = useCallback(async () => {
    setLoading(true);

    try {
      console.log('🔄 useAuth: Starting signout process...');
      await authService.logout();
      console.log('✅ useAuth: Signout successful, navigating to auth');
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('❌ useAuth: Signout failed:', error);
      // Even if logout fails, we should still navigate to auth
      router.replace('/(auth)/login');
    } finally {
      setLoading(false);
    }
  }, [setLoading]);

  return {
    ...state,
    signUp,
    signIn,
    signOut,
    clearError,
  };
}
