import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { FirebaseDebug } from '../../components/firebase';

export default function FirebaseDebugScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <FirebaseDebug />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
