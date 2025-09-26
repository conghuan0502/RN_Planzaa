import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  Alert,
  ActivityIndicator 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { apiService } from '../services/api';

export default function ConnectionTest() {
  const [isTesting, setIsTesting] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);

  const addResult = (message: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const runConnectionTest = async () => {
    setIsTesting(true);
    setTestResults([]);

    try {
      addResult('Starting connection test...');
      
      // Test 1: Basic connection
      addResult('Testing basic API connection...');
      const isConnected = await apiService.testConnection();
      
      if (isConnected) {
        addResult('✅ Basic connection successful');
      } else {
        addResult('❌ Basic connection failed');
      }

      // Test 2: Try to get events (if authenticated)
      addResult('Testing events endpoint...');
      try {
        const events = await apiService.getAllEvents();
        addResult(`✅ Events endpoint working (${events.events?.length || 0} events found)`);
      } catch (error: any) {
        if (error.status === 401) {
          addResult('⚠️ Events endpoint requires authentication (this is normal)');
        } else {
          addResult(`❌ Events endpoint failed: ${error.message}`);
        }
      }

      addResult('Connection test completed');

    } catch (error: any) {
      addResult(`❌ Test failed: ${error.message}`);
    } finally {
      setIsTesting(false);
    }
  };

  const getApiUrl = () => {
    // This will show the actual URL being used
         return process.env.EXPO_PUBLIC_API_BASE_URL || 'http://192.168.2.113:3000/api';
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>API Connection Test</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>API Configuration</Text>
          <Text style={styles.infoText}>Base URL: {getApiUrl()}</Text>
          <Text style={styles.infoText}>
            If you're using Expo Go, make sure your API server is running and accessible from your device.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.testButton, isTesting && styles.testButtonDisabled]}
          onPress={runConnectionTest}
          disabled={isTesting}
        >
          {isTesting ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.testButtonText}>Run Connection Test</Text>
          )}
        </TouchableOpacity>

        {testResults.length > 0 && (
          <View style={styles.resultsContainer}>
            <Text style={styles.resultsTitle}>Test Results:</Text>
            {testResults.map((result, index) => (
              <Text key={index} style={styles.resultText}>
                {result}
              </Text>
            ))}
          </View>
        )}

                 <View style={styles.troubleshootingCard}>
           <Text style={styles.troubleshootingTitle}>Troubleshooting Tips:</Text>
                       <Text style={styles.troubleshootingText}>
              • Make sure your API server is running on port 3000
            </Text>
            <Text style={styles.troubleshootingText}>
              • Your computer's IP: 192.168.2.113
            </Text>
            <Text style={styles.troubleshootingText}>
              • Ensure your device and computer are on the same WiFi network
            </Text>
            <Text style={styles.troubleshootingText}>
              • Check if Windows Firewall is blocking port 3000
            </Text>
                         <Text style={styles.troubleshootingText}>
               • Try accessing http://192.168.2.113:3000 in your browser
             </Text>
         </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  backButton: {
    padding: 8,
  },
  backIcon: {
    color: '#ffffff',
    fontSize: 20,
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginRight: 36,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
  },
  infoCard: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 14,
    color: '#71717a',
    marginBottom: 4,
  },
  testButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  testButtonDisabled: {
    opacity: 0.6,
  },
  testButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  resultsContainer: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  resultText: {
    fontSize: 14,
    color: '#71717a',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  troubleshootingCard: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  troubleshootingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  troubleshootingText: {
    fontSize: 14,
    color: '#71717a',
    marginBottom: 8,
  },
});
