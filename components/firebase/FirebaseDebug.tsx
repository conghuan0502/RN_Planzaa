import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import messaging from '@react-native-firebase/messaging';
import { getApp } from '@react-native-firebase/app';

export default function FirebaseDebug() {
  const [logs, setLogs] = useState<string[]>([]);
  const [isFirebaseReady, setIsFirebaseReady] = useState(false);

  const addLog = (message: string) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, `[${timestamp}] ${message}`]);
  };

  const testFirebase = async () => {
    addLog('🧪 Starting Firebase test...');
    
    try {
      // Test 1: Check if Firebase app is available
      addLog('Test 1: Checking Firebase app availability...');
      let app;
      try {
        app = getApp();
        addLog(`✅ Firebase app: Available (${app.name})`);
      } catch (appError: any) {
        addLog(`❌ Firebase app error: ${appError.message || appError}`);
        addLog('💡 This usually means Firebase needs to be initialized first');
        setIsFirebaseReady(false);
        return;
      }
      
      // Test 2: Check if messaging is available
      addLog('Test 2: Checking messaging availability...');
      const messagingInstance = messaging();
      addLog(`✅ Messaging instance: ${messagingInstance ? 'Available' : 'Not available'}`);
      
      // Test 3: Check if device is registered
      addLog('Test 3: Checking device registration...');
      const isRegistered = messagingInstance.isDeviceRegisteredForRemoteMessages;
      addLog(`Device registered: ${isRegistered}`);
      
      // Test 4: Try to get token
      addLog('Test 4: Attempting to get FCM token...');
      try {
        const token = await messagingInstance.getToken();
        addLog(`✅ FCM Token: ${token ? 'Obtained' : 'Not obtained'}`);
        if (token) {
          addLog(`Token preview: ${token.substring(0, 50)}...`);
        }
      } catch (tokenError: any) {
        addLog(`❌ Token error: ${tokenError.message || tokenError}`);
      }
      
      // Test 5: Check permissions
      addLog('Test 5: Checking notification permissions...');
      try {
        const authStatus = await messagingInstance.requestPermission();
        addLog(`Permission status: ${authStatus}`);
        addLog(`Authorized: ${authStatus === messaging.AuthorizationStatus.AUTHORIZED}`);
      } catch (permError: any) {
        addLog(`❌ Permission error: ${permError.message || permError}`);
      }
      
      setIsFirebaseReady(true);
      addLog('✅ Firebase test completed successfully!');
      
    } catch (error: any) {
      addLog(`❌ Firebase test failed: ${error.message || error}`);
      setIsFirebaseReady(false);
    }
  };

  const clearLogs = () => {
    setLogs([]);
  };

  useEffect(() => {
    addLog('Firebase Debug component loaded');
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Firebase Debug Console</Text>
      
      <View style={styles.statusContainer}>
        <Text style={styles.statusLabel}>Firebase Status:</Text>
        <Text style={[
          styles.statusValue,
          { color: isFirebaseReady ? '#4CAF50' : '#F44336' }
        ]}>
          {isFirebaseReady ? 'Ready' : 'Not Ready'}
        </Text>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity style={styles.testButton} onPress={testFirebase}>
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
    textAlign: 'center',
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 8,
    marginBottom: 16,
  },
  statusLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  statusValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  testButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  clearButton: {
    flex: 1,
    backgroundColor: '#6C757D',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  logContainer: {
    flex: 1,
    backgroundColor: '#000000',
    borderRadius: 8,
    padding: 12,
  },
  logText: {
    color: '#00FF00',
    fontSize: 12,
    fontFamily: 'monospace',
    marginBottom: 4,
  },
});
