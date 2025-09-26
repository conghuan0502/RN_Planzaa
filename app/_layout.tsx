import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { useEffect } from 'react';
import { EventProvider } from '../contexts/EventContext';
import { AuthProvider } from '../contexts/AuthContext';
import { NotificationProvider } from '../contexts/NotificationContext';
import RootNavigator from '../navigation/RootNavigator';
import { spotifyService } from '../services/spotify';

export default function RootLayout() {
  useEffect(() => {
    // Initialize Spotify service on app start
    spotifyService.initialize().catch(console.error);
  }, []);

  return (
    <AuthProvider>
      <EventProvider>
        <NotificationProvider>
          <GestureHandlerRootView style={styles.container}>
            <SafeAreaProvider>
              <StatusBar style="light" />
              <RootNavigator />
            </SafeAreaProvider>
          </GestureHandlerRootView>
        </NotificationProvider>
      </EventProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
