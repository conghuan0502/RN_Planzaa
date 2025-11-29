import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useSpotifyAuth } from '../../hooks';

interface SpotifyLoginButtonProps {
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export function SpotifyLoginButton({ onSuccess, onError }: SpotifyLoginButtonProps) {
  const { 
    isAuthenticated, 
    isLoading, 
    error, 
    loginWithSpotify, 
    logoutFromSpotify,
    clearError,
    clearTokensAndRefresh
  } = useSpotifyAuth();

  const handlePress = async () => {
    if (isAuthenticated) {
      await logoutFromSpotify();
    } else {
      try {
        await loginWithSpotify();
        onSuccess?.();
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Authentication failed';
        onError?.(errorMessage);
      }
    }
  };

  // Clear error when component unmounts or when user dismisses it
  React.useEffect(() => {
    return () => clearError();
  }, [clearError]);

  const buttonText = isAuthenticated ? 'Disconnect Spotify' : 'Connect Spotify for Playlists';
  const buttonColor = isAuthenticated ? '#ef4444' : '#1DB954';

  const handleReset = async () => {
    await clearTokensAndRefresh();
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.button, { backgroundColor: buttonColor }]}
        onPress={handlePress}
        disabled={isLoading}
        activeOpacity={0.8}
      >
        {isLoading ? (
          <ActivityIndicator color="#ffffff" size="small" />
        ) : (
          <Text style={styles.buttonText}>{buttonText}</Text>
        )}
      </TouchableOpacity>
      
      {error && (
        <Text style={styles.errorText} onPress={clearError}>
          {error} (tap to dismiss)
        </Text>
      )}
      
      {/* Debug button - remove in production */}
      <TouchableOpacity
        style={[styles.button, { backgroundColor: '#6b7280', marginTop: 10 }]}
        onPress={handleReset}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>Reset Spotify Auth</Text>
      </TouchableOpacity>
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 200,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 16,
  },
});
