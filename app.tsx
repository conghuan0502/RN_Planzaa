import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { ExpoRoot } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { firebaseService } from './config/firebase';
import { notificationHandler } from './services/notificationHandler';

// Initialize Firebase early - this must be imported first
import './config/firebase';

// Keep the splash screen visible while we fetch resources
SplashScreen.preventAutoHideAsync();

// Register background message handler
firebaseService.setBackgroundMessageHandler(async remoteMessage => {
  console.log('🔥 FCM: Background message received:', remoteMessage);
  
  try {
    // Delegate to notification handler
    notificationHandler.handleBackgroundMessage(remoteMessage);
  } catch (error) {
    console.error('🔥 FCM: Error processing background message:', error);
  }
});

export default function App() {
  const colorScheme = useColorScheme();

  // Load custom fonts
  const [fontsLoaded, fontError] = useFonts({
    'SpaceMono-Regular': require('./assets/fonts/SpaceMono-Regular.ttf'),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      // Hide splash screen once fonts are loaded or if there's an error
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return <ExpoRoot context={require.context('./app')} />;
} 