import React, { useState } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, Pressable, Alert, Share, Linking, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import { useAuth } from '../../contexts/AuthContext';
import { Event } from '../../types/event';

export default function EventDetail() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const { events } = useEvents();
  const { user } = useAuth();
  const [rsvpStatus, setRsvpStatus] = useState<'Yes' | 'No' | 'Maybe' | null>(null);

  // Find the event by ID
  const event = events.find(e => e.id === eventId);

  if (!event) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <FontAwesome5 name="exclamation-triangle" size={48} color="#ef4444" />
          <Text style={styles.errorTitle}>Event Not Found</Text>
          <Text style={styles.errorText}>The event you're looking for doesn't exist.</Text>
          <Pressable style={styles.errorBackButton} onPress={() => router.back()}>
            <Text style={styles.errorBackButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleBack = () => {
    router.back();
  };

  const formatTime = (timeString: string) => {
    try {
      const time = new Date(`2000-01-01 ${timeString}`);
      return time.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
    } catch {
      return timeString;
    }
  };

  const handleRSVP = (status: 'Yes' | 'No' | 'Maybe') => {
    setRsvpStatus(status);
    Alert.alert(
      'RSVP Updated',
      `You have RSVP'd: ${status}`,
      [{ text: 'OK' }]
    );
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this event: ${event.title}\n\nDate: ${event.date}\nTime: ${formatTime(event.startTime)} - ${formatTime(event.endTime)}\nLocation: ${event.location}\n\n${event.description}`,
        title: event.title,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to share event');
    }
  };

  const openSpotifyPlaylist = async (playlistId: string) => {
    try {
      // Try to open the Spotify app with the playlist
      const spotifyUrl = `spotify://playlist/${playlistId}`;
      const supported = await Linking.canOpenURL(spotifyUrl);
      
      if (supported) {
        await Linking.openURL(spotifyUrl);
      } else {
        // Fallback to web URL if Spotify app is not installed
        const webUrl = `https://open.spotify.com/playlist/${playlistId}`;
        await Linking.openURL(webUrl);
      }
    } catch (error) {
      console.error('Error opening Spotify playlist:', error);
      Alert.alert(
        'Error',
        'Unable to open Spotify playlist. Please make sure Spotify is installed or try again.',
        [{ text: 'OK' }]
      );
    }
  };

  const getRsvpColor = (status: string | null) => {
    switch (status) {
      case 'Yes': return '#10b981';
      case 'No': return '#ef4444';
      case 'Maybe': return '#f59e0b';
      default: return '#71717a';
    }
  };

  const getRsvpIcon = (status: string | null) => {
    switch (status) {
      case 'Yes': return 'check-circle';
      case 'No': return 'times-circle';
      case 'Maybe': return 'question-circle';
      default: return 'circle';
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <FontAwesome5 name="arrow-left" size={20} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>Event Details</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={handleShare} style={styles.shareButton}>
            <FontAwesome5 name="share" size={20} color="#ffffff" />
          </Pressable>
          {event.createdBy === user?.id && (
            <Pressable 
              onPress={() => router.push({
                pathname: '/(app)/event-config',
                params: { eventId: event.id }
              })} 
              style={styles.configButton}
            >
              <FontAwesome5 name="cog" size={20} color="#ffffff" />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Event Cover Image */}
        <Image
          source={{ uri: event.coverImage }}
          style={styles.coverImage}
          resizeMode="cover"
        />

        {/* Event Content */}
        <View style={styles.content}>
          {/* Event Title */}
          <Text style={styles.title}>{event.title}</Text>

          {/* Date and Time Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="calendar" size={20} color="#3b82f6" />
              <Text style={styles.sectionTitle}>Date & Time</Text>
            </View>
            <View style={styles.sectionContent}>
              <View style={styles.infoRow}>
                <FontAwesome5 name="calendar-day" size={16} color="#71717a" />
                <Text style={styles.infoText}>{event.date}</Text>
              </View>
              <View style={styles.infoRow}>
                <FontAwesome5 name="clock" size={16} color="#71717a" />
                <Text style={styles.infoText}>
                  {formatTime(event.startTime)} - {formatTime(event.endTime)}
                </Text>
              </View>
            </View>
          </View>

          {/* Location Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="map-marker-alt" size={20} color="#ef4444" />
              <Text style={styles.sectionTitle}>Location</Text>
            </View>
            <View style={styles.sectionContent}>
              <Text style={styles.locationText}>{event.location}</Text>
            </View>
          </View>

          {/* Description Section */}
          {event.description && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <FontAwesome5 name="file-alt" size={20} color="#8b5cf6" />
                <Text style={styles.sectionTitle}>Description</Text>
              </View>
              <View style={styles.sectionContent}>
                <Text style={styles.descriptionText}>{event.description}</Text>
              </View>
            </View>
          )}

          {/* Spotify Playlist Section */}
          {event.spotifyPlaylist && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <FontAwesome5 name="music" size={20} color="#1DB954" />
                <Text style={styles.sectionTitle}>Event Playlist</Text>
              </View>
              <View style={styles.sectionContent}>
                <TouchableOpacity 
                  style={styles.playlistContainer}
                  onPress={() => openSpotifyPlaylist(event.spotifyPlaylist!.id)}
                  activeOpacity={0.7}
                >
                  {event.spotifyPlaylist.imageUrl && (
                    <Image 
                      source={{ uri: event.spotifyPlaylist.imageUrl }} 
                      style={styles.playlistImage}
                    />
                  )}
                  <View style={styles.playlistInfo}>
                    <Text style={styles.playlistName}>{event.spotifyPlaylist.name}</Text>
                    <Text style={styles.playlistOwner}>{event.spotifyPlaylist.owner}</Text>
                    <Text style={styles.playlistTracks}>
                      {event.spotifyPlaylist.trackCount} tracks
                    </Text>
                  </View>
                  <FontAwesome5 name="external-link-alt" size={16} color="#1DB954" />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Additional Details Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="info-circle" size={20} color="#f59e0b" />
              <Text style={styles.sectionTitle}>Additional Details</Text>
            </View>
            <View style={styles.sectionContent}>
              {event.dressCode && (
                <View style={styles.infoRow}>
                  <FontAwesome5 name="tshirt" size={16} color="#71717a" />
                  <Text style={styles.infoText}>Dress Code: {event.dressCode}</Text>
                </View>
              )}
              <View style={styles.infoRow}>
                <FontAwesome5 
                  name={getRsvpIcon(event.rsvpOption)} 
                  size={16} 
                  color={getRsvpColor(event.rsvpOption)} 
                />
                <Text style={[styles.infoText, { color: getRsvpColor(event.rsvpOption) }]}>
                  RSVP: {event.rsvpOption || 'Not Set'}
                </Text>
              </View>
            </View>
          </View>

          {/* RSVP Section */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FontAwesome5 name="hand-paper" size={20} color="#10b981" />
              <Text style={styles.sectionTitle}>RSVP</Text>
            </View>
            <View style={styles.rsvpButtons}>
              {(['Yes', 'Maybe', 'No'] as const).map((status) => (
                <Pressable
                  key={status}
                  style={[
                    styles.rsvpButton,
                    rsvpStatus === status && styles.rsvpButtonSelected,
                    status === 'Yes' && styles.rsvpButtonYes,
                    status === 'Maybe' && styles.rsvpButtonMaybe,
                    status === 'No' && styles.rsvpButtonNo,
                  ]}
                  onPress={() => handleRSVP(status)}
                >
                  <FontAwesome5 
                    name={getRsvpIcon(status)} 
                    size={16} 
                    color="#ffffff" 
                  />
                  <Text style={styles.rsvpButtonText}>{status}</Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionSection}>
            <Pressable style={styles.primaryButton}>
              <FontAwesome5 name="calendar-plus" size={16} color="#ffffff" />
              <Text style={styles.primaryButtonText}>Add to Calendar</Text>
            </Pressable>
            
            <Pressable style={styles.secondaryButton}>
              <FontAwesome5 name="bell" size={16} color="#3b82f6" />
              <Text style={styles.secondaryButtonText}>Set Reminder</Text>
            </Pressable>
          </View>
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
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  shareButton: {
    padding: 8,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  configButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  coverImage: {
    width: '100%',
    height: 250,
  },
  content: {
    padding: 20,
    gap: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    lineHeight: 36,
    marginBottom: 8,
  },
  section: {
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  sectionContent: {
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoText: {
    fontSize: 16,
    color: '#e4e4e7',
    flex: 1,
  },
  locationText: {
    fontSize: 16,
    color: '#e4e4e7',
    lineHeight: 24,
  },
  descriptionText: {
    fontSize: 16,
    color: '#a1a1aa',
    lineHeight: 24,
  },
  rsvpButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  rsvpButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#27272a',
  },
  rsvpButtonSelected: {
    transform: [{ scale: 1.05 }],
  },
  rsvpButtonYes: {
    backgroundColor: '#10b981',
  },
  rsvpButtonMaybe: {
    backgroundColor: '#f59e0b',
  },
  rsvpButtonNo: {
    backgroundColor: '#ef4444',
  },
  rsvpButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  actionSection: {
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  secondaryButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: '600',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 16,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  errorText: {
    fontSize: 16,
    color: '#71717a',
    textAlign: 'center',
  },
  errorBackButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  errorBackButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  playlistContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#27272a',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1DB954',
    borderStyle: 'solid',
  },
  playlistImage: {
    width: 48,
    height: 48,
    borderRadius: 6,
  },
  playlistInfo: {
    flex: 1,
  },
  playlistName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  playlistOwner: {
    color: '#71717a',
    fontSize: 14,
    marginBottom: 2,
  },
  playlistTracks: {
    color: '#71717a',
    fontSize: 12,
  },
});
