import React from 'react';
import { StyleSheet, Text, View, Image, Pressable, Dimensions, Linking, Alert } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Event } from '../types/event';
import { router } from 'expo-router';
import { getPosterUrl, hasValidPoster } from '../utils/posterUtils';

interface EventDetailProps {
  event: Event;
  onPress?: () => void;
  showFullDetails?: boolean;
}

const { width } = Dimensions.get('window');

export default function EventDetail({ event, onPress, showFullDetails = false }: EventDetailProps) {
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      // Navigate to event detail screen
      router.push({
        pathname: '/(app)/event-detail',
        params: { eventId: event.id }
      });
    }
  };

  const formatTime = (timeString: string) => {
    // Convert time string to readable format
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

  const getRsvpColor = (rsvp: string | null) => {
    switch (rsvp) {
      case 'Yes': return '#10b981';
      case 'No': return '#ef4444';
      case 'Maybe': return '#f59e0b';
      default: return '#71717a';
    }
  };

  const getRsvpIcon = (rsvp: string | null) => {
    switch (rsvp) {
      case 'Yes': return 'check-circle';
      case 'No': return 'times-circle';
      case 'Maybe': return 'question-circle';
      default: return 'circle';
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

  return (
    <Pressable style={styles.container} onPress={handlePress}>
             {hasValidPoster(event.poster) ? (
         <Image
           source={{ 
             uri: getPosterUrl(event.poster)!
           }}
           style={styles.coverImage}
           resizeMode="cover"
         />
       ) : (
         <Image
           source={{ uri: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30' }}
           style={styles.coverImage}
           resizeMode="cover"
         />
       )}
      
      <View style={styles.content}>
        {/* Event Title */}
        <Text style={styles.title} numberOfLines={showFullDetails ? undefined : 2}>
          {event.title}
        </Text>

        {/* Date and Time */}
        <View style={styles.timeSection}>
          <View style={styles.timeItem}>
            <FontAwesome5 name="calendar" size={14} color="#3b82f6" />
            <Text style={styles.timeText}>{new Date(event.startDate).toLocaleDateString()}</Text>
          </View>
          <View style={styles.timeItem}>
            <FontAwesome5 name="clock" size={14} color="#3b82f6" />
            <Text style={styles.timeText}>
              {formatTime(event.startTime)} - {formatTime(event.endTime)}
            </Text>
          </View>
        </View>

        {/* Location */}
        <View style={styles.locationSection}>
          <FontAwesome5 name="map-marker-alt" size={14} color="#ef4444" />
          <Text style={styles.locationText} numberOfLines={showFullDetails ? undefined : 1}>
            {event.location?.name || event.location?.address || 'Location not specified'}
          </Text>
        </View>

        {/* Description - only show if showFullDetails is true */}
        {showFullDetails && event.description && (
          <View style={styles.descriptionSection}>
            <Text style={styles.descriptionText}>{event.description}</Text>
          </View>
        )}

        {/* Additional Details - only show if showFullDetails is true */}
        {showFullDetails && (
          <View style={styles.detailsSection}>
            {/* Dress Code */}
            {event.dressCode && (
              <View style={styles.detailItem}>
                <FontAwesome5 name="tshirt" size={14} color="#8b5cf6" />
                <Text style={styles.detailText}>{event.dressCode}</Text>
              </View>
            )}

            {/* RSVP Status */}
                         <View style={styles.detailItem}>
               <FontAwesome5 
                 name={getRsvpIcon(event.rsvpOption || null)} 
                 size={14} 
                 color={getRsvpColor(event.rsvpOption || null)} 
               />
               <Text style={[styles.detailText, { color: getRsvpColor(event.rsvpOption || null) }]}>
                 RSVP: {event.rsvpOption || 'Not Set'}
               </Text>
             </View>

            {/* Spotify Playlist */}
            {event.spotifyPlaylist && (
              <View style={styles.detailItem}>
                <FontAwesome5 name="music" size={14} color="#1DB954" />
                <Pressable 
                  style={styles.playlistItem}
                  onPress={() => openSpotifyPlaylist(event.spotifyPlaylist!.id)}
                >
                  <View style={styles.playlistInfo}>
                    <Text style={styles.playlistName}>{event.spotifyPlaylist.name}</Text>
                    <Text style={styles.playlistDetails}>
                      {event.spotifyPlaylist.trackCount} tracks • {event.spotifyPlaylist.owner}
                    </Text>
                  </View>
                  <FontAwesome5 name="external-link-alt" size={12} color="#1DB954" />
                </Pressable>
              </View>
            )}
          </View>
        )}

        {/* Action Buttons - only show if showFullDetails is true */}
        {showFullDetails && (
          <View style={styles.actionSection}>
            <Pressable style={[styles.actionButton, styles.rsvpButton]}>
              <FontAwesome5 name="check" size={14} color="#ffffff" />
              <Text style={styles.actionButtonText}>RSVP Yes</Text>
            </Pressable>
            <Pressable style={[styles.actionButton, styles.shareButton]}>
              <FontAwesome5 name="share" size={14} color="#ffffff" />
              <Text style={styles.actionButtonText}>Share</Text>
            </Pressable>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#27272a',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  coverImage: {
    width: '100%',
    height: 200,
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 16,
    lineHeight: 28,
  },
  timeSection: {
    gap: 12,
    marginBottom: 16,
  },
  timeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeText: {
    fontSize: 16,
    color: '#e4e4e7',
    fontWeight: '500',
  },
  locationSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  locationText: {
    fontSize: 16,
    color: '#e4e4e7',
    fontWeight: '500',
    flex: 1,
  },
  descriptionSection: {
    marginBottom: 20,
  },
  descriptionText: {
    fontSize: 16,
    color: '#a1a1aa',
    lineHeight: 24,
  },
  detailsSection: {
    gap: 12,
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  detailText: {
    fontSize: 14,
    color: '#a1a1aa',
    fontWeight: '500',
  },
  actionSection: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  rsvpButton: {
    backgroundColor: '#10b981',
  },
  shareButton: {
    backgroundColor: '#3b82f6',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  playlistItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#1f1f23',
    borderRadius: 8,
    marginLeft: 8,
  },
  playlistInfo: {
    flex: 1,
  },
  playlistName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  playlistDetails: {
    color: '#a1a1aa',
    fontSize: 12,
  },
});
