import React from 'react';
import { StyleSheet, Text, View, Image, Pressable, Dimensions } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Event } from '../types/event';
import { router } from 'expo-router';
import { getPosterUrl, hasValidPoster } from '../utils/posterUtils';

interface EventCardProps {
  event: Event;
  size?: 'small' | 'medium' | 'large';
  onPress?: () => void;
}

const { width } = Dimensions.get('window');

export default function EventCard({ event, size = 'medium', onPress }: EventCardProps) {
  // Debug poster data
  console.log('🎨 EventCard rendering for:', event.title);
  console.log('📸 Poster data:', event.poster);
  console.log('🔍 Poster type:', typeof event.poster);
  if (event.poster && typeof event.poster === 'object') {
    console.log('📸 Poster URL:', event.poster.url);
    console.log('📸 Poster filePath:', event.poster.filePath);
  }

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

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateString;
    }
  };

  const getCardStyles = () => {
    switch (size) {
      case 'small':
        return {
          container: styles.cardSmall,
          image: styles.imageSmall,
          content: styles.contentSmall,
          title: styles.titleSmall,
          details: styles.detailsSmall,
        };
      case 'large':
        return {
          container: styles.cardLarge,
          image: styles.imageLarge,
          content: styles.contentLarge,
          title: styles.titleLarge,
          details: styles.detailsLarge,
        };
      default:
        return {
          container: styles.cardMedium,
          image: styles.imageMedium,
          content: styles.contentMedium,
          title: styles.titleMedium,
          details: styles.detailsMedium,
        };
    }
  };

  const cardStyles = getCardStyles();

  return (
    <Pressable style={[styles.card, cardStyles.container]} onPress={handlePress}>
      {/* Top Section - Visual with curved separator */}
      <View style={styles.topSection}>
        {hasValidPoster(event.poster) ? (
          <Image
            source={{ 
              uri: getPosterUrl(event.poster)!
            }}
            style={[styles.image, cardStyles.image]}
            resizeMode="cover"
            onError={(error) => {
              console.log('❌ Image load error:', error.nativeEvent.error);
              console.log('📸 Poster data:', event.poster);
            }}
            onLoad={() => {
              console.log('✅ Image loaded successfully');
            }}
          />
        ) : (
          <View style={[styles.imagePlaceholder, cardStyles.image]}>
            <View style={styles.solidPlaceholder}>
              <FontAwesome5 name="calendar-alt" size={24} color="#ffffff" />
            </View>
          </View>
        )}
        
        {/* Curved separator line */}
        <View style={styles.curvedSeparator}>
          <View style={styles.separatorCurve} />
        </View>
        
        {/* Overlay label */}
        <View style={styles.overlayLabel}>
          <Text style={styles.overlayText}>
            {event.isPublic ? 'Public' : 'Private'}
          </Text>
        </View>
      </View>

      {/* Bottom Section - Content with dark background */}
      <View style={[styles.content, cardStyles.content]}>
        <Text style={[styles.title, cardStyles.title]} numberOfLines={size === 'small' ? 1 : 2}>
          {event.title}
        </Text>
        
        <View style={[styles.details, cardStyles.details]}>
          <View style={styles.detailItem}>
            <FontAwesome5 name="calendar" size={size === 'small' ? 10 : 12} color="#60a5fa" />
            <Text style={styles.detailText}>{formatDate(event.startDate)}</Text>
          </View>
          
          <View style={styles.detailItem}>
            <FontAwesome5 name="clock" size={size === 'small' ? 10 : 12} color="#60a5fa" />
            <Text style={styles.detailText}>
              {formatTime(event.startTime)}
            </Text>
          </View>
          
          <View style={styles.detailItem}>
            <FontAwesome5 name="map-marker-alt" size={size === 'small' ? 10 : 12} color="#f87171" />
            <Text style={styles.detailText} numberOfLines={1}>
              {event.location?.name || event.location?.address || 'Location not specified'}
            </Text>
          </View>
        </View>

        {/* Show RSVP status for medium and large cards */}
        {(size === 'medium' || size === 'large') && event.rsvpOption && (
          <View style={styles.rsvpStatus}>
            <FontAwesome5 
              name="check-circle" 
              size={12} 
              color="#34d399" 
            />
            <Text style={styles.rsvpText}>RSVP: {event.rsvpOption}</Text>
          </View>
        )}

        {/* Show playlist indicator */}
        {event.spotifyPlaylist && (
          <View style={styles.playlistIndicator}>
            <FontAwesome5 
              name="music" 
              size={12} 
              color="#34d399" 
            />
            <Text style={styles.playlistText}>Playlist</Text>
          </View>
        )}

        {/* Show weather indicator */}
        {event.weather && (
          <View style={styles.weatherIndicator}>
            <FontAwesome5 
              name="cloud-sun" 
              size={12} 
              color="#60a5fa" 
            />
            <Text style={styles.weatherText}>Weather</Text>
          </View>
        )}

        {/* Show todo indicator */}
        {event.todoList && event.todoList.length > 0 && (
          <View style={styles.todoIndicator}>
            <FontAwesome5 
              name="tasks" 
              size={12} 
              color="#f59e0b" 
            />
            <Text style={styles.todoText}>
              {event.todoStats?.completed || 0}/{event.todoStats?.total || event.todoList.length} tasks
            </Text>
          </View>
        )}

        {/* Show participant count */}
        {event.confirmedParticipantsCount !== undefined && (
          <View style={styles.participantIndicator}>
            <FontAwesome5 
              name="users" 
              size={12} 
              color="#8b5cf6" 
            />
            <Text style={styles.participantText}>
              {event.confirmedParticipantsCount} participant{event.confirmedParticipantsCount !== 1 ? 's' : ''}
            </Text>
          </View>
        )}

        {/* Show image album indicator */}
        {event.imageAlbum && event.imageAlbum.length > 0 && (
          <View style={styles.albumIndicator}>
            <FontAwesome5 
              name="images" 
              size={12} 
              color="#ec4899" 
            />
            <Text style={styles.albumText}>
              {event.imageAlbum.length} photo{event.imageAlbum.length !== 1 ? 's' : ''}
            </Text>
          </View>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 24,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    marginBottom: 16,
  },
  
  // Top section with curved separator
  topSection: {
    position: 'relative',
  },
  
  // Curved separator
  curvedSeparator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 20,
    zIndex: 2,
  },
  
  separatorCurve: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 20,
    backgroundColor: '#2c3e50',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  
  // Overlay label
  overlayLabel: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  
  overlayText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  
  // Small card styles
  cardSmall: {
    flex: 1,
    minWidth: 0,
  },
  imageSmall: {
    width: '100%',
    height: 120,
  },
  contentSmall: {
    padding: 12,
  },
  titleSmall: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  detailsSmall: {
    gap: 4,
  },
  
  // Medium card styles
  cardMedium: {
    flex: 1,
    minWidth: 0,
  },
  imageMedium: {
    width: '100%',
    height: 160,
  },
  contentMedium: {
    padding: 16,
  },
  titleMedium: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 10,
  },
  detailsMedium: {
    gap: 6,
  },
  
  // Large card styles
  cardLarge: {
    width: '100%',
    minHeight: 400,
  },
  imageLarge: {
    width: '100%',
    height: 280,
  },
  contentLarge: {
    padding: 24,
    minHeight: 120,
  },
  titleLarge: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 16,
  },
  detailsLarge: {
    gap: 10,
  },
  
  // Common styles
  image: {
    width: '100%',
  },
  imagePlaceholder: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solidPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    backgroundColor: '#2c3e50',
  },
  title: {
    color: '#ffffff',
    lineHeight: 22,
    fontWeight: '600',
  },
  details: {
    gap: 6,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    fontSize: 12,
    color: '#bdc3c7',
    flex: 1,
    fontWeight: '500',
  },
  rsvpStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#34495e',
  },
  rsvpText: {
    fontSize: 12,
    color: '#34d399',
    fontWeight: '500',
  },
  playlistIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#34495e',
  },
  playlistText: {
    fontSize: 12,
    color: '#34d399',
    fontWeight: '500',
  },
  weatherIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#34495e',
  },
  weatherText: {
    fontSize: 12,
    color: '#60a5fa',
    fontWeight: '500',
  },
  todoIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#34495e',
  },
  todoText: {
    fontSize: 12,
    color: '#f59e0b',
    fontWeight: '500',
  },
  participantIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#34495e',
  },
  participantText: {
    fontSize: 12,
    color: '#8b5cf6',
    fontWeight: '500',
  },
  albumIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#34495e',
  },
  albumText: {
    fontSize: 12,
    color: '#ec4899',
    fontWeight: '500',
  },
});
