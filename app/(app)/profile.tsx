import React from 'react';
import { StyleSheet, Text, View, Image, TouchableOpacity, SafeAreaView } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Link, useRouter } from 'expo-router';

export default function Profile() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <FontAwesome5 name="chevron-left" size={20} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Profile</Text>
        <TouchableOpacity style={styles.settingsButton}>
          <FontAwesome5 name="cog" size={20} color="#ffffff" />
        </TouchableOpacity>
      </View>

      {/* Profile Info */}
      <View style={styles.profileInfo}>
        <Image
          source={require('../../assets/images/react-logo.png')}
          style={styles.profileImage}
        />
        <Text style={styles.profileName}>Sophia</Text>
        <Text style={styles.joinDate}>Joined in 2022</Text>
      </View>

      {/* Stats */}
      <View style={styles.statsContainer}>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>12</Text>
          <Text style={styles.statLabel}>Hosted</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={styles.statNumber}>35</Text>
          <Text style={styles.statLabel}>Attended</Text>
        </View>
      </View>

      {/* Bio */}
      <Text style={styles.bio}>
        Event enthusiast, always seeking new experiences and connections.
      </Text>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity style={styles.editButton}>
          <Text style={styles.editButtonText}>Edit Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.historyButton}>
          <Text style={styles.historyButtonText}>View History</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Navigation */}
      <View style={styles.bottomNav}>
        <Link href="/" style={styles.navItem}>
          <FontAwesome5 name="home" size={24} color="#71717a" />
          <Text style={styles.navText}>Home</Text>
        </Link>
        <Link href="/create" style={styles.navItem}>
          <FontAwesome5 name="plus-square" size={24} color="#71717a" />
          <Text style={styles.navText}>Create</Text>
        </Link>
        <Link href="/profile" style={[styles.navItem, styles.activeNavItem]}>
          <FontAwesome5 name="user" size={24} color="#ffffff" />
          <Text style={[styles.navText, styles.activeNavText]}>Profile</Text>
        </Link>
      </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  settingsButton: {
    padding: 8,
  },
  profileInfo: {
    alignItems: 'center',
    marginTop: 20,
  },
  profileImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#ffd6cc', // Peachy background color from the design
  },
  profileName: {
    fontSize: 24,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 16,
  },
  joinDate: {
    fontSize: 16,
    color: '#71717a',
    marginTop: 4,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
    gap: 40,
  },
  statBox: {
    alignItems: 'center',
    minWidth: 80,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '600',
    color: '#ffffff',
  },
  statLabel: {
    fontSize: 16,
    color: '#71717a',
    marginTop: 4,
  },
  bio: {
    fontSize: 16,
    color: '#ffffff',
    textAlign: 'center',
    marginTop: 24,
    paddingHorizontal: 40,
    lineHeight: 24,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
    marginTop: 24,
    paddingHorizontal: 20,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#3b82f6',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  historyButton: {
    flex: 1,
    backgroundColor: '#27272a',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  historyButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomNav: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 12,
    backgroundColor: '#27272a',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
  },
  navItem: {
    alignItems: 'center',
  },
  navText: {
    color: '#71717a',
    fontSize: 12,
    marginTop: 4,
  },
  activeNavText: {
    color: '#ffffff',
  },
  activeNavItem: {
    backgroundColor: '#3b82f6', // Highlight color for the active item
    borderRadius: 8,
    padding: 8,
  },
}); 