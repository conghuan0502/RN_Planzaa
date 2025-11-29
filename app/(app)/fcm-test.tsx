import React from 'react';
import { View, StyleSheet, SafeAreaView } from 'react-native';
import { FCMTestComponent } from '../../components/firebase';

export default function FCMTestScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <FCMTestComponent />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});
