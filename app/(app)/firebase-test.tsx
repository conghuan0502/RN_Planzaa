import React from 'react';
import { View, StyleSheet, SafeAreaView, ScrollView } from 'react-native';
import { FirebaseTest } from '../../components/firebase';

export default function FirebaseTestScreen() {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <FirebaseTest />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  scrollContent: {
    flexGrow: 1,
  },
});
