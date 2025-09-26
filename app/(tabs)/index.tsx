import { StyleSheet, Text, View, ScrollView, Pressable, RefreshControl, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useFocusEffect, router } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import { useNotifications } from '../../contexts/NotificationContext';
import EventCard from '../../components/EventCard';
import { FontAwesome5 } from '@expo/vector-icons';
import { useCallback, useState, useMemo, useEffect } from 'react';

export default function Home() {
  const { 
    events, 
    userEvents, 
    getRecentEvents, 
    getUpcomingEvents, 
    getNewEvents, 
    refreshEvents, 
    refreshUserEvents, 
    loadMoreEvents,
    loadMoreUserEvents,
    isNewEvent,
    hasMoreEvents,
    hasMoreUserEvents,
    loading: contextLoading,
    loadingMore
  } = useEvents();
  const { unreadCount } = useNotifications();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date());
  const userName = "Ethan"; // TODO: Replace with actual user data

  // Get recent and upcoming events with better sorting
  const recentEvents = useMemo(() => getRecentEvents(10), [getRecentEvents]);
  const upcomingEvents = useMemo(() => getUpcomingEvents(8), [getUpcomingEvents]);
  
  // Get newly created events using the context function
  const newEvents = useMemo(() => getNewEvents(5), [getNewEvents]);

  // Debug: Log the events data to see what we're receiving
  useEffect(() => {
    console.log('🏠 Home Screen - Events Data:');
    console.log('📊 Total events:', events.length);
    console.log('👤 User events:', userEvents.length);
    console.log('📅 Upcoming events:', upcomingEvents.length);
    console.log('🆕 New events:', newEvents.length);
    console.log('⏰ Last refresh:', formatLastRefresh(lastRefreshTime));
    console.log('🔄 Loading states:', { contextLoading, loadingMore, refreshing });
    
    if (events.length > 0) {
      console.log('📋 Sample event data:', JSON.stringify(events[0], null, 2));
    }
    
    if (userEvents.length > 0) {
      console.log('👤 Sample user event data:', JSON.stringify(userEvents[0], null, 2));
    }
  }, [events, userEvents, upcomingEvents, newEvents, lastRefreshTime, contextLoading, loadingMore, refreshing]);

  // Use userEvents from context instead of filtering

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setError(null);
    try {
      // Refresh events data
      await Promise.all([refreshEvents(), refreshUserEvents()]);
      setLastRefreshTime(new Date());
      // Simulate a small delay for better UX
      await new Promise(resolve => setTimeout(resolve, 500));
    } catch (err) {
      setError('Failed to refresh events. Please try again.');
      console.error('Refresh error:', err);
    } finally {
      setRefreshing(false);
    }
  }, [refreshEvents, refreshUserEvents]);

  // Refresh events when screen comes into focus (only if not already loading)
  useFocusEffect(
    useCallback(() => {
      if (!contextLoading && !loadingMore) {
        console.log('🔄 Screen focused - refreshing events');
        refreshEvents();
        refreshUserEvents();
        setLastRefreshTime(new Date());
      }
    }, [refreshEvents, refreshUserEvents, contextLoading, loadingMore])
  );

  // Smart auto-refresh - only if user is active and not already loading
  useEffect(() => {
    const interval = setInterval(() => {
      if (!contextLoading && !loadingMore) {
        // Only auto-refresh if we haven't refreshed in the last 2 minutes
        const timeSinceLastRefresh = Date.now() - lastRefreshTime.getTime();
        if (timeSinceLastRefresh > 120000) { // 2 minutes
          console.log('⏰ Auto-refresh triggered (2+ minutes since last refresh)');
          refreshEvents();
          refreshUserEvents();
          setLastRefreshTime(new Date());
        } else {
          console.log('⏰ Auto-refresh skipped (too recent)');
        }
      }
    }, 120000); // Check every 2 minutes

    return () => clearInterval(interval);
  }, [refreshEvents, refreshUserEvents, contextLoading, loadingMore, lastRefreshTime]);

  // Initial load only once on mount
  useEffect(() => {
    console.log('🚀 Initial load - fetching events');
    refreshEvents();
    refreshUserEvents();
  }, []); // Empty dependency array - only run once

  // Test API connection on mount (only if user is authenticated)
  useEffect(() => {
    const testConnection = async () => {
      try {
        const { apiService } = await import('../../services/api');
        // Only test connection if user is authenticated
        if (apiService.isAuthenticated()) {
          const isConnected = await apiService.testConnection();
          if (!isConnected) {
            setError('Unable to connect to the server. Please check your internet connection.');
          }
        }
      } catch (err) {
        console.error('API connection test failed:', err);
        // Don't show error for connection test failures, just log them
        console.log('API connection test failed, but continuing with app...');
      }
    };
    
    testConnection();
  }, []);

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

  const renderEventCard = ({ item: event, index }: { item: any; index: number }) => (
    <View style={styles.cardContainer}>
      <EventCard event={event} size="large" />
    </View>
  );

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
            <View style={styles.headerActions}>
              <Pressable 
                style={styles.notificationButton}
                onPress={() => router.push('/(app)/notifications')}
              >
                <FontAwesome5 name="bell" size={20} color="#ffffff" />
                {unreadCount > 0 && (
                  <View style={styles.notificationBadge}>
                    <Text style={styles.notificationText}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                )}
              </Pressable>
            </View>
          </View>
          <Text style={styles.greeting}>Hello, {userName}</Text>
          <Text style={styles.lastUpdated}>
            Last updated: {formatLastRefresh(lastRefreshTime)}
          </Text>
        </View>

        <View style={styles.content}>
          {error && (
            <View style={styles.errorState}>
              <FontAwesome5 name="exclamation-triangle" size={32} color="#ef4444" />
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryButton} onPress={onRefresh}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </Pressable>
            </View>
          )}
          
          {contextLoading && !refreshing && (
            <View style={styles.loadingState}>
              <FontAwesome5 name="spinner" size={32} color="#3b82f6" />
              <Text style={styles.loadingText}>Loading events...</Text>
            </View>
          )}
          
          {!contextLoading && !error && events.length === 0 && userEvents.length === 0 ? (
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
          ) : !contextLoading && !error ? (
            <>
              {/* My Events Section - Stacked Cards */}
              {userEvents.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionInfo}>
                      <Text style={styles.sectionTitle}>🎯 My Events</Text>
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
                  <FlatList
                    data={userEvents}
                    renderItem={renderEventCard}
                    keyExtractor={(item) => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalScrollContainer}
                    snapToInterval={320} // Card width + margin
                    decelerationRate="fast"
                    snapToAlignment="start"
                    onEndReached={() => {
                      if (hasMoreUserEvents && !loadingMore) {
                        loadMoreUserEvents();
                      }
                    }}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={
                      loadingMore ? (
                        <View style={styles.loadingMoreContainer}>
                          <FontAwesome5 name="spinner" size={16} color="#3b82f6" />
                          <Text style={styles.loadingMoreText}>Loading more...</Text>
                        </View>
                      ) : null
                    }
                  />
                </View>
              )}

              {/* Upcoming Events Section - Stacked Cards */}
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
                  <FlatList
                    data={upcomingEvents}
                    renderItem={renderEventCard}
                    keyExtractor={(item) => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalScrollContainer}
                    snapToInterval={320}
                    decelerationRate="fast"
                    snapToAlignment="start"
                    onEndReached={() => {
                      if (hasMoreEvents && !loadingMore) {
                        loadMoreEvents();
                      }
                    }}
                    onEndReachedThreshold={0.5}
                    ListFooterComponent={
                      loadingMore ? (
                        <View style={styles.loadingMoreContainer}>
                          <FontAwesome5 name="spinner" size={16} color="#3b82f6" />
                          <Text style={styles.loadingMoreText}>Loading more...</Text>
                        </View>
                      ) : null
                    }
                  />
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
          ) : null}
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  appTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  notificationButton: {
    position: 'relative',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: -5,
    right: -5,
    backgroundColor: '#ef4444',
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#18181b',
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
    gap: 32,
  },
  section: {
    gap: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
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
  horizontalScrollContainer: {
    paddingHorizontal: 20,
    gap: 16,
  },
  cardContainer: {
    width: 300,
    marginRight: 16,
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
  errorState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#ef4444',
    textAlign: 'center',
    fontWeight: '500',
  },
  retryButton: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 16,
  },
  loadingText: {
    fontSize: 16,
    color: '#3b82f6',
    fontWeight: '500',
  },
  loadingMoreContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  loadingMoreText: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: '500',
  },
}); 