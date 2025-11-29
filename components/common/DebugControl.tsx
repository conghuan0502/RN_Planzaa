import React, { useState, useEffect } from 'react';
import { View, Text, Switch } from 'react-native';
import { apiService } from '../../services/api';
import { debugControlStyles as styles } from '../../styles/common';

const DebugControl: React.FC = () => {
  const [debugMode, setDebugMode] = useState(false);

  useEffect(() => {
    setDebugMode(apiService.isDebugMode());
  }, []);

  const toggleDebugMode = () => {
    const newMode = !debugMode;
    setDebugMode(newMode);
    apiService.setDebugMode(newMode);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Debug Logging</Text>
      <Switch
        value={debugMode}
        onValueChange={toggleDebugMode}
        trackColor={{ false: '#767577', true: '#81b0ff' }}
        thumbColor={debugMode ? '#f5dd4b' : '#f4f3f4'}
      />
    </View>
  );
};

export default DebugControl;
