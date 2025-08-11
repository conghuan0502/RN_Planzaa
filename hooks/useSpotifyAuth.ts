import { useState, useEffect, useCallback } from 'react';
import * as WebBrowser from 'expo-web-browser';
import { spotifyService } from '../services/spotify';
import { useAuth } from '../contexts/AuthContext';

interface SpotifyAuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  shouldShowPlaylists: boolean;
}

export function useSpotifyAuth() {
  const [authState, setAuthState] = useState<SpotifyAuthState>({
    isAuthenticated: false,
    isLoading: false,
    error: null,
    shouldShowPlaylists: false,
  });
  const { user, handleSpotifyCallback } = useAuth();

  // Check authentication status on mount and when user changes
  useEffect(() => {
    checkAuthStatus();
  }, [user]);

  const checkAuthStatus = useCallback(async () => {
    try {
      console.log('🔄 useSpotifyAuth: Starting auth status check...');
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      // Ensure tokens are hydrated from secure storage before checking
      await spotifyService.initialize();
      const isAuthenticated = spotifyService.isAuthenticated();
      console.log('🔄 useSpotifyAuth: Auth status check result:', { isAuthenticated });
      setAuthState(prev => ({ ...prev, isAuthenticated, isLoading: false }));
    } catch (error) {
      console.error('❌ useSpotifyAuth: Error checking auth status:', error);
      setAuthState(prev => ({ 
        ...prev, 
        isAuthenticated: false, 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      }));
    }
  }, []);

  const loginWithSpotify = useCallback(async () => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));

      // Get the Spotify authorization URL
      const authUrl = await spotifyService.getAuthUrl();
      
      // Open the authorization URL in a web browser
      // Use the SAME URI that Spotify is sending to us
      // In development, we'll use a more generic approach
      const returnUrl = __DEV__ ? 'exp://localhost:8081/--/spotify-callback' : 'planzaa://spotify-callback';
      console.log('🔄 Using return URL:', returnUrl);
      console.log('📝 Make sure this exact URI is in your Spotify Dashboard Redirect URIs');
      console.log('🔍 This should match the redirect URI sent to Spotify');
      console.log('🔧 Note: Using localhost for development to avoid IP-specific issues');
      console.log('🌐 Opening auth URL in browser...');
      
      const result = await WebBrowser.openAuthSessionAsync(
        authUrl,
        returnUrl
      );
      
      console.log('🔍 WebBrowser result:', {
        type: result.type,
        url: (result as any).url,
        errorCode: (result as any).errorCode,
        errorMessage: (result as any).errorMessage
      });
      
      // Additional debugging for the redirect flow
      if (result.type === 'success') {
        console.log('✅ WebBrowser success - processing callback manually...');
        console.log('🔍 Success URL:', (result as any).url);
        
        // Since deep linking isn't working in development, let's process the callback manually
        const successUrl = (result as any).url;
        if (successUrl && successUrl.includes('code=')) {
          console.log('🎯 Processing callback manually from WebBrowser result...');
          
          // Extract code and state from the URL
          const url = new URL(successUrl);
          const code = url.searchParams.get('code');
          const state = url.searchParams.get('state');
          
          if (code && state) {
            console.log('✅ Extracted code and state, processing callback...');
            try {
              await handleSpotifyCallback(code, state);
              console.log('✅ Manual callback processing successful!');
              // Refresh auth status to reflect the new tokens
              await checkAuthStatus();
              // Set flag to show playlists after successful authentication
              setAuthState(prev => ({ ...prev, shouldShowPlaylists: true }));
            } catch (error) {
              console.error('❌ Manual callback processing failed:', error);
              setAuthState(prev => ({ 
                ...prev, 
                error: error instanceof Error ? error.message : 'Callback processing failed' 
              }));
            }
          } else {
            console.error('❌ Could not extract code or state from URL');
          }
        } else {
          console.log('⚠️ Success URL does not contain authorization code');
        }
      } else if (result.type === 'cancel') {
        console.log('❌ WebBrowser cancelled by user');
      } else {
        console.log('❌ WebBrowser failed or error occurred');
      }

      if (result.type === 'success') {
        // The callback has been processed manually above
        setAuthState(prev => ({ ...prev, isLoading: false }));
      } else if (result.type === 'cancel') {
        setAuthState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: 'Authentication was cancelled' 
        }));
      } else {
        setAuthState(prev => ({ 
          ...prev, 
          isLoading: false, 
          error: 'Authentication failed' 
        }));
      }
    } catch (error) {
      setAuthState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Authentication failed' 
      }));
    }
  }, []);

  const logoutFromSpotify = useCallback(async () => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      
      await spotifyService.logout();
      
      setAuthState(prev => ({ 
        ...prev, 
        isAuthenticated: false, 
        isLoading: false 
      }));
    } catch (error) {
      setAuthState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Logout failed' 
      }));
    }
  }, []);

  const refreshAuthStatus = useCallback(async () => {
    await checkAuthStatus();
  }, [checkAuthStatus]);

  const clearError = useCallback(() => {
    setAuthState(prev => ({ ...prev, error: null }));
  }, []);

  const clearTokensAndRefresh = useCallback(async () => {
    try {
      setAuthState(prev => ({ ...prev, isLoading: true, error: null }));
      await spotifyService.clearAllTokens();
      await checkAuthStatus();
    } catch (error) {
      setAuthState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: error instanceof Error ? error.message : 'Failed to clear tokens' 
      }));
    }
  }, [checkAuthStatus]);

  return {
    // State
    isAuthenticated: authState.isAuthenticated,
    isLoading: authState.isLoading,
    error: authState.error,
    shouldShowPlaylists: authState.shouldShowPlaylists,
    
    // Actions
    loginWithSpotify,
    logoutFromSpotify,
    refreshAuthStatus,
    clearError,
    clearTokensAndRefresh,
    
    // Utility
    checkAuthStatus,
  };
}
