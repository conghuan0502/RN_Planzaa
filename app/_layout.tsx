import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StyleSheet } from 'react-native';
import { EventProvider } from '../contexts/EventContext';
import { AuthProvider } from '../contexts/AuthContext';
import RootNavigator from '../navigation/RootNavigator';

export default function RootLayout() {
  return (
    <AuthProvider>
      <EventProvider>
        <GestureHandlerRootView style={styles.container}>
          <SafeAreaProvider>
            <StatusBar style="light" />
            <RootNavigator />
          </SafeAreaProvider>
        </GestureHandlerRootView>
      </EventProvider>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
