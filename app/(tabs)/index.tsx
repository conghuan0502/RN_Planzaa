import { StyleSheet, Text, View, ScrollView, Pressable, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useFocusEffect } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import EventCard from '../../components/EventCard';
import { FontAwesome5 } from '@expo/vector-icons';
import { useCallback, useState, useMemo, useEffect } from 'react';

export default function Home() {
  const { events, getRecentEvents, getUpcomingEvents, getNewEvents, refreshEvents, isNewEvent } = useEvents();
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date());
  const userName = "Ethan"; // TODO: Replace with actual user data

  // Get recent and upcoming events with better sorting
  const recentEvents = useMemo(() => getRecentEvents(10), [getRecentEvents]);
  const upcomingEvents = useMemo(() => getUpcomingEvents(8), [getUpcomingEvents]);
  
  // Get newly created events using the context function
  const newEvents = useMemo(() => getNewEvents(5), [getNewEvents]);

  // Get user's own events
  const userEvents = useMemo(() => {
    return events.filter(event => event.createdBy === 'current-user');
  }, [events]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      // Refresh events data
      refreshEvents();
      setLastRefreshTime(new Date());
      // Simulate a small delay for better UX
      await new Promise(resolve => setTimeout(resolve, 500));
    } finally {
      setRefreshing(false);
    }
  }, [refreshEvents]);

  // Refresh events when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshEvents();
      setLastRefreshTime(new Date());
    }, [refreshEvents])
  );

  // Auto-refresh events every 30 seconds to catch new events
  useEffect(() => {
    const interval = setInterval(() => {
      refreshEvents();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [refreshEvents]);

  // Format last refresh time
  const formatLastRefresh = useCallback((date: Date) => {
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Just now';
    if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return date.toLocaleDateString();
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ffffff"
            colors={["#ffffff"]}
          />
        }
      >
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <Text style={styles.appTitle}>Planzaa</Text>
            {newEvents.length > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationText}>{newEvents.length}</Text>
              </View>
            )}
          </View>
          <Text style={styles.greeting}>Hello, {userName}</Text>
          <Text style={styles.lastUpdated}>
            Last updated: {formatLastRefresh(lastRefreshTime)}
          </Text>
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
              {/* New Events Section - Enhanced */}
              {newEvents.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionInfo}>
                      <Text style={styles.sectionTitle}>🎉 New Events</Text>
                      <Text style={styles.eventCount}>
                        {newEvents.length} new event{newEvents.length !== 1 ? 's' : ''} created recently
                      </Text>
                      <Text style={styles.sectionSubtitle}>
                        Fresh events just added to your feed
                      </Text>
                    </View>
                    <View style={styles.newBadge}>
                      <FontAwesome5 name="star" size={12} color="#ffffff" />
                      <Text style={styles.newBadgeText}>NEW</Text>
                    </View>
                  </View>
                  <View style={styles.newEventsContainer}>
                    {newEvents.slice(0, 3).map(event => (
                      <View key={event.id} style={styles.newEventWrapper}>
                        <EventCard event={event} size="small" />
                        <View style={styles.newEventBadge}>
                          <Text style={styles.newEventBadgeText}>NEW</Text>
                        </View>
                        <View style={styles.creationTime}>
                          <FontAwesome5 name="clock" size={8} color="#ffffff" />
                          <Text style={styles.creationTimeText}>
                            {formatLastRefresh(new Date(event.createdAt))}
                          </Text>
                        </View>
                      </View>
                    ))}
                    {newEvents.length > 3 && (
                      <View style={styles.viewMoreContainer}>
                        <Text style={styles.viewMoreText}>
                          +{newEvents.length - 3} more new events
                        </Text>
                        <Text style={styles.viewMoreSubtext}>
                          Pull down to refresh and see all events
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              )}

              {/* User's Events Section - New */}
              {userEvents.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionInfo}>
                      <Text style={styles.sectionTitle}>My Events</Text>
                      <Text style={styles.eventCount}>
                        {userEvents.length} event{userEvents.length !== 1 ? 's' : ''} you created
                      </Text>
                    </View>
                    <Link href="/(tabs)/create" asChild>
                      <Pressable style={styles.addButton}>
                        <FontAwesome5 name="plus" size={16} color="#ffffff" />
                      </Pressable>
                    </Link>
                  </View>
                  <View style={styles.userEventsContainer}>
                    {userEvents.slice(0, 2).map(event => (
                      <EventCard key={event.id} event={event} size="small" />
                    ))}
                  </View>
                </View>
              )}

              {/* Upcoming Events Section */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionInfo}>
                    <Text style={styles.sectionTitle}>Upcoming Events</Text>
                    <Text style={styles.eventCount}>
                      {upcomingEvents.length} event{upcomingEvents.length !== 1 ? 's' : ''}
                    </Text>
                  </View>
                  <Link href="/(tabs)/create" asChild>
                    <Pressable style={styles.addButton}>
                      <FontAwesome5 name="plus" size={16} color="#ffffff" />
                    </Pressable>
                  </Link>
                </View>
                
                {upcomingEvents.length > 0 ? (
                  <>
                    <View style={styles.row}>
                      {upcomingEvents.slice(0, 2).map(event => (
                        <EventCard key={event.id} event={event} size="small" />
                      ))}
                    </View>
                    {upcomingEvents.length > 2 && (
                      <EventCard event={upcomingEvents[2]} size="large" />
                    )}
                    {upcomingEvents.length > 3 && (
                      <View style={styles.row}>
                        {upcomingEvents.slice(3, 5).map(event => (
                          <EventCard key={event.id} event={event} size="small" />
                        ))}
                      </View>
                    )}
                  </>
                ) : (
                  <View style={styles.noUpcomingEvents}>
                    <FontAwesome5 name="calendar" size={32} color="#71717a" />
                    <Text style={styles.noUpcomingText}>No upcoming events</Text>
                    <Text style={styles.noUpcomingSubtext}>Create an event to get started!</Text>
                  </View>
                )}
              </View>

              {/* All Events Section */}
              {events.length > 8 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionInfo}>
                      <Text style={styles.sectionTitle}>All Events</Text>
                      <Text style={styles.eventCount}>{events.length} total events</Text>
                    </View>
                    <Link href="/(tabs)/create" asChild>
                      <Pressable style={styles.viewAllButton}>
                        <Text style={styles.viewAllButtonText}>View All</Text>
                        <FontAwesome5 name="chevron-right" size={12} color="#3b82f6" />
                      </Pressable>
                    </Link>
                  </View>
                </View>
              )}
            </>
          )}
        </View>
      </ScrollView>
      
      {/* Floating Action Button for Quick Event Creation */}
      <Link href="/(tabs)/create" asChild>
        <Pressable style={styles.fab}>
          <FontAwesome5 name="plus" size={20} color="#ffffff" />
        </Pressable>
      </Link>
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
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  appTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  notificationBadge: {
    backgroundColor: '#10b981',
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#ffffff',
  },
  notificationText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  greeting: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
  },
  lastUpdated: {
    fontSize: 14,
    color: '#71717a',
    marginTop: 4,
  },
  content: {
    padding: 20,
    gap: 24,
  },
  section: {
    gap: 16,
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
  sectionInfo: {
    gap: 4,
  },
  eventCount: {
    fontSize: 14,
    color: '#71717a',
    fontWeight: '500',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#71717a',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#3b82f6',
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newBadge: {
    backgroundColor: '#10b981',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  newBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  newEventsContainer: {
    gap: 16,
  },
  newEventWrapper: {
    position: 'relative',
    backgroundColor: '#1f1f23',
    borderRadius: 16,
    padding: 12,
    borderWidth: 2,
    borderColor: '#10b981',
  },
  newEventBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#10b981',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  newEventBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
  creationTime: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0,0,0,0.8)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '60%',
  },
  creationTimeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '500',
    flexShrink: 1,
  },
  viewMoreContainer: {
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#1f1f23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  viewMoreText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '500',
  },
  viewMoreSubtext: {
    fontSize: 12,
    color: '#71717a',
    marginTop: 4,
  },
  userEventsContainer: {
    gap: 16,
  },
  row: {
    flexDirection: 'row',
    gap: 20,
  },
  noUpcomingEvents: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 12,
  },
  noUpcomingText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#71717a',
  },
  noUpcomingSubtext: {
    fontSize: 14,
    color: '#52525b',
    textAlign: 'center',
  },
  viewAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#3b82f6',
  },
  viewAllButtonText: {
    color: '#3b82f6',
    fontSize: 14,
    fontWeight: '500',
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
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: '#3b82f6',
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
}); 