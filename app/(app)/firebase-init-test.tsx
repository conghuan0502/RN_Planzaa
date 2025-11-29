import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { FirebaseInitTest } from '../../components/firebase';

export default function FirebaseInitTestScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <FirebaseInitTest />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
