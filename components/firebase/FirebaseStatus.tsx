import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { getApp, getApps } from '@react-native-firebase/app';
import { firebaseStatusStyles as styles } from '../../styles/firebase';

export default function FirebaseStatus() {
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);
  const [statusMessage, setStatusMessage] = useState('Checking Firebase...');

  const checkFirebaseStatus = () => {
    try {
      const apps = getApps();
      if (apps.length > 0) {
        const app = getApp();
        setIsFirebaseReady(true);
        setStatusMessage(`Firebase Ready (${app.name})`);
      } else {
        setIsFirebaseReady(false);
        setStatusMessage('Firebase Not Initialized');
      }
    } catch (error) {
      setIsFirebaseReady(false);
      setStatusMessage('Firebase Error');
    }
  };

  useEffect(() => {
    checkFirebaseStatus();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <Text style={styles.label}>Firebase Status:</Text>
        <View style={[
          styles.statusIndicator,
          { backgroundColor: isFirebaseReady ? '#4CAF50' : '#F44336' }
        ]}>
          <Text style={styles.statusText}>
            {isFirebaseReady ? 'Ready' : 'Not Ready'}
          </Text>
        </View>
      </View>
      
      <Text style={styles.message}>{statusMessage}</Text>
      
      <TouchableOpacity style={styles.refreshButton} onPress={checkFirebaseStatus}>
        <Text style={styles.buttonText}>Refresh Status</Text>
      </TouchableOpacity>
    </View>
  );
}

