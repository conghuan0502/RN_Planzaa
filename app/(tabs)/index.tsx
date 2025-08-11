import { StyleSheet, Text, View, Image, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import { Event } from '../../types/event';
import { FontAwesome5 } from '@expo/vector-icons';

interface EventCardProps {
  event: Event;
  size?: 'small' | 'large';
}

const EventCard = ({ event, size = 'small' }: EventCardProps) => (
  <Pressable style={[styles.card, size === 'large' && styles.cardLarge]}>
    <Image
      source={{ uri: event.coverImage }}
      style={[styles.cardImage, size === 'large' && styles.cardImageLarge]}
      resizeMode="cover"
    />
    <View style={styles.cardContent}>
      <Text style={styles.cardTitle} numberOfLines={1}>{event.title}</Text>
      <View style={styles.cardDetails}>
        <View style={styles.cardDetailItem}>
          <FontAwesome5 name="calendar" size={12} color="#71717a" />
          <Text style={styles.cardDetailText}>{event.date}</Text>
        </View>
        <View style={styles.cardDetailItem}>
          <FontAwesome5 name="map-marker-alt" size={12} color="#71717a" />
          <Text style={styles.cardDetailText} numberOfLines={1}>{event.location}</Text>
        </View>
      </View>
    </View>
  </Pressable>
);

export default function Home() {
  const { events } = useEvents();
  const userName = "Ethan"; // TODO: Replace with actual user data

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.appTitle}>Planzaa</Text>
          <Text style={styles.greeting}>Hello, {userName}</Text>
        </View>

        <View style={styles.content}>
          {events.length === 0 ? (
            <View style={styles.emptyState}>
              <FontAwesome5 name="calendar-plus" size={48} color="#71717a" />
              <Text style={styles.emptyStateTitle}>No Events Yet</Text>
              <Text style={styles.emptyStateText}>Create your first event to get started!</Text>
              <Link href="/(tabs)/create" asChild>
                <Pressable style={styles.createButton}>
                  <Text style={styles.createButtonText}>Create Event</Text>
                </Pressable>
              </Link>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Upcoming Events</Text>
                <Link href="/(tabs)/create" asChild>
                  <Pressable style={styles.addButton}>
                    <FontAwesome5 name="plus" size={16} color="#ffffff" />
                  </Pressable>
                </Link>
              </View>
              <View style={styles.row}>
                {events.slice(0, 2).map(event => (
                  <EventCard key={event.id} event={event} size="small" />
                ))}
              </View>
              {events.length > 2 && (
                <EventCard event={events[2]} size="large" />
              )}
            </>
          )}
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
  scrollView: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  appTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
  },
  content: {
    padding: 20,
    gap: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  addButton: {
    backgroundColor: '#3b82f6',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 20,
  },
  card: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#27272a',
  },
  cardLarge: {
    aspectRatio: 3/2,
  },
  cardImage: {
    width: '100%',
    aspectRatio: 1,
  },
  cardImageLarge: {
    aspectRatio: 3/2,
  },
  cardContent: {
    padding: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  cardDetails: {
    gap: 8,
  },
  cardDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardDetailText: {
    fontSize: 12,
    color: '#71717a',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  emptyStateText: {
    fontSize: 16,
    color: '#71717a',
    textAlign: 'center',
  },
  createButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
}); 