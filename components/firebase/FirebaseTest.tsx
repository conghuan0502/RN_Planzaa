import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useFCM } from '../../hooks/useFCM';
import { fcmTestStyles as styles } from '../../styles/firebase';

export default function FirebaseTest() {
  const { isFCMInitialized, getCurrentToken, initializeFCM } = useFCM();
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isFCMInitialized) {
      const currentToken = getCurrentToken();
      setToken(currentToken);
    }
  }, [isFCMInitialized, getCurrentToken]);

  const handleTestFCM = async () => {
    setIsLoading(true);
    try {
      console.log('🧪 Testing FCM initialization...');
      const success = await initializeFCM();
      if (success) {
        const currentToken = getCurrentToken();
        setToken(currentToken);
        console.log('✅ FCM test successful, token:', currentToken);
      } else {
        console.log('❌ FCM test failed');
      }
    } catch (error) {
      console.error('❌ FCM Test Error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase FCM Test</Text>
      
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>FCM Status:</Text>
        <Text style={[
          styles.statusValue,
          { color: isFCMInitialized ? '#4CAF50' : '#F44336' }
        ]}>
          {isFCMInitialized ? 'Initialized' : 'Not Initialized'}
        </Text>
      </View>

      {token && (
        <View style={styles.tokenContainer}>
          <Text style={styles.tokenLabel}>FCM Token:</Text>
          <Text style={styles.tokenValue} numberOfLines={3}>
            {token}
          </Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.button, isLoading && styles.buttonDisabled]}
        onPress={handleTestFCM}
        disabled={isLoading}
      >
        <Text style={styles.buttonText}>
          {isLoading ? 'Testing...' : 'Test FCM Initialization'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

