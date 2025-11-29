import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useNotifications } from '../../contexts/NotificationContext';
import { fcmService } from '../../services/fcmService';
import { notificationHandler } from '../../services/notificationHandler';
import { firebaseService } from '../../config/firebase';
import DebugControl from '../common/DebugControl';
import { firebaseTestStyles as styles } from '../../styles/firebase';

const FCMTestComponent: React.FC = () => {
  const { isFCMInitialized, initializeFCM } = useNotifications();
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);

  useEffect(() => {
    checkFirebaseStatus();
    getCurrentToken();
  }, []);

  const checkFirebaseStatus = async () => {
    const ready = firebaseService.isFirebaseReady();
    setFirebaseReady(ready);
  };

  const getCurrentToken = async () => {
    try {
      const currentToken = fcmService.getCurrentToken();
      setToken(currentToken);
    } catch (error) {
      console.error('Error getting token:', error);
    }
  };

  const handleInitializeFCM = async () => {
    try {
      setLoading(true);
      const success = await initializeFCM();
      
      if (success) {
        Alert.alert('Success', 'FCM initialized successfully');
        await getCurrentToken();
      } else {
        Alert.alert('Error', 'Failed to initialize FCM');
      }
    } catch (error) {
      console.error('Error initializing FCM:', error);
      Alert.alert('Error', 'Failed to initialize FCM');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPermission = async () => {
    try {
      setLoading(true);
      const success = await notificationHandler.requestPermission(() => fcmService.requestPermission());
      
      if (success) {
        Alert.alert('Success', 'Notification permission granted');
      } else {
        Alert.alert('Error', 'Notification permission denied');
      }
    } catch (error) {
      console.error('Error requesting permission:', error);
      Alert.alert('Error', 'Failed to request permission');
    } finally {
      setLoading(false);
    }
  };

  const handleTestNotification = async () => {
    try {
      setLoading(true);
      await notificationHandler.testNotification();
    } catch (error) {
      console.error('Error testing notification:', error);
      Alert.alert('Error', 'Failed to test notification');
    } finally {
      setLoading(false);
    }
  };

  const handleRetryFailedTokens = async () => {
    try {
      setLoading(true);
      await fcmService.retryFailedTokenRegistrations();
      Alert.alert('Success', 'Retry completed');
    } catch (error) {
      console.error('Error retrying failed tokens:', error);
      Alert.alert('Error', 'Failed to retry token registrations');
    } finally {
      setLoading(false);
    }
  };

  const handleGetToken = async () => {
    try {
      setLoading(true);
      const newToken = await fcmService.getToken();
      setToken(newToken);
      
      if (newToken) {
        Alert.alert('Success', 'FCM token obtained successfully');
      } else {
        Alert.alert('Error', 'Failed to get FCM token');
      }
    } catch (error) {
      console.error('Error getting token:', error);
      Alert.alert('Error', 'Failed to get FCM token');
    } finally {
      setLoading(false);
    }
  };

  const TestButton: React.FC<{
    title: string;
    onPress: () => void;
    disabled?: boolean;
    color?: string;
  }> = ({ title, onPress, disabled = false, color = '#007AFF' }) => (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: color, opacity: disabled ? 0.6 : 1 }]}
      onPress={onPress}
      disabled={disabled || loading}
    >
      <Text style={styles.buttonText}>{title}</Text>
    </TouchableOpacity>
  );

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>FCM Test Component</Text>
      
      {/* Debug Control */}
      <DebugControl />
      
      {/* Status Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Status</Text>
        
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Firebase Ready:</Text>
          <Text style={[styles.statusValue, { color: firebaseReady ? '#4CAF50' : '#F44336' }]}>
            {firebaseReady ? 'Yes' : 'No'}
          </Text>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>FCM Initialized:</Text>
          <Text style={[styles.statusValue, { color: isFCMInitialized ? '#4CAF50' : '#F44336' }]}>
            {isFCMInitialized ? 'Yes' : 'No'}
          </Text>
        </View>
        
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>FCM Token:</Text>
          <Text style={[styles.statusValue, { color: token ? '#4CAF50' : '#F44336' }]}>
            {token ? 'Available' : 'Not Available'}
        </Text>
        </View>
      </View>

      {/* Token Display */}
      {token && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>FCM Token</Text>
          <Text style={styles.tokenText} numberOfLines={3}>
            {token}
          </Text>
        </View>
      )}

      {/* Test Buttons */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Test Actions</Text>
        
        <TestButton
          title="Initialize FCM"
          onPress={handleInitializeFCM}
          disabled={isFCMInitialized}
          color="#007AFF"
        />
        
        <TestButton
          title="Request Permission"
          onPress={handleRequestPermission}
          color="#FF9500"
        />
        
        <TestButton
          title="Get FCM Token"
          onPress={handleGetToken}
          color="#34C759"
        />
        
        <TestButton
          title="Test Notification"
          onPress={handleTestNotification}
          disabled={!isFCMInitialized}
          color="#AF52DE"
        />
        
        <TestButton
          title="Retry Failed Tokens"
          onPress={handleRetryFailedTokens}
          color="#FF6B6B"
        />
      </View>

      {/* Loading Indicator */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Processing...</Text>
        </View>
      )}

      {/* Instructions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Instructions</Text>
        <Text style={styles.instructionText}>
          1. First, initialize FCM
        </Text>
        <Text style={styles.instructionText}>
          2. Request notification permission
        </Text>
        <Text style={styles.instructionText}>
          3. Get FCM token
        </Text>
        <Text style={styles.instructionText}>
          4. Test notification to see if it works
          </Text>
      </View>
      </ScrollView>
  );
};

export default FCMTestComponent;