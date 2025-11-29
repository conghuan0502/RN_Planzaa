import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { AuthProvider } from '../contexts/AuthContext';
import { EventProvider } from '../contexts/EventContext';
import { NotificationProvider } from '../contexts/NotificationContext';
import RootNavigator from '../navigation/RootNavigator';
import { NotificationListener } from '../components/notifications';

/**
 * RootLayout - App entry point with providers
 * Wraps RootNavigator with all necessary context providers
 */
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.container}>
      <SafeAreaProvider>
        <AuthProvider>
          <EventProvider>
            <NotificationProvider>
              <StatusBar style="light" />
              <NotificationListener />
              <RootNavigator />
            </NotificationProvider>
          </EventProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
