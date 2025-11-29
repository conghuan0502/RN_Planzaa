import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { Alert } from 'react-native';
import { spotifyService } from '../services/spotify';
import { apiService, ApiError, type User as ApiUser } from '../services/api';

interface User {
  id: string;
  email: string;
  name: string;
  dateOfBirth?: string;
  avatar?: {
    url: string;
    cloudinaryId: string;
  };
  createdEvents?: string[];
  joinedEvents?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string, dateOfBirth?: string, phoneNumber?: string) => Promise<void>;
  signOut: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  handleSpotifyCallback: (code: string, state: string) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCheckingSession, setIsCheckingSession] = useState(false);

  const isAuthenticated = !!user;


  useEffect(() => {
    // Check for existing user session on app start only
    console.log('🚀 AuthContext: Component mounted, checking session...');
    checkUserSession();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearSession = async () => {
    try {
      await SecureStore.deleteItemAsync('user');
      await apiService.logout();
      setUser(null);
    } catch (error) {
      console.error('Error clearing session:', error);
      // Even if clearing fails, ensure user is null
      setUser(null);
    }
  };

  const checkUserSession = async () => {
    // Prevent multiple simultaneous session checks
    if (isCheckingSession) {
      console.log('🔄 AuthContext: Session check already in progress, skipping...');
      return;
    }

    console.log('🔄 AuthContext: Starting session check...');
    setIsCheckingSession(true);

    // Safety timeout to prevent infinite loading (15 seconds for slow API)
    const safetyTimeout = setTimeout(() => {
      console.warn('⚠️ AuthContext: Session check taking too long (15s), forcing completion');
      console.warn('⚠️ This usually means the API server is slow or not responding');
      setUser(null);
      setIsLoading(false);
      setIsCheckingSession(false);
    }, 15000);

    try {
      // Check if there's a stored token first
      if (!apiService.isAuthenticated()) {
        console.log('ℹ️ AuthContext: No stored auth token, skipping session check');
        clearTimeout(safetyTimeout);
        setUser(null);
        setIsLoading(false);
        setIsCheckingSession(false);
        return;
      }

      // Try to load cached user data first for faster startup
      try {
        const cachedUserData = await SecureStore.getItemAsync('user');
        if (cachedUserData) {
          const cachedUser = JSON.parse(cachedUserData);
          console.log('📦 AuthContext: Found cached user data, loading immediately');
          setUser(cachedUser);
          // Continue with API verification in background
        }
      } catch (cacheError) {
        console.log('ℹ️ AuthContext: No cached user data');
      }

      // apiService now throws an error if it fails, which we catch here.
      console.log('🔄 AuthContext: Token found, verifying with API...');
      const profile = await apiService.getProfile();
      console.log('✅ AuthContext: Profile received from API');
      clearTimeout(safetyTimeout);

      const mappedUser: User = {
        id: profile._id || profile.id || (profile as any).userId,
        email: profile.email,
        name: profile.name,
        dateOfBirth: profile.dateOfBirth,
        avatar: profile.avatar,
        createdEvents: profile.createdEvents,
        joinedEvents: profile.joinedEvents,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      };
      console.log('✅ AuthContext: User authenticated:', mappedUser.email);
      await SecureStore.setItemAsync('user', JSON.stringify(mappedUser));
      setUser(mappedUser);
    } catch (error) {
      // This will catch ApiError from getProfile (e.g., 401 Unauthorized)
      console.log('ℹ️ AuthContext: Session validation failed or expired', error);
      clearTimeout(safetyTimeout);

      // If we have a cached user, keep them logged in (API might be slow/down)
      // Otherwise clear the session
      const cachedUserData = await SecureStore.getItemAsync('user');
      if (!cachedUserData) {
        await clearSession(); // Clear session without navigation
      } else {
        console.log('ℹ️ AuthContext: API unavailable but using cached session');
      }
    } finally {
      console.log('✅ AuthContext: Session check complete, setting isLoading to false');
      setIsLoading(false);
      setIsCheckingSession(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    console.log('🔄 AuthContext: signIn called, setting isLoading to true');
    setIsLoading(true);

    // Safety timeout to prevent infinite spinner
    const safetyTimeout = setTimeout(() => {
      console.warn('⚠️ AuthContext: Login taking longer than expected (15s), forcing isLoading to false');
      setIsLoading(false);
    }, 15000);

    try {
      console.log('🔄 AuthContext: Calling apiService.login...');
      const response = await apiService.login({ email, password });
      console.log('✅ AuthContext: Login API call successful, response received');
      clearTimeout(safetyTimeout);

      const loggedInUser = response.user;
      const mappedUser: User = {
        id: loggedInUser._id || loggedInUser.id || (loggedInUser as any).userId,
        email: loggedInUser.email,
        name: loggedInUser.name,
        dateOfBirth: loggedInUser.dateOfBirth,
        avatar: loggedInUser.avatar,
        createdEvents: loggedInUser.createdEvents,
        joinedEvents: loggedInUser.joinedEvents,
        createdAt: loggedInUser.createdAt,
        updatedAt: loggedInUser.updatedAt
      };
      console.log('✅ AuthContext: User mapped:', mappedUser.email);
      await SecureStore.setItemAsync('user', JSON.stringify(mappedUser));
      console.log('✅ AuthContext: User stored in SecureStore');
      setUser(mappedUser);
      console.log('✅ AuthContext: User state updated');
    } catch (error) {
      clearTimeout(safetyTimeout);
      console.error('❌ AuthContext: Sign in error:', error);
      console.error('❌ AuthContext: Error type:', typeof error);
      console.error('❌ AuthContext: Error name:', error instanceof Error ? error.name : 'unknown');
      console.error('❌ AuthContext: Error message:', error instanceof Error ? error.message : String(error));

      // Re-throw the error to be caught by the UI component
      if (error instanceof ApiError) {
        throw new Error(error.message);
      }
      throw new Error(error instanceof Error ? error.message : 'An unknown error occurred during sign-in.');
    } finally {
      console.log('✅ AuthContext: signIn finally block, setting isLoading to false');
      setIsLoading(false);
    }
  };

  const signUp = async (email: string, password: string, name: string, dateOfBirth?: string, phoneNumber?: string) => {
    setIsLoading(true);
    try {
      console.log('--- AuthContext: Attempting Sign Up ---');
      const { user: signedUpUser } = await apiService.register({
        email,
        password,
        name,
        dateOfBirth,
        phoneNumber
      });
      console.log('--- AuthContext: Sign Up successful ---');
      console.log('🔍 AuthContext: Signup response user:', JSON.stringify(signedUpUser, null, 2));
      console.log('🔍 AuthContext: signedUpUser._id =', signedUpUser._id);
      console.log('🔍 AuthContext: signedUpUser.id =', signedUpUser.id);

      const mappedUser: User = {
        id: signedUpUser._id || signedUpUser.id || (signedUpUser as any).userId,
        email: signedUpUser.email,
        name: signedUpUser.name,
        dateOfBirth: signedUpUser.dateOfBirth,
        avatar: signedUpUser.avatar,
        createdEvents: signedUpUser.createdEvents,
        joinedEvents: signedUpUser.joinedEvents,
        createdAt: signedUpUser.createdAt,
        updatedAt: signedUpUser.updatedAt
      };
      console.log('🔍 AuthContext: Mapped user after signup:', JSON.stringify(mappedUser, null, 2));
      await SecureStore.setItemAsync('user', JSON.stringify(mappedUser));
      setUser(mappedUser);
      console.log('--- AuthContext: User session created ---', mappedUser);
    } catch (error) {
      console.error('--- AuthContext: Sign Up Error ---', error);
      if (error instanceof ApiError) {
        throw new Error(error.message);
      }
      throw new Error('An unknown error occurred during sign-up.');
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setIsLoading(true);
      await clearSession();
      // Navigate to login screen after successful logout
      router.replace('/(auth)/login');
    } catch (error) {
      console.error('Sign out error:', error);
      // Even if logout fails, we should still navigate to auth
      router.replace('/(auth)/login');
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const forgotPassword = async (email: string) => {
    try {
      setIsLoading(true);
      // TODO: Implement actual API call for password reset
      // For now, simulate successful password reset request
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error('Forgot password error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSpotifyCallback = async (code: string, state: string) => {
    try {
      console.log('🔄 AuthContext: Starting Spotify callback processing...');
      setIsLoading(true);
      
      // Exchange the authorization code for access tokens
      console.log('🔄 AuthContext: Exchanging code for tokens...');
      const tokens = await spotifyService.exchangeCodeForTokens(code);
      console.log('✅ AuthContext: Tokens received:', {
        hasAccessToken: !!tokens.access_token,
        hasRefreshToken: !!tokens.refresh_token,
        expiresIn: tokens.expires_in
      });
      
      // Get the Spotify user profile
      console.log('🔄 AuthContext: Getting Spotify user profile...');
      const spotifyUser = await spotifyService.getCurrentUser();
      console.log('✅ AuthContext: User profile received:', {
        id: spotifyUser.id,
        email: spotifyUser.email,
        name: spotifyUser.display_name
      });
      
      // For playlist functionality, we should ALWAYS link Spotify to existing user
      // Never replace the current user account
      if (user) {
        console.log('🔄 AuthContext: Linking Spotify account to existing user...');
        console.log('🔄 AuthContext: Current user:', user.email);
        console.log('🔄 AuthContext: Spotify user:', spotifyUser.email);
        console.log('✅ AuthContext: Spotify account linked for playlist functionality');
        // TODO: Send Spotify user data to backend to link accounts
        // For now, just store the Spotify tokens for playlist access
        return;
      } else {
        console.log('⚠️ AuthContext: No existing user found!');
        console.log('⚠️ AuthContext: Spotify connection requires an existing account');
        console.log('⚠️ AuthContext: Please log in first, then connect Spotify');
        
        // Clear Spotify tokens since we can't link without a user
        await spotifyService.clearTokens();
        
        Alert.alert(
          'Login Required',
          'Please log in to your account first, then you can connect Spotify for playlist features.',
          [
            {
              text: 'OK',
              onPress: () => {
                console.log('🔄 AuthContext: Redirecting to login...');
                router.replace('/(auth)/login');
              }
            }
          ]
        );
        return;
      }
      
      console.log('✅ AuthContext: Spotify authentication successful');
    } catch (error) {
      console.error('❌ AuthContext: Spotify callback error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshUser = async () => {
    try {
      const profile = await apiService.getProfile();
      console.log('🔍 AuthContext: Refresh user - profile:', JSON.stringify(profile, null, 2));
      const mappedUser: User = {
        id: profile._id || profile.id || (profile as any).userId,
        email: profile.email,
        name: profile.name,
        dateOfBirth: profile.dateOfBirth,
        avatar: profile.avatar,
        createdEvents: profile.createdEvents,
        joinedEvents: profile.joinedEvents,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      };
      console.log('🔍 AuthContext: Refreshed user:', JSON.stringify(mappedUser, null, 2));
      await SecureStore.setItemAsync('user', JSON.stringify(mappedUser));
      setUser(mappedUser);
    } catch (error) {
      console.error('Failed to refresh user:', error);
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    signIn,
    signUp,
    signOut,
    forgotPassword,
    handleSpotifyCallback,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
