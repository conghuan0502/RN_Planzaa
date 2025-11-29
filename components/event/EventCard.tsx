import React from 'react';
import { StyleSheet, Text, View, Image, Pressable, Dimensions } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Event } from '../../types/event';
import { router } from 'expo-router';
import { getPosterUrl, hasValidPoster } from '../../utils/posterUtils';

interface EventCardProps {
  event: Event;
  size?: 'small' | 'medium' | 'large';
  onPress?: () => void;
}

const { width } = Dimensions.get('window');

export default function EventCard({ event, size = 'medium', onPress }: EventCardProps) {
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
        };
      case 'large':
        return {
          container: styles.cardLarge,
          image: styles.imageLarge,
          content: styles.contentLarge,
          title: styles.titleLarge,
        };
      default:
        return {
          container: styles.cardMedium,
          image: styles.imageMedium,
          content: styles.contentMedium,
          title: styles.titleMedium,
        };
    }
  };

  const cardStyles = getCardStyles();

  return (
    <Pressable style={[styles.card, cardStyles.container]} onPress={handlePress}>
      {/* Header with image and status */}
      <View style={styles.header}>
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
        
        {/* Status badges */}
        <View style={styles.statusBadges}>
          <View style={[styles.statusBadge, event.isPublic ? styles.publicBadge : styles.privateBadge]}>
            <Text style={styles.statusText}>
              {event.isPublic ? 'Public' : 'Private'}
            </Text>
          </View>
          {event.rsvpOption && (
            <View style={[styles.statusBadge, styles.rsvpBadge]}>
              <FontAwesome5 name="check-circle" size={10} color="#ffffff" />
              <Text style={styles.statusText}>{event.rsvpOption}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Content */}
      <View style={[styles.content, cardStyles.content]}>
        {/* Title */}
        <Text style={[styles.title, cardStyles.title]} numberOfLines={size === 'small' ? 1 : 2}>
          {event.title}
        </Text>
        
        {/* Date and Time */}
        <View style={styles.dateTimeRow}>
          <View style={styles.dateTimeItem}>
            <FontAwesome5 name="calendar" size={14} color="#a1a1aa" />
            <Text style={styles.dateTimeText}>{formatDate(event.startDate)}</Text>
          </View>
          <View style={styles.dateTimeItem}>
            <FontAwesome5 name="clock" size={14} color="#a1a1aa" />
            <Text style={styles.dateTimeText}>{formatTime(event.startTime)}</Text>
          </View>
        </View>
        
        {/* Location */}
        <View style={styles.locationRow}>
          <FontAwesome5 name="map-marker-alt" size={14} color="#ef4444" />
          <Text style={styles.locationText} numberOfLines={1}>
            {event.location?.name || event.location?.address || 'Location not specified'}
          </Text>
        </View>

        {/* Feature indicators */}
        <View style={styles.featureIndicators}>
          {event.spotifyPlaylist && (
            <View style={styles.featureBadge}>
              <FontAwesome5 name="music" size={10} color="#10b981" />
              <Text style={styles.featureText}>Playlist</Text>
            </View>
          )}
          
          {event.weather && (
            <View style={styles.featureBadge}>
              <FontAwesome5 name="cloud-sun" size={10} color="#3b82f6" />
              <Text style={styles.featureText}>Weather</Text>
            </View>
          )}
          
          {event.todoList && event.todoList.length > 0 && (
            <View style={styles.featureBadge}>
              <FontAwesome5 name="tasks" size={10} color="#f59e0b" />
              <Text style={styles.featureText}>
                {event.todoStats?.completed || 0}/{event.todoStats?.total || event.todoList.length}
              </Text>
            </View>
          )}
          
          {event.confirmedParticipantsCount !== undefined && (
            <View style={styles.featureBadge}>
              <FontAwesome5 name="users" size={10} color="#8b5cf6" />
              <Text style={styles.featureText}>
                {event.confirmedParticipantsCount}
              </Text>
            </View>
          )}
          
          {event.imageAlbum && event.imageAlbum.length > 0 && (
            <View style={styles.featureBadge}>
              <FontAwesome5 name="images" size={10} color="#ec4899" />
              <Text style={styles.featureText}>
                {event.imageAlbum.length}
              </Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#27272a',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  
  // Header section
  header: {
    position: 'relative',
  },
  
  // Status badges
  statusBadges: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  
  publicBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.8)',
  },
  
  privateBadge: {
    backgroundColor: 'rgba(113, 113, 122, 0.8)',
  },
  
  rsvpBadge: {
    backgroundColor: 'rgba(59, 130, 246, 0.8)',
  },
  
  statusText: {
    color: '#ffffff',
    fontSize: 10,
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
  
  // Medium card styles
  cardMedium: {
    flex: 1,
    minWidth: 0,
  },
  imageMedium: {
    width: '100%',
    height: 180,
  },
  contentMedium: {
    padding: 16,
  },
  titleMedium: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  
  // Large card styles
  cardLarge: {
    width: '100%',
    minHeight: 400,
  },
  imageLarge: {
    width: '100%',
    height: 240,
  },
  contentLarge: {
    padding: 20,
    minHeight: 120,
  },
  titleLarge: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 16,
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
    backgroundColor: '#3f3f46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    backgroundColor: '#27272a',
  },
  title: {
    color: '#ffffff',
    lineHeight: 24,
    fontWeight: '600',
  },
  
  // Date and time row
  dateTimeRow: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 8,
  },
  
  dateTimeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  
  dateTimeText: {
    fontSize: 12,
    color: '#a1a1aa',
    fontWeight: '500',
  },
  
  // Location row
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  
  locationText: {
    fontSize: 12,
    color: '#e4e4e7',
    fontWeight: '500',
    flex: 1,
  },
  
  // Feature indicators
  featureIndicators: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  
  featureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3f3f46',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: '#52525b',
  },
  
  featureText: {
    fontSize: 10,
    color: '#e4e4e7',
    fontWeight: '500',
  },
});
