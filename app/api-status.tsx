import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ScrollView, 
  Alert 
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';

export default function ApiStatus() {
  const [status, setStatus] = useState<string>('Checking...');
  const [details, setDetails] = useState<string[]>([]);

  const addDetail = (message: string) => {
    setDetails(prev => [...prev, `${new Date().toLocaleTimeString()}: ${message}`]);
  };

  const testApiConnection = async () => {
    setStatus('Testing...');
    setDetails([]);
    
    try {
             addDetail('Testing connection to: http://192.168.2.113:3000/api/users');
       addDetail('Note: Testing users endpoint');
      
      // Test 1: Basic connectivity
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
             const response = await fetch('http://192.168.2.113:3000/api/users', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);
      
      if (response.ok) {
        const data = await response.json();
        addDetail(`✅ API is responding: ${JSON.stringify(data)}`);
        setStatus('Connected');
      } else {
        addDetail(`⚠️ API responded with status: ${response.status}`);
        setStatus('Partial Connection');
      }
      
    } catch (error: any) {
      addDetail(`❌ Connection failed: ${error.message}`);
      setStatus('Failed');
      
      if (error.message.includes('Network request failed')) {
        addDetail('💡 This usually means:');
        addDetail('   • API server is not running');
        addDetail('   • Wrong IP address or port');
        addDetail('   • Firewall blocking connection');
        addDetail('   • Device not on same network');
      }
    }
  };

  useEffect(() => {
    testApiConnection();
  }, []);

  const getStatusColor = () => {
    switch (status) {
      case 'Connected': return '#10b981';
      case 'Partial Connection': return '#f59e0b';
      case 'Failed': return '#ef4444';
      default: return '#71717a';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Text style={styles.backIcon}>✕</Text>
        </TouchableOpacity>
        <Text style={styles.title}>API Status</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.statusCard}>
          <Text style={styles.statusTitle}>Connection Status</Text>
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {status}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.testButton}
          onPress={testApiConnection}
        >
          <Text style={styles.testButtonText}>Test Again</Text>
        </TouchableOpacity>

        {details.length > 0 && (
          <View style={styles.detailsContainer}>
            <Text style={styles.detailsTitle}>Test Details:</Text>
            {details.map((detail, index) => (
              <Text key={index} style={styles.detailText}>
                {detail}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.helpCard}>
          <Text style={styles.helpTitle}>To Fix Connection Issues:</Text>
          <Text style={styles.helpText}>
            1. Make sure your API server is running on port 3000
          </Text>
                     <Text style={styles.helpText}>
             2. Verify the server is accessible at: http://192.168.2.113:3000
           </Text>
          <Text style={styles.helpText}>
            3. Check Windows Firewall settings
          </Text>
          <Text style={styles.helpText}>
            4. Ensure your phone and computer are on the same WiFi
          </Text>
                     <Text style={styles.helpText}>
             5. Try accessing the URL in your computer's browser first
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
  statusCard: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    alignItems: 'center',
  },
  statusTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  statusText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  testButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 24,
  },
  testButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  detailsContainer: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  detailText: {
    fontSize: 14,
    color: '#71717a',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  helpCard: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  helpText: {
    fontSize: 14,
    color: '#71717a',
    marginBottom: 8,
  },
});
