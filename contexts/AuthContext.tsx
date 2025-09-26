import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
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

  const isAuthenticated = !!user;

  useEffect(() => {
    // Check for existing user session on app start
    checkUserSession();
  }, []);

  const checkUserSession = async () => {
    try {
      // apiService now throws an error if it fails, which we catch here.
      const profile = await apiService.getProfile();
      const mappedUser: User = { 
        id: profile._id, 
        email: profile.email, 
        name: profile.name,
        dateOfBirth: profile.dateOfBirth,
        avatar: profile.avatar,
        createdEvents: profile.createdEvents,
        joinedEvents: profile.joinedEvents,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      };
      await SecureStore.setItemAsync('user', JSON.stringify(mappedUser));
      setUser(mappedUser);
    } catch (error) {
      // This will catch ApiError from getProfile (e.g., 401 Unauthorized)
      console.log('No active session found or session expired.');
      await signOut(); // Ensure clean state
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const { user: loggedInUser } = await apiService.login({ email, password });
      const mappedUser: User = { 
        id: loggedInUser._id, 
        email: loggedInUser.email, 
        name: loggedInUser.name,
        dateOfBirth: loggedInUser.dateOfBirth,
        avatar: loggedInUser.avatar,
        createdEvents: loggedInUser.createdEvents,
        joinedEvents: loggedInUser.joinedEvents,
        createdAt: loggedInUser.createdAt,
        updatedAt: loggedInUser.updatedAt
      };
      await SecureStore.setItemAsync('user', JSON.stringify(mappedUser));
      setUser(mappedUser);
    } catch (error) {
      console.error('Sign in error:', error);
      // Re-throw the error to be caught by the UI component
      if (error instanceof ApiError) {
        throw new Error(error.message);
      }
      throw new Error('An unknown error occurred during sign-in.');
    } finally {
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
      const mappedUser: User = { 
        id: signedUpUser._id, 
        email: signedUpUser.email, 
        name: signedUpUser.name,
        dateOfBirth: signedUpUser.dateOfBirth,
        avatar: signedUpUser.avatar,
        createdEvents: signedUpUser.createdEvents,
        joinedEvents: signedUpUser.joinedEvents,
        createdAt: signedUpUser.createdAt,
        updatedAt: signedUpUser.updatedAt
      };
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
      await SecureStore.deleteItemAsync('user');
      await apiService.logout();
      setUser(null);
    } catch (error) {
      console.error('Sign out error:', error);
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
      
      // Create or update the user in your system
      const userData: User = {
        id: spotifyUser.id,
        email: spotifyUser.email,
        name: spotifyUser.display_name,
      };
      
      // Store the user data
      console.log('🔄 AuthContext: Storing user data...');
      await SecureStore.setItemAsync('user', JSON.stringify(userData));
      setUser(userData);
      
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
      const mappedUser: User = { 
        id: profile._id, 
        email: profile.email, 
        name: profile.name,
        dateOfBirth: profile.dateOfBirth,
        avatar: profile.avatar,
        createdEvents: profile.createdEvents,
        joinedEvents: profile.joinedEvents,
        createdAt: profile.createdAt,
        updatedAt: profile.updatedAt
      };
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
