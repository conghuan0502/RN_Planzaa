import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../contexts/AuthContext';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function SpotifyCallback() {
  console.log('🎯 SpotifyCallback: Component mounted!');
  const router = useRouter();
  const { handleSpotifyCallback } = useAuth();
  const params = useLocalSearchParams();

  useEffect(() => {
    const processCallback = async () => {
      try {
        console.log('🔄 SpotifyCallback: Processing callback...');
        console.log('🔄 SpotifyCallback: Params received:', params);
        console.log('🔄 SpotifyCallback: All params keys:', Object.keys(params));
        console.log('🔄 SpotifyCallback: Raw params count:', Object.keys(params).length);
        
        // Extract the authorization code from the callback URL
        const code = params.code as string;
        const state = params.state as string;
        const error = params.error as string;

        console.log('🔄 SpotifyCallback: Extracted values:', { 
          code: !!code, 
          state: !!state, 
          error,
          codeLength: code?.length || 0,
          stateLength: state?.length || 0
        });

        if (error) {
          console.error('❌ SpotifyCallback: Authentication error:', error);
          router.replace('/(auth)/login');
          return;
        }

        if (code && state) {
          console.log('✅ SpotifyCallback: Code and state found, processing...');
          console.log('🔑 Code preview:', code.substring(0, 10) + '...');
          console.log('🔑 State preview:', state.substring(0, 10) + '...');
          
          // Process the Spotify callback
          await handleSpotifyCallback(code, state);
          console.log('✅ SpotifyCallback: Successfully processed');
          
          // For playlist functionality, always navigate back to the main app
          // The user should remain logged in with their original account
          console.log('🔄 SpotifyCallback: Navigating back to main app...');
          router.replace('/(tabs)');
        } else {
          console.error('❌ SpotifyCallback: Missing authorization code or state');
          console.error('❌ Code present:', !!code);
          console.error('❌ State present:', !!state);
          router.replace('/(auth)/login');
        }
      } catch (error) {
        console.error('❌ SpotifyCallback: Error processing callback:', error);
        console.error('❌ Error details:', error);
        router.replace('/(auth)/login');
      }
    };

    processCallback();
  }, [params, handleSpotifyCallback, router]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <ActivityIndicator size="large" color="#1DB954" />
        <Text style={styles.text}>Connecting to Spotify...</Text>
        <Text style={styles.subtext}>Please wait while we complete your authentication</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  text: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 20,
    textAlign: 'center',
  },
  subtext: {
    fontSize: 14,
    color: '#a1a1aa',
    marginTop: 10,
    textAlign: 'center',
    lineHeight: 20,
  },
});
