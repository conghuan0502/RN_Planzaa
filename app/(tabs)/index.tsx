import { StyleSheet, Text, View, ScrollView, Pressable, RefreshControl, FlatList, TextInput, Alert, Image, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Link, useFocusEffect, router } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useAuth } from '../../contexts/AuthContext';
import { EventCard } from '../../components/event';
import { FontAwesome5 } from '@expo/vector-icons';
import { useCallback, useState, useMemo, useEffect } from 'react';
import { RsvpSelectModal } from '../../components/modals';
import * as ImagePicker from 'expo-image-picker';
import RNQRGenerator from 'rn-qr-generator';
import Animated, { FadeInDown, FadeInUp, FadeIn, ZoomIn, SlideInRight, Layout, LinearTransition } from 'react-native-reanimated';

export default function Home() {
  const {
    events,
    userEvents,
    getRecentEvents,
    getUpcomingEvents,
    getPastEvents,
    getJoinedEvents,
    getNewEvents,
    refreshEvents,
    refreshUserEvents,
    loadMoreEvents,
    loadMoreUserEvents,
    joinEventByInviteLink,
    isNewEvent,
    hasMoreEvents,
    hasMoreUserEvents,
    loading: contextLoading,
    loadingMore
  } = useEvents();
  const { unreadCount } = useNotifications();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastRefreshTime, setLastRefreshTime] = useState<Date>(new Date());
  const [inviteLink, setInviteLink] = useState('');
  const [joiningEvent, setJoiningEvent] = useState(false);
  const [showRsvpModal, setShowRsvpModal] = useState(false);
  const [pendingInviteLink, setPendingInviteLink] = useState<string | null>(null);
  const [scanningQR, setScanningQR] = useState(false);
  const [joinMethod, setJoinMethod] = useState<'link' | 'qr'>('link');

  // Get recent and upcoming events with better sorting
  const recentEvents = useMemo(() => getRecentEvents(10), [getRecentEvents]);
  const upcomingEvents = useMemo(() => getUpcomingEvents(8), [getUpcomingEvents]);
  const pastEvents = useMemo(() => getPastEvents(8), [getPastEvents]);
  const joinedEvents = useMemo(() => getJoinedEvents(10), [getJoinedEvents]);

  // Get newly created events using the context function
  const newEvents = useMemo(() => getNewEvents(5), [getNewEvents]);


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
          refreshEvents();
          refreshUserEvents();
          setLastRefreshTime(new Date());
        }
      }
    }, 120000); // Check every 2 minutes

    return () => clearInterval(interval);
  }, [refreshEvents, refreshUserEvents, contextLoading, loadingMore, lastRefreshTime]);

  // Initial load only once on mount
  useEffect(() => {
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

  // Handle joining event via invite link
  const handleJoinEvent = useCallback(async () => {
    if (!inviteLink.trim()) {
      Alert.alert('Invalid Link', 'Please enter a valid invite link.');
      return;
    }

    setJoiningEvent(true);
    setError(null);

    try {
      const joinedEvent = await joinEventByInviteLink(inviteLink.trim());
      setInviteLink('');

      console.log('📋 Joined event via paste link:', joinedEvent);
      const eventTitle = joinedEvent?.title || 'the event';
      const eventId = joinedEvent?.id || joinedEvent?._id;

      Alert.alert(
        'Success!',
        `You've successfully joined "${eventTitle}"!`,
        [
          {
            text: 'View Event',
            onPress: () => router.push(`/(app)/event-detail?eventId=${eventId}`)
          },
          { text: 'OK' }
        ]
      );
    } catch (err: any) {
      console.error('Failed to join event:', err);
      const message = String(err?.message || '').toLowerCase();
      if (message.includes('rsvp status is required') || message.includes('rsvp')) {
        // Prompt user to pick an RSVP status then retry
        setPendingInviteLink(inviteLink.trim());
        setShowRsvpModal(true);
        // Don't show error alert, just open the RSVP modal
      } else {
        const errorMessage = err?.message || 'Failed to join event. Please check the invite link and try again.';
        setError(errorMessage);
        Alert.alert('Error', errorMessage);
      }
    } finally {
      setJoiningEvent(false);
    }
  }, [inviteLink, joinEventByInviteLink]);

  const handleConfirmRsvp = useCallback(async (status: 'yes' | 'no' | 'maybe') => {
    if (!pendingInviteLink) return;
    try {
      setShowRsvpModal(false);
      setJoiningEvent(true);
      const joinedEvent = await joinEventByInviteLink(pendingInviteLink, status);
      setInviteLink('');
      setPendingInviteLink(null);

      console.log('📋 Joined event with RSVP:', joinedEvent);
      const eventTitle = joinedEvent?.title || 'the event';
      const eventId = joinedEvent?.id || joinedEvent?._id;

      Alert.alert(
        'Success!',
        `You've successfully joined "${eventTitle}"!`,
        [
          {
            text: 'View Event',
            onPress: () => router.push(`/(app)/event-detail?eventId=${eventId}`)
          },
          { text: 'OK' }
        ]
      );
    } catch (err: any) {
      const errorMessage = err?.message || 'Failed to join event. Please try again.';
      setError(errorMessage);
      Alert.alert('Error', errorMessage);
    } finally {
      setJoiningEvent(false);
    }
  }, [pendingInviteLink, joinEventByInviteLink]);

  const handleScanQRCode = useCallback(async () => {
    try {
      setScanningQR(true);

      // Request media library permissions
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant permission to access your photo library.');
        setScanningQR(false);
        return;
      }

      // Pick an image
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if (result.canceled) {
        setScanningQR(false);
        return;
      }

      // Get the image URI
      const imageUri = result.assets[0].uri;

      // Detect QR code from the image using rn-qr-generator
      const response = await RNQRGenerator.detect({
        uri: imageUri,
      });

      if (response && response.values && response.values.length > 0) {
        const qrCodeData = response.values[0];
        console.log('QR Code detected:', qrCodeData);

        Alert.alert(
          'QR Code Detected',
          'Would you like to join this event?',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Join',
              onPress: async () => {
                // Join directly with the scanned QR code data
                try {
                  setJoiningEvent(true);
                  const joinedEvent = await joinEventByInviteLink(qrCodeData.trim());
                  setInviteLink('');

                  console.log('📋 Joined event object:', joinedEvent);
                  console.log('📋 Event title:', joinedEvent?.title);
                  console.log('📋 Event id:', joinedEvent?.id);

                  const eventTitle = joinedEvent?.title || 'the event';
                  const eventId = joinedEvent?.id || joinedEvent?._id;

                  Alert.alert(
                    'Success!',
                    `You've successfully joined "${eventTitle}"!`,
                    [
                      {
                        text: 'View Event',
                        onPress: () => router.push(`/(app)/event-detail?eventId=${eventId}`)
                      },
                      { text: 'OK' }
                    ]
                  );
                } catch (err: any) {
                  console.error('Failed to join event via QR:', err);
                  const message = String(err?.message || '').toLowerCase();
                  if (message.includes('rsvp status is required') || message.includes('rsvp')) {
                    // Prompt user to pick an RSVP status then retry
                    setPendingInviteLink(qrCodeData.trim());
                    setShowRsvpModal(true);
                  } else {
                    const errorMessage = err?.message || 'Failed to join event. Please check the QR code and try again.';
                    Alert.alert('Error', errorMessage);
                  }
                } finally {
                  setJoiningEvent(false);
                }
              },
            },
          ]
        );
      } else {
        Alert.alert('No QR Code Found', 'Please try again with a clearer image containing a QR code.');
      }
    } catch (error: any) {
      console.error('Error scanning QR code:', error);
      Alert.alert('Error', error?.message || 'Failed to scan QR code. Please try again.');
    } finally {
      setScanningQR(false);
    }
  }, [handleJoinEvent]);

  const renderEventCard = ({ item: event, index }: { item: any; index: number }) => (
    <Animated.View
      entering={SlideInRight.delay(index * 100).duration(400).springify()}
      style={styles.cardContainer}
    >
      <EventCard event={event} size="large" />
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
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
        <Animated.View entering={FadeInDown.duration(600).springify()} style={styles.header}>
          <Animated.View entering={FadeInUp.delay(100).duration(500)} style={styles.headerTop}>
            <Text style={styles.appTitle}>Planzaa</Text>
            <View style={styles.headerActions}>
              <Animated.View entering={ZoomIn.delay(200).duration(500)}>
                <Pressable
                  style={styles.notificationButton}
                  onPress={() => router.push('/(app)/notifications')}
                >
                  <FontAwesome5 name="bell" size={20} color="#ffffff" />
                  {unreadCount > 0 && (
                    <Animated.View entering={ZoomIn.duration(300)} style={styles.notificationBadge}>
                      <Text style={styles.notificationText}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </Text>
                    </Animated.View>
                  )}
                </Pressable>
              </Animated.View>
            </View>
          </Animated.View>

          <Animated.Text entering={FadeInUp.delay(200).duration(500)} style={styles.greeting}>
            Hello, {user?.name || 'there'}
          </Animated.Text>
          <Animated.Text entering={FadeInUp.delay(300).duration(500)} style={styles.lastUpdated}>
            Last updated: {formatLastRefresh(lastRefreshTime)}
          </Animated.Text>
        </Animated.View>

        <View style={styles.content}>
          {/* Join Event Section with Toggle */}
          <Animated.View entering={FadeInDown.delay(400).duration(600).springify()} style={styles.inviteSection}>
            <View style={styles.inviteHeader}>
              <Text style={styles.inviteTitle}>Join Event</Text>
            </View>

            {/* Toggle Buttons */}
            <View style={styles.toggleContainer}>
              <Pressable
                style={[styles.toggleButton, joinMethod === 'link' && styles.toggleButtonActive]}
                onPress={() => setJoinMethod('link')}
              >
                <FontAwesome5
                  name="link"
                  size={16}
                  color={joinMethod === 'link' ? '#ffffff' : '#71717a'}
                />
                <Text style={[styles.toggleButtonText, joinMethod === 'link' && styles.toggleButtonTextActive]}>
                  Paste Link
                </Text>
              </Pressable>

              <Pressable
                style={[styles.toggleButton, joinMethod === 'qr' && styles.toggleButtonActive]}
                onPress={() => setJoinMethod('qr')}
              >
                <FontAwesome5
                  name="qrcode"
                  size={16}
                  color={joinMethod === 'qr' ? '#ffffff' : '#71717a'}
                />
                <Text style={[styles.toggleButtonText, joinMethod === 'qr' && styles.toggleButtonTextActive]}>
                  Scan QR Code
                </Text>
              </Pressable>
            </View>

            {/* Content based on selected method */}
            {joinMethod === 'link' ? (
              <View style={styles.methodContent}>
                <View style={styles.inviteInputContainer}>
                  <TextInput
                    style={styles.inviteInput}
                    placeholder="Paste invite link here..."
                    placeholderTextColor="#71717a"
                    value={inviteLink}
                    onChangeText={setInviteLink}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    returnKeyType="join"
                    onSubmitEditing={handleJoinEvent}
                    editable={!joiningEvent}
                  />
                  <Pressable
                    style={[styles.joinButton, joiningEvent && styles.joinButtonDisabled]}
                    onPress={handleJoinEvent}
                    disabled={joiningEvent || !inviteLink.trim()}
                  >
                    {joiningEvent ? (
                      <ActivityIndicator size="small" color="#ffffff" />
                    ) : (
                      <FontAwesome5 name="arrow-right" size={16} color="#ffffff" />
                    )}
                  </Pressable>
                </View>
              </View>
            ) : (
              <View style={styles.methodContent}>
                <Pressable
                  style={[styles.qrScanButton, scanningQR && styles.joinButtonDisabled]}
                  onPress={handleScanQRCode}
                  disabled={scanningQR}
                >
                  {scanningQR ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <FontAwesome5 name="images" size={20} color="#ffffff" />
                  )}
                  <Text style={styles.qrScanButtonText}>
                    {scanningQR ? 'Scanning...' : 'Choose QR Code from Gallery'}
                  </Text>
                </Pressable>
              </View>
            )}
          </Animated.View>

          {error && (
            <Animated.View entering={FadeIn.duration(400)} style={styles.errorState}>
              <FontAwesome5 name="exclamation-triangle" size={32} color="#ef4444" />
              <Text style={styles.errorText}>{error}</Text>
              <Pressable style={styles.retryButton} onPress={onRefresh}>
                <Text style={styles.retryButtonText}>Retry</Text>
              </Pressable>
            </Animated.View>
          )}

          {contextLoading && !refreshing && (
            <Animated.View entering={FadeIn.duration(400)} style={styles.loadingState}>
              <FontAwesome5 name="spinner" size={32} color="#3b82f6" />
              <Text style={styles.loadingText}>Loading events...</Text>
            </Animated.View>
          )}

          {!contextLoading && !error && events.length === 0 && userEvents.length === 0 ? (
            <Animated.View entering={FadeInDown.duration(600).springify()} style={styles.emptyState}>
              <FontAwesome5 name="calendar-plus" size={48} color="#71717a" />
              <Text style={styles.emptyStateTitle}>No Events Yet</Text>
              <Text style={styles.emptyStateText}>Create your first event to get started!</Text>
              <Link href="/(tabs)/create" asChild>
                <Pressable style={styles.createButton}>
                  <Text style={styles.createButtonText}>Create Event</Text>
                </Pressable>
              </Link>
            </Animated.View>
          ) : !contextLoading && !error ? (
            <>
              {/* My Events Section - Stacked Cards */}
              {userEvents.length > 0 && (
                <Animated.View entering={FadeInDown.delay(500).duration(600).springify()} style={styles.section}>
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
                    keyExtractor={(item, idx) => (item?.id || item?._id || String(idx))}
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
                </Animated.View>
              )}

              {/* Joined Events Section - Stacked Cards */}
              {joinedEvents.length > 0 && (
                <Animated.View entering={FadeInDown.delay(600).duration(600).springify()} style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionInfo}>
                      <Text style={styles.sectionTitle}>🎟️ Joined Events</Text>
                      <Text style={styles.eventCount}>
                        {joinedEvents.length} event{joinedEvents.length !== 1 ? 's' : ''} you're attending
                      </Text>
                    </View>
                  </View>
                  <FlatList
                    data={joinedEvents}
                    renderItem={renderEventCard}
                    keyExtractor={(item, idx) => (item?.id || item?._id || String(idx))}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalScrollContainer}
                    snapToInterval={320}
                    decelerationRate="fast"
                    snapToAlignment="start"
                  />
                </Animated.View>
              )}

              {/* Upcoming Events Section - Stacked Cards */}
              <Animated.View entering={FadeInDown.delay(700).duration(600).springify()} style={styles.section}>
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
                    keyExtractor={(item, idx) => (item?.id || item?._id || String(idx))}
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
              </Animated.View>

              {/* Past Events Section - Stacked Cards */}
              {pastEvents.length > 0 && (
                <Animated.View entering={FadeInDown.delay(800).duration(600).springify()} style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionInfo}>
                      <Text style={styles.sectionTitle}>📅 Past Events</Text>
                      <Text style={styles.eventCount}>
                        {pastEvents.length} event{pastEvents.length !== 1 ? 's' : ''} you attended
                      </Text>
                    </View>
                  </View>
                  <FlatList
                    data={pastEvents}
                    renderItem={renderEventCard}
                    keyExtractor={(item, idx) => (item?.id || item?._id || String(idx))}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalScrollContainer}
                    snapToInterval={320}
                    decelerationRate="fast"
                    snapToAlignment="start"
                  />
                </Animated.View>
              )}

              {/* All Events Section */}
              {events.length > 8 && (
                <Animated.View entering={FadeInDown.delay(900).duration(600).springify()} style={styles.section}>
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
                </Animated.View>
              )}
            </>
          ) : null}
        </View>
      </ScrollView>

      {/* Floating Action Button for Quick Event Creation */}
      <Animated.View entering={ZoomIn.delay(1000).duration(500).springify()}>
        <Link href="/(tabs)/create" asChild>
          <Pressable style={styles.fab}>
            <FontAwesome5 name="plus" size={20} color="#ffffff" />
          </Pressable>
        </Link>
      </Animated.View>
      <RsvpSelectModal
        visible={showRsvpModal}
        onClose={() => setShowRsvpModal(false)}
        onConfirm={handleConfirmRsvp}
      />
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
  scrollViewContent: {
    paddingBottom: 120,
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
  inviteSection: {
    backgroundColor: '#27272a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  inviteHeader: {
    marginBottom: 16,
  },
  inviteTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  toggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#18181b',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
    gap: 4,
  },
  toggleButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  toggleButtonActive: {
    backgroundColor: '#3b82f6',
  },
  toggleButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#71717a',
  },
  toggleButtonTextActive: {
    color: '#ffffff',
  },
  methodContent: {
    marginTop: 4,
  },
  inviteInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  inviteInput: {
    flex: 1,
    backgroundColor: '#18181b',
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  joinButton: {
    backgroundColor: '#3b82f6',
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinButtonDisabled: {
    opacity: 0.5,
  },
  qrScanButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 10,
  },
  qrScanButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
}); 