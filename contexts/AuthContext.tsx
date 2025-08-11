import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import * as SecureStore from 'expo-secure-store';
import { spotifyService } from '../services/spotify';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  handleSpotifyCallback: (code: string, state: string) => Promise<void>;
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
      const userData = await SecureStore.getItemAsync('user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    } catch (error) {
      console.error('Error checking user session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      setIsLoading(true);
      // TODO: Implement actual API call for authentication
      // For now, simulate successful login
      const mockUser: User = {
        id: '1',
        email,
        name: 'User',
      };
      
      await SecureStore.setItemAsync('user', JSON.stringify(mockUser));
      setUser(mockUser);
    } catch (error) {
      console.error('Sign in error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signUp = async (email: string, password: string, name: string) => {
    try {
      setIsLoading(true);
      // TODO: Implement actual API call for registration
      // For now, simulate successful registration
      const mockUser: User = {
        id: '1',
        email,
        name,
      };
      
      await SecureStore.setItemAsync('user', JSON.stringify(mockUser));
      setUser(mockUser);
    } catch (error) {
      console.error('Sign up error:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = async () => {
    try {
      setIsLoading(true);
      await SecureStore.deleteItemAsync('user');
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

  const value: AuthContextType = {
    user,
    isAuthenticated,
    isLoading,
    signIn,
    signUp,
    signOut,
    forgotPassword,
    handleSpotifyCallback,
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
