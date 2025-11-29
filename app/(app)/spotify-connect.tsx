import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router, useRouter } from 'expo-router';
import { Pressable } from 'react-native';
import { SpotifyLoginButton } from '../../components/spotify';

export default function SpotifyConnect() {
  const navigation = useRouter();

  const handleBack = () => {
    if (navigation.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <FontAwesome5 name="arrow-left" size={20} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>Connect Spotify</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.iconCircle}>
            <FontAwesome5 name="spotify" size={48} color="#1db954" />
          </View>
          <Text style={styles.heroTitle}>Connect Your Spotify</Text>
          <Text style={styles.heroDescription}>
            Link your Spotify account to add music and playlists to your events. Share your favorite tracks and create the perfect vibe for every occasion.
          </Text>
        </View>

        {/* Features */}
        <View style={styles.featuresSection}>
          <Text style={styles.sectionTitle}>What You Can Do</Text>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: '#1db95420' }]}>
              <FontAwesome5 name="music" size={20} color="#1db954" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Add Playlists to Events</Text>
              <Text style={styles.featureDescription}>
                Share your favorite playlists with event attendees
              </Text>
            </View>
          </View>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: '#3b82f620' }]}>
              <FontAwesome5 name="users" size={20} color="#3b82f6" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Discover Music Together</Text>
              <Text style={styles.featureDescription}>
                Let guests explore and enjoy your music selections
              </Text>
            </View>
          </View>

          <View style={styles.featureCard}>
            <View style={[styles.featureIcon, { backgroundColor: '#f59e0b20' }]}>
              <FontAwesome5 name="headphones" size={20} color="#f59e0b" />
            </View>
            <View style={styles.featureContent}>
              <Text style={styles.featureTitle}>Set the Mood</Text>
              <Text style={styles.featureDescription}>
                Create the perfect atmosphere for every event
              </Text>
            </View>
          </View>
        </View>

        {/* Connection Section */}
        <View style={styles.connectionSection}>
          <SpotifyLoginButton
            onSuccess={() => {
              console.log('Spotify connected successfully!');
              // Navigate back or show success
              setTimeout(() => {
                if (navigation.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(tabs)/profile');
                }
              }, 1000);
            }}
            onError={(error) => {
              console.error('Spotify connection error:', error);
            }}
          />
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <FontAwesome5 name="info-circle" size={16} color="#3b82f6" />
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>
                Connecting Spotify won't change your login account. It only allows you to share music with your events.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <FontAwesome5 name="shield-alt" size={16} color="#10b981" />
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>
                Your privacy is protected. We only access your public playlists and don't modify your Spotify account.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  iconCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1db95420',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 12,
    textAlign: 'center',
  },
  heroDescription: {
    fontSize: 16,
    color: '#a1a1aa',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 340,
  },
  featuresSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 20,
    letterSpacing: -0.3,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#18181b',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#27272a',
    gap: 16,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureContent: {
    flex: 1,
    gap: 4,
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  featureDescription: {
    fontSize: 14,
    color: '#71717a',
    lineHeight: 18,
  },
  connectionSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  infoSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
    gap: 16,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#18181b',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  infoContent: {
    flex: 1,
  },
  infoText: {
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
  },
});
