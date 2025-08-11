import React from 'react';
import { StyleSheet, Text, View, Image, Pressable } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { Event } from '../types/event';
import { router } from 'expo-router';

interface EventCardProps {
  event: Event;
  size?: 'small' | 'medium' | 'large';
  onPress?: () => void;
}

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
      <Image
        source={{ uri: event.coverImage }}
        style={[styles.image, cardStyles.image]}
        resizeMode="cover"
      />
      
      <View style={[styles.content, cardStyles.content]}>
        <Text style={[styles.title, cardStyles.title]} numberOfLines={size === 'small' ? 1 : 2}>
          {event.title}
        </Text>
        
        <View style={[styles.details, cardStyles.details]}>
          <View style={styles.detailItem}>
            <FontAwesome5 name="calendar" size={size === 'small' ? 10 : 12} color="#3b82f6" />
            <Text style={styles.detailText}>{event.date}</Text>
          </View>
          
          <View style={styles.detailItem}>
            <FontAwesome5 name="clock" size={size === 'small' ? 10 : 12} color="#3b82f6" />
            <Text style={styles.detailText}>
              {formatTime(event.startTime)}
            </Text>
          </View>
          
          <View style={styles.detailItem}>
            <FontAwesome5 name="map-marker-alt" size={size === 'small' ? 10 : 12} color="#ef4444" />
            <Text style={styles.detailText} numberOfLines={1}>
              {event.location}
            </Text>
          </View>
        </View>

        {/* Show RSVP status for medium and large cards */}
        {(size === 'medium' || size === 'large') && event.rsvpOption && (
          <View style={styles.rsvpStatus}>
            <FontAwesome5 
              name="check-circle" 
              size={12} 
              color="#10b981" 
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
              color="#1DB954" 
            />
            <Text style={styles.playlistText}>Playlist</Text>
          </View>
        )}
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
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  
  // Small card styles
  cardSmall: {
    flex: 1,
    maxWidth: '48%',
  },
  imageSmall: {
    width: '100%',
    aspectRatio: 1,
  },
  contentSmall: {
    padding: 8,
  },
  titleSmall: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 6,
  },
  detailsSmall: {
    gap: 4,
  },
  
  // Medium card styles
  cardMedium: {
    flex: 1,
    maxWidth: '48%',
  },
  imageMedium: {
    width: '100%',
    aspectRatio: 1,
  },
  contentMedium: {
    padding: 12,
  },
  titleMedium: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  detailsMedium: {
    gap: 6,
  },
  
  // Large card styles
  cardLarge: {
    width: '100%',
    aspectRatio: 3/2,
  },
  imageLarge: {
    width: '100%',
    aspectRatio: 3/2,
  },
  contentLarge: {
    padding: 16,
  },
  titleLarge: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 12,
  },
  detailsLarge: {
    gap: 8,
  },
  
  // Common styles
  image: {
    width: '100%',
  },
  content: {
    flex: 1,
  },
  title: {
    color: '#ffffff',
    lineHeight: 20,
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
    color: '#71717a',
    flex: 1,
  },
  rsvpStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#3f3f46',
  },
  rsvpText: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '500',
  },
  playlistIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#3f3f46',
  },
  playlistText: {
    fontSize: 12,
    color: '#1DB954',
    fontWeight: '500',
  },
});
