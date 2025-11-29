import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { getApp, getApps } from '@react-native-firebase/app';
import messaging from '@react-native-firebase/messaging';
import { firebaseInitTestStyles as styles } from '../../styles/firebase';

export default function FirebaseInitTest() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isInitialized, setIsInitialized] = useState(false);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const testFirebaseInit = async () => {
    addLog('🧪 Testing Firebase initialization...');
    
    try {
      // Test 1: Check getApps()
      addLog('Test 1: Checking getApps()...');
      const apps = getApps();
      addLog(`Apps found: ${apps.length}`);
      
      if (apps.length > 0) {
        addLog(`App names: ${apps.map(app => app.name).join(', ')}`);
      }
      
      // Test 2: Try to get app
      addLog('Test 2: Trying to get app...');
      try {
        const app = getApp();
        addLog(`✅ App retrieved: ${app.name}`);
        setIsInitialized(true);
      } catch (error: any) {
        addLog(`❌ Failed to get app: ${error.message}`);
        setIsInitialized(false);
      }
      
      // Test 3: Check messaging
      addLog('Test 3: Checking messaging...');
      try {
        const messagingInstance = messaging();
        addLog(`✅ Messaging instance: ${messagingInstance ? 'Available' : 'Not available'}`);
      } catch (error: any) {
        addLog(`❌ Messaging error: ${error.message}`);
      }
      
    } catch (error: any) {
      addLog(`❌ Test failed: ${error.message}`);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  useEffect(() => {
    addLog('Firebase Init Test component loaded');
    testFirebaseInit();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase Initialization Test</Text>
      
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Firebase Status:</Text>
        <Text style={[
          styles.statusValue,
          { color: isInitialized ? '#4CAF50' : '#F44336' }
        ]}>
          {isInitialized ? 'Initialized' : 'Not Initialized'}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.testButton} onPress={testFirebaseInit}>
          <Text style={styles.buttonText}>Test Firebase</Text>
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.clearButton} onPress={clearLogs}>
          <Text style={styles.buttonText}>Clear Logs</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.logContainer}>
        {logs.map((log, index) => (
          <Text key={index} style={styles.logText}>
            {log}
          </Text>
        ))}
      </ScrollView>
    </View>
  );
}

