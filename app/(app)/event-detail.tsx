import React, { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, Pressable, Alert, Share, Linking, TouchableOpacity, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import { useAuth } from '../../contexts/AuthContext';
import { Event } from '../../types/event';
import weatherService from '../../services/weatherService';
import { getPosterUrl, hasValidPoster } from '../../utils/posterUtils';
import { ShareEventModal } from '../../components/event';
import {
  HostAnnouncementModal,
  TodoListModal,
  ImageAlbumModal,
  ParticipantsModal,
  ReminderModal
} from '../../components/modals';
import eventService from '../../services/eventService';
import { calendarService } from '../../services/calendarService';
import { localNotificationService } from '../../services/localNotificationService';

// Animated Pressable Component
const AnimatedPressable = ({ children, onPress, style, disabled, ...props }: any) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      disabled={disabled}
      {...props}
    >
      <Animated.View style={[style, { transform: [{ scale: scaleAnim }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
};

export default function EventDetail() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const { events, refreshEvents } = useEvents();
  const { user, isLoading: isUserLoading } = useAuth();
  const [rsvpStatus, setRsvpStatus] = useState<'Yes' | 'No' | 'Maybe' | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [todos, setTodos] = useState<any[]>([]);
  const [todoStats, setTodoStats] = useState<any>(null);
  const [isLoadingTodos, setIsLoadingTodos] = useState(false);
  const [isTodoModalOpen, setIsTodoModalOpen] = useState(false);
  const [isAlbumModalOpen, setIsAlbumModalOpen] = useState(false);
  const [isParticipantsModalOpen, setIsParticipantsModalOpen] = useState(false);
  const [isReminderModalOpen, setIsReminderModalOpen] = useState(false);
  const [hasReminder, setHasReminder] = useState(false);

  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const heroScaleAnim = useRef(new Animated.Value(0.95)).current;

  // Fetch todos from API
  const fetchTodos = useCallback(async () => {
    if (!eventId) return;

    console.log('🔄 Fetching todos for event:', eventId);
    try {
      setIsLoadingTodos(true);
      const response = await eventService.getTodos(eventId);
      console.log('📥 Received todos:', {
        count: response.todos?.length || 0,
        stats: response.stats,
        todos: response.todos
      });
      setTodos(response.todos || []);
      setTodoStats(response.stats || null);
      console.log('✅ Todos state updated');
    } catch (error) {
      console.error('❌ Failed to fetch todos:', error);
      setTodos([]);
      setTodoStats(null);
    } finally {
      setIsLoadingTodos(false);
    }
  }, [eventId]);

  const handleToggleTodo = async (todoId: string, currentCompleted: boolean) => {
    if (!eventId) return;

    try {
      // Optimistically update UI
      setTodos(prevTodos =>
        prevTodos.map(todo =>
          todo._id === todoId ? { ...todo, completed: !currentCompleted } : todo
        )
      );

      // Update on server
      await eventService.updateTodo(eventId, todoId, { completed: !currentCompleted });

      // Refresh todos to get updated stats
      await fetchTodos();
    } catch (error: any) {
      console.error('Error toggling todo:', error);
      // Revert optimistic update on error
      setTodos(prevTodos =>
        prevTodos.map(todo =>
          todo._id === todoId ? { ...todo, completed: currentCompleted } : todo
        )
      );
      Alert.alert('Error', 'Failed to update todo. Please try again.');
    }
  };

  // Find the event by ID
  const event = events.find(e => e.id === eventId);

  // Check if reminder is set for this event
  const checkReminder = useCallback(async () => {
    if (!eventId) return;
    const hasReminderSet = await localNotificationService.hasReminder(eventId);
    setHasReminder(hasReminderSet);
  }, [eventId]);

  // Refresh events when screen comes into focus to ensure fresh data
  useFocusEffect(
    useCallback(() => {
      refreshEvents();
      // Only fetch todos if the event has todo list enabled
      if (event?.hasTodoList) {
        fetchTodos();
      }
      // Check if reminder is set
      checkReminder();
    }, [refreshEvents, fetchTodos, checkReminder, event?.hasTodoList])
  );

  // Check if current user is the host
  // Only check creator._id since organizer seems to be a name, not an ID
  // Wait for user to be loaded before checking
  const isHost = !isUserLoading && user?.id && event?.creator?._id === user?.id;

  // Filter out the creator from participants list to avoid counting them twice
  const filteredParticipants = useMemo(() => {
    if (!event?.participants || !event?.creator) return event?.participants || [];

    return event.participants.filter((p) => {
      const participantUserId = p.user?.user?._id || p.user?._id || p.user?.id;
      const creatorId = event.creator._id;
      return participantUserId !== creatorId;
    });
  }, [event?.participants, event?.creator]);

  // Total participant count (filtered participants + creator)
  const totalParticipantCount = filteredParticipants.length + (event?.creator ? 1 : 0);

  // Initialize RSVP status from event data
  useEffect(() => {
    if (event && user) {
      // Find current user in participants list
      const userParticipant = event.participants?.find(
        (p) => p.user?._id === user._id || p.user?._id === user.id
      );

      if (userParticipant) {
        // Map API status (lowercase) to UI status (capitalized)
        const statusMap: { [key: string]: 'Yes' | 'No' | 'Maybe' } = {
          yes: 'Yes',
          no: 'No',
          maybe: 'Maybe',
        };
        setRsvpStatus(statusMap[userParticipant.status] || null);
      } else if (event.rsvpOption) {
        // Fallback to event.rsvpOption if available
        setRsvpStatus(event.rsvpOption);
      }
    }
  }, [event, user]);

  // Trigger entrance animations when event loads
  useEffect(() => {
    if (event) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.spring(heroScaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 7,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [event]);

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

  // Weather logic
  const eventDateTime = useMemo(() => {
    if (!event?.startDate) return null;
    const baseDate = new Date(event.startDate);
    if (isNaN(baseDate.getTime())) return null;
    if (event.startTime) {
      const match = event.startTime.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
      if (match) {
        let hours = parseInt(match[1], 10);
        const minutes = parseInt(match[2] || '0', 10);
        const isPM = match[3].toUpperCase() === 'PM';
        if (hours === 12) hours = isPM ? 12 : 0; else if (isPM) hours += 12;
        baseDate.setHours(hours, minutes, 0, 0);
      }
    }
    return baseDate;
  }, [event]);

  const isWeatherEligible = useMemo(() => {
    if (!event?.hasWeather) return false;
    if (!event.location?.coordinates?.lat || !event.location?.coordinates?.lon) return false;
    if (!eventDateTime) return false;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const msPerDay = 1000 * 60 * 60 * 24;
    const diffDays = Math.floor((eventDateTime.getTime() - startOfToday.getTime()) / msPerDay);
    return diffDays >= 0 && diffDays <= 7;
  }, [event, eventDateTime]);

  const [isWeatherLoading, setIsWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherData, setWeatherData] = useState<any>(null);
  const [selectedForecast, setSelectedForecast] = useState<any>(null);

  useEffect(() => {
    let isCancelled = false;
    async function fetchWeather() {
      if (!isWeatherEligible) return;
      setIsWeatherLoading(true);
      setWeatherError(null);
      try {
        // Build start/end (YYYY-MM-DD)
        const start = new Date(eventDateTime!);
        const end = new Date(eventDateTime!);
        const toYMD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const startDate = toYMD(start);
        const endDate = toYMD(end);
        const forecast = await weatherService.getForecast(event!.location!.coordinates.lat, event!.location!.coordinates.lon, startDate, endDate);
        if (isCancelled) return;
        setWeatherData(forecast);
      } catch (e: any) {
        if (isCancelled) return;
        setWeatherError('Failed to load weather');
      } finally {
        if (!isCancelled) setIsWeatherLoading(false);
      }
    }
    fetchWeather();
    return () => { isCancelled = true; };
  }, [isWeatherEligible, event]);

  useEffect(() => {
    if (!weatherData || !eventDateTime) {
      setSelectedForecast(null);
      return;
    }
    // Data shape now:
    // { location: { lat, lon, name }, dateRange: { start, end }, daily: [...], hourly: [...] }
    let best: any = null;
    if (Array.isArray(weatherData.hourly) && weatherData.hourly.length > 0) {
      const target = eventDateTime.getTime();
      best = weatherData.hourly.reduce((acc: any, cur: any) => {
        const tsStr = cur.time;
        const ts = tsStr ? new Date(tsStr).getTime() : 0;
        if (!ts) return acc;
        if (!acc) return cur;
        const prevStr = acc.time;
        const prevTs = prevStr ? new Date(prevStr).getTime() : 0;
        return Math.abs(ts - target) < Math.abs(prevTs - target) ? cur : acc;
      }, null);
    } else if (Array.isArray(weatherData.daily) && weatherData.daily.length > 0) {
      const eventDay = new Date(eventDateTime);
      eventDay.setHours(0, 0, 0, 0);
      best = weatherData.daily.find((d: any) => {
        const day = new Date(d.date);
        day.setHours(0, 0, 0, 0);
        return day.getTime() === eventDay.getTime();
      }) || weatherData.daily[0];
    }
    setSelectedForecast(best);
  }, [weatherData, eventDateTime]);

  function renderForecastRow() {
    const isHourly = typeof selectedForecast?.temperature === 'number' || typeof selectedForecast?.time === 'string';
    const temp = isHourly ? selectedForecast?.temperature : undefined;
    const maxTemp = !isHourly ? selectedForecast?.maxTemp : undefined;
    const minTemp = !isHourly ? selectedForecast?.minTemp : undefined;
    const desc = selectedForecast?.weatherDescription;
    const pop = selectedForecast?.precipitationProbability;
    const humidity = selectedForecast?.humidity;
    const wind = selectedForecast?.windSpeed;

    return (
      <View style={styles.weatherRow}>
        <View style={styles.weatherIconCircle}>
          <FontAwesome5 name="cloud-sun" size={16} color="#60a5fa" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.infoText}>
            {typeof temp === 'number' && `${Math.round(temp)}°`}
            {typeof temp !== 'number' && typeof maxTemp === 'number' && typeof minTemp === 'number' && `H ${Math.round(maxTemp)}° / L ${Math.round(minTemp)}°`}
            {desc ? ` • ${String(desc).charAt(0).toUpperCase()}${String(desc).slice(1)}` : ''}
          </Text>
          {(typeof pop !== 'undefined' || typeof humidity !== 'undefined' || typeof wind !== 'undefined') && (
            <Text style={[styles.infoText, { color: '#a1a1aa', fontSize: 14 }]}>
              {typeof pop !== 'undefined' ? `Precip ${Math.round(pop)}%` : ''}
              {typeof pop !== 'undefined' && typeof humidity !== 'undefined' ? ' • ' : ''}
              {typeof humidity !== 'undefined' ? `Humidity ${Math.round(humidity)}%` : ''}
              {(typeof pop !== 'undefined' || typeof humidity !== 'undefined') && typeof wind !== 'undefined' ? ' • ' : ''}
              {typeof wind !== 'undefined' ? `Wind ${Math.round(wind)} km/h` : ''}
            </Text>
          )}
          {!!weatherData?.location?.name && (
            <Text style={[styles.infoText, { color: '#9ca3af', fontSize: 13 }]}>
              {typeof weatherData.location.name === 'string' ? weatherData.location.name : JSON.stringify(weatherData.location.name)}
            </Text>
          )}
        </View>
      </View>
    );
  }

  const handleRSVP = async (status: 'Yes' | 'No' | 'Maybe') => {
    if (!event || !user) return;

    try {
      // Optimistically update UI
      setRsvpStatus(status);

      // Map UI status to API status (lowercase)
      const apiStatus = status.toLowerCase() as 'yes' | 'no' | 'maybe';

      // Debug logging
      console.log('🔍 RSVP Debug - User ID:', user._id || user.id);
      console.log('🔍 RSVP Debug - Participants:', event.participants?.map(p => ({
        userId: p.user?._id,
        nestedUserId: p.user?.user?._id,
        status: p.status
      })));

      // Check if user is already a participant - handle nested user structure
      const isParticipant = event.participants?.some((p) => {
        // The actual user ID is in the nested user.user._id field
        const participantUserId = p.user?.user?._id || p.user?._id;
        const currentUserId = user._id || user.id;
        const match = participantUserId === currentUserId;
        console.log('🔍 Comparing:', { participantUserId, currentUserId, match });
        return match;
      });

      console.log('🔍 RSVP Debug - Is Participant:', isParticipant);

      // Use appropriate endpoint based on participation status
      let updatedEvent;
      if (isParticipant) {
        // User is already a participant, update their RSVP
        console.log('📝 Updating RSVP status for existing participant');
        updatedEvent = await eventService.updateRSVP(event.id, apiStatus);
        console.log('✅ RSVP API Response:', JSON.stringify(updatedEvent, null, 2));
        console.log('✅ RSVP updated, new participants:', updatedEvent?.participants?.map(p => ({
          userId: typeof p.user === 'string' ? p.user : (p.user?.user?._id || p.user?._id),
          status: p.status
        })));
        console.log('✅ RSVP update successful - status changed to:', apiStatus);
      } else {
        // User is not a participant yet, join the event
        console.log('➕ Joining event as new participant');
        updatedEvent = await eventService.joinEvent(event.id, apiStatus);
        console.log('✅ Join API Response:', JSON.stringify(updatedEvent, null, 2));
      }

      // Force refresh events list to get updated participants (bypass throttle)
      console.log('🔄 Force refreshing events list...');
      await refreshEvents(true);

      Alert.alert(
        'RSVP Updated',
        `You have RSVP'd: ${status}`,
        [{ text: 'OK' }]
      );
    } catch (error: any) {
      console.error('Error updating RSVP:', error);
      // Revert optimistic update on error
      setRsvpStatus(null);
      Alert.alert('Error', 'Failed to update RSVP. Please try again.');
    }
  };

  const handleShare = async () => {
    setIsShareOpen(true);
  };

  const handleAddToCalendar = async () => {
    if (!event) return;

    try {
      console.log('📅 Adding event to device calendar:', event.title);

      // Check if event already exists in calendar
      const startDate = new Date(event.startDate);
      const startTime = calendarService.parseTime(event.startTime);
      startDate.setHours(startTime.hours, startTime.minutes, 0, 0);

      const exists = await calendarService.isEventInCalendar(event.title, startDate);

      if (exists) {
        Alert.alert(
          'Already Added',
          'This event is already in your calendar.',
          [{ text: 'OK' }]
        );
        return;
      }

      const success = await calendarService.addEventToCalendar(event as Event);

      if (success) {
        console.log('✅ Event successfully added to calendar');
      }
    } catch (error) {
      console.error('❌ Error adding event to calendar:', error);
      Alert.alert(
        'Error',
        'Failed to add event to calendar. Please try again.',
        [{ text: 'OK' }]
      );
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

  const getRsvpColor = (status: 'Yes' | 'No' | 'Maybe' | null | undefined) => {
    switch (status) {
      case 'Yes': return '#10b981';
      case 'No': return '#ef4444';
      case 'Maybe': return '#f59e0b';
      default: return '#71717a';
    }
  };

  const getRsvpIcon = (status: 'Yes' | 'No' | 'Maybe' | null | undefined) => {
    switch (status) {
      case 'Yes': return 'check-circle';
      case 'No': return 'times-circle';
      case 'Maybe': return 'question-circle';
      default: return 'circle';
    }
  };

  const handleJoin = async () => {
    if (!event) return;
    if (event.rsvpRequired && !rsvpStatus) {
      Alert.alert('RSVP required', 'Please choose Yes, Maybe, or No to join.');
      return;
    }
    try {
      setIsJoining(true);
      // Map UI status to API status (lowercase)
      const apiStatus = rsvpStatus ? (rsvpStatus.toLowerCase() as 'yes' | 'no' | 'maybe') : undefined;
      await eventService.joinEvent(event.id, apiStatus);
      await refreshEvents();
      Alert.alert('Joined', 'You have joined this event.');
    } catch (e) {
      Alert.alert('Error', 'Failed to join event. Please try again.');
    } finally {
      setIsJoining(false);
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
            <FontAwesome5 name="share-alt" size={18} color="#ffffff" />
          </Pressable>
          {isHost && (
            <Pressable
              onPress={() => router.push({
                pathname: '/(app)/event-config',
                params: { eventId: event.id }
              })}
              style={styles.configButton}
            >
              <FontAwesome5 name="cog" size={18} color="#ffffff" />
            </Pressable>
          )}
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Event Content */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Hero Card - Poster + Title */}
          <Animated.View
            style={[
              styles.heroCard,
              {
                transform: [{ scale: heroScaleAnim }],
              },
            ]}
          >
            {/* Event Poster */}
            {hasValidPoster(event.poster) ? (
              <View style={styles.posterContainer}>
                <Image
                  source={{
                    uri: getPosterUrl(event.poster)!
                  }}
                  style={styles.posterImage}
                  resizeMode="cover"
                />
                {/* Gradient overlay for better text visibility */}
                <View style={styles.posterOverlay} />
              </View>
            ) : (
              <View style={styles.posterPlaceholder}>
                <FontAwesome5 name="image" size={48} color="#3f3f46" />
              </View>
            )}

            {/* Title and Status Section */}
            <View style={styles.heroContent}>
              {/* Status badges */}
              <View style={styles.statusBadgesRow}>
                <View style={[styles.statusBadge, event.isPublic ? styles.publicBadge : styles.privateBadge]}>
                  <FontAwesome5 name={event.isPublic ? "globe" : "lock"} size={10} color="#ffffff" />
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

              {/* Event Title */}
              <Text style={styles.heroTitle}>{event.title}</Text>
            </View>
          </Animated.View>

          {/* Date & Time Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <FontAwesome5 name="calendar-alt" size={18} color="#3b82f6" />
              <Text style={styles.cardTitle}>Date & Time</Text>
            </View>
            <View style={styles.cardContent}>
              {/* Check if multi-day event */}
              {(() => {
                const startDate = new Date(event.startDate);
                const endDate = event.endDate ? new Date(event.endDate) : null;
                const isMultiDay = endDate && startDate.toDateString() !== endDate.toDateString();

                if (isMultiDay) {
                  // Multi-day event: show start and end dates
                  return (
                    <>
                      <View style={styles.infoRow}>
                        <View style={styles.iconCircle}>
                          <FontAwesome5 name="calendar-check" size={14} color="#10b981" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.infoText, { color: '#a1a1aa', fontSize: 13, marginBottom: 2 }]}>
                            Start Date
                          </Text>
                          <Text style={styles.infoText}>
                            {startDate.toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </Text>
                          <Text style={[styles.infoText, { color: '#a1a1aa', fontSize: 14, marginTop: 4 }]}>
                            {formatTime(event.startTime)}
                          </Text>
                        </View>
                      </View>
                      <View style={styles.infoRow}>
                        <View style={styles.iconCircle}>
                          <FontAwesome5 name="calendar-times" size={14} color="#ef4444" />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.infoText, { color: '#a1a1aa', fontSize: 13, marginBottom: 2 }]}>
                            End Date
                          </Text>
                          <Text style={styles.infoText}>
                            {endDate!.toLocaleDateString('en-US', {
                              weekday: 'long',
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </Text>
                          <Text style={[styles.infoText, { color: '#a1a1aa', fontSize: 14, marginTop: 4 }]}>
                            {formatTime(event.endTime)}
                          </Text>
                        </View>
                      </View>
                      {/* Duration badge */}
                      <View style={styles.durationBadge}>
                        <FontAwesome5 name="hourglass-half" size={12} color="#8b5cf6" />
                        <Text style={styles.durationText}>
                          {Math.ceil((endDate!.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))} day event
                        </Text>
                      </View>
                    </>
                  );
                } else {
                  // Single-day event: show date and time range
                  return (
                    <>
                      <View style={styles.infoRow}>
                        <View style={styles.iconCircle}>
                          <FontAwesome5 name="calendar-day" size={14} color="#3b82f6" />
                        </View>
                        <Text style={styles.infoText}>
                          {startDate.toLocaleDateString('en-US', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </Text>
                      </View>
                      <View style={styles.infoRow}>
                        <View style={styles.iconCircle}>
                          <FontAwesome5 name="clock" size={14} color="#3b82f6" />
                        </View>
                        <Text style={styles.infoText}>
                          {formatTime(event.startTime)} - {formatTime(event.endTime)}
                        </Text>
                      </View>
                    </>
                  );
                }
              })()}
            </View>
          </View>

          {/* Location Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <FontAwesome5 name="map-marker-alt" size={18} color="#ef4444" />
              <Text style={styles.cardTitle}>Location</Text>
            </View>
            <View style={styles.cardContent}>
              <Text style={styles.locationText}>{event.location.address}</Text>
            </View>
          </View>

          {/* Description Card */}
          {event.description && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <FontAwesome5 name="align-left" size={18} color="#8b5cf6" />
                <Text style={styles.cardTitle}>Description</Text>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.descriptionText}>{event.description}</Text>
              </View>
            </View>
          )}

          {/* Spotify Playlist Card */}
          {event.spotifyPlaylist && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <FontAwesome5 name="music" size={18} color="#1DB954" />
                <Text style={styles.cardTitle}>Event Playlist</Text>
              </View>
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
          )}

          {/* Additional Details Card */}
          {(event.dressCode || event.rsvpOption) && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <FontAwesome5 name="info-circle" size={18} color="#f59e0b" />
                <Text style={styles.cardTitle}>Additional Details</Text>
              </View>
              <View style={styles.cardContent}>
                {event.dressCode && (
                  <View style={styles.infoRow}>
                    <View style={styles.iconCircle}>
                      <FontAwesome5 name="tshirt" size={14} color="#f59e0b" />
                    </View>
                    <Text style={styles.infoText}>Dress Code: {event.dressCode}</Text>
                  </View>
                )}
                {event.rsvpOption && (
                  <View style={styles.infoRow}>
                    <View style={[styles.iconCircle, { backgroundColor: getRsvpColor(event.rsvpOption) + '20' }]}>
                      <FontAwesome5
                        name={getRsvpIcon(event.rsvpOption)}
                        size={14}
                        color={getRsvpColor(event.rsvpOption)}
                      />
                    </View>
                    <Text style={styles.infoText}>
                      RSVP: <Text style={{ color: getRsvpColor(event.rsvpOption), fontWeight: '600' }}>{event.rsvpOption}</Text>
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Weather Card */}
          {event.hasWeather && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <FontAwesome5 name="cloud-sun" size={18} color="#60a5fa" />
                <Text style={styles.cardTitle}>Weather Forecast</Text>
              </View>
              <View style={styles.cardContent}>
                {!isWeatherEligible && (
                  <Text style={styles.infoText}>Weather forecast available within 7 days of the event.</Text>
                )}
                {isWeatherEligible && isWeatherLoading && (
                  <Text style={styles.infoText}>Loading forecast…</Text>
                )}
                {isWeatherEligible && weatherError && (
                  <Text style={[styles.infoText, { color: '#ef4444' }]}>{weatherError}</Text>
                )}
                {isWeatherEligible && !isWeatherLoading && !weatherError && selectedForecast && renderForecastRow()}
              </View>
            </View>
          )}

          {/* To-do List Card */}
          {event.hasTodoList && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <FontAwesome5 name="tasks" size={18} color="#22c55e" />
                <Text style={styles.cardTitle}>To-do List</Text>
                {todoStats && (
                  <View style={styles.todoStatsChip}>
                    <Text style={styles.todoStatsText}>
                      {todoStats.completed}/{todoStats.total}
                    </Text>
                  </View>
                )}
              </View>
              <View style={styles.cardContent}>
                {isLoadingTodos ? (
                  <Text style={styles.infoText}>Loading todos...</Text>
                ) : todos.length > 0 ? (
                  <View style={styles.todoList}>
                    {todos.map((item, idx) => (
                      <View key={item._id || String(idx)} style={styles.todoItem}>
                        <TouchableOpacity
                          style={[styles.todoCheckbox, item.completed && styles.todoCheckboxChecked]}
                          onPress={() => handleToggleTodo(item._id!, item.completed)}
                          activeOpacity={0.7}
                        >
                          {item.completed && <Text style={styles.todoCheckmark}>✓</Text>}
                        </TouchableOpacity>
                        <View style={styles.todoContent}>
                          <Text style={[styles.todoDescription, item.completed && styles.todoDescriptionCompleted]}>
                            {item.description}
                          </Text>
                          <View style={styles.todoMeta}>
                            {item.assignedTo && (
                              <View style={styles.todoMetaItem}>
                                <FontAwesome5 name="user" size={10} color="#71717a" />
                                <Text style={styles.todoMetaText}>{item.assignedTo.name}</Text>
                              </View>
                            )}
                            {item.dueDate && (
                              <View style={styles.todoMetaItem}>
                                <FontAwesome5 name="calendar" size={10} color="#71717a" />
                                <Text style={styles.todoMetaText}>
                                  {new Date(item.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                        {item.priority && (
                          <View style={[styles.priorityBadge, {
                            backgroundColor: item.priority === 'high' ? '#ef4444' : item.priority === 'medium' ? '#f59e0b' : '#6b7280'
                          }]}>
                            <Text style={styles.priorityText}>{item.priority}</Text>
                          </View>
                        )}
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.emptyStateText}>No todos yet</Text>
                )}

                {/* Manage Button as Card */}
                <TouchableOpacity
                  style={styles.manageTodoCard}
                  onPress={() => setIsTodoModalOpen(true)}
                  activeOpacity={0.7}
                >
                  <FontAwesome5 name="edit" size={16} color="#22c55e" />
                  <Text style={styles.manageTodoCardText}>Manage To-do List</Text>
                  <FontAwesome5 name="chevron-right" size={14} color="#71717a" style={{ marginLeft: 'auto' }} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Image Album Card - Always show if hasImageAlbum is true */}
          {(() => {
            console.log('🖼️ Image Album Check - hasImageAlbum:', event.hasImageAlbum);
            return event.hasImageAlbum && (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <FontAwesome5 name="images" size={18} color="#38bdf8" />
                  <Text style={styles.cardTitle}>Image Album</Text>
                </View>
                <View style={styles.cardContent}>
                  <Text style={styles.infoText}>Share photos and memories from this event.</Text>

                  {/* View Album Button as Card */}
                  <TouchableOpacity
                    style={styles.manageAlbumCard}
                    onPress={() => setIsAlbumModalOpen(true)}
                    activeOpacity={0.7}
                  >
                    <FontAwesome5 name="images" size={16} color="#38bdf8" />
                    <Text style={styles.manageAlbumCardText}>View Album</Text>
                    <FontAwesome5 name="chevron-right" size={14} color="#71717a" style={{ marginLeft: 'auto' }} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          })()}

          {/* Participants Card */}
          {event.participants && event.participants.length > 0 && (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <FontAwesome5 name="users" size={18} color="#3b82f6" />
                <Text style={styles.cardTitle}>Participants</Text>
                <View style={styles.participantCount}>
                  <Text style={styles.participantCountText}>
                    {totalParticipantCount}
                  </Text>
                </View>
              </View>
              <View style={styles.cardContent}>
                <Text style={styles.infoText}>
                  {totalParticipantCount} {totalParticipantCount === 1 ? 'person' : 'people'} {filteredParticipants.filter(p => p.status === 'yes').length > 0 ? 'going' : 'invited'} to this event.
                </Text>

                {/* View Participants Button as Card */}
                <TouchableOpacity
                  style={styles.manageAlbumCard}
                  onPress={() => setIsParticipantsModalOpen(true)}
                  activeOpacity={0.7}
                >
                  <FontAwesome5 name="users" size={16} color="#3b82f6" />
                  <Text style={styles.manageAlbumCardText}>View Participants</Text>
                  <FontAwesome5 name="chevron-right" size={14} color="#71717a" style={{ marginLeft: 'auto' }} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* RSVP Card */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <FontAwesome5 name="hand-paper" size={18} color="#10b981" />
              <Text style={styles.cardTitle}>Your RSVP</Text>
            </View>
            <View style={styles.rsvpButtons}>
              {(['Yes', 'Maybe', 'No'] as const).map((status) => (
                <AnimatedPressable
                  key={status}
                  style={[
                    styles.rsvpButton,
                    rsvpStatus === status && styles.rsvpButtonSelected,
                  ]}
                  onPress={() => handleRSVP(status)}
                  accessibilityRole="button"
                >
                  <FontAwesome5
                    name={getRsvpIcon(status as 'Yes' | 'No' | 'Maybe')}
                    size={16}
                    color={rsvpStatus === status ? '#ffffff' : getRsvpColor(status)}
                  />
                  <Text style={[
                    styles.rsvpButtonText,
                    { color: rsvpStatus === status ? '#ffffff' : getRsvpColor(status) }
                  ]}>{status}</Text>
                </AnimatedPressable>
              ))}
            </View>
          </View>

          {/* Quick Actions Section */}
          <View style={styles.quickActionsGrid}>
            <AnimatedPressable
              style={styles.quickActionButton}
              onPress={handleJoin}
              disabled={isJoining}
              accessibilityRole="button"
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#3b82f6' }]}>
                <FontAwesome5 name="user-plus" size={18} color="#ffffff" />
              </View>
              <Text style={styles.quickActionText}>{isJoining ? 'Joining…' : 'Join Event'}</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.quickActionButton}
              onPress={handleAddToCalendar}
              accessibilityRole="button"
            >
              <View style={[styles.quickActionIcon, { backgroundColor: '#10b981' }]}>
                <FontAwesome5 name="calendar-plus" size={18} color="#ffffff" />
              </View>
              <Text style={styles.quickActionText}>Add to Calendar</Text>
            </AnimatedPressable>

            <AnimatedPressable
              style={styles.quickActionButton}
              onPress={() => setIsReminderModalOpen(true)}
              accessibilityRole="button"
            >
              <View style={[styles.quickActionIcon, { backgroundColor: hasReminder ? '#10b981' : '#f59e0b' }]}>
                <FontAwesome5 name={hasReminder ? "bell" : "bell"} size={18} color="#ffffff" solid={hasReminder} />
              </View>
              <Text style={styles.quickActionText}>{hasReminder ? 'Reminder Set' : 'Set Reminder'}</Text>
              {hasReminder && (
                <View style={styles.reminderActiveBadge}>
                  <FontAwesome5 name="check" size={10} color="#10b981" />
                </View>
              )}
            </AnimatedPressable>

            {isHost && (
              <AnimatedPressable
                style={styles.quickActionButton}
                onPress={() => setIsAnnouncementOpen(true)}
                accessibilityRole="button"
              >
                <View style={[styles.quickActionIcon, { backgroundColor: '#8b5cf6' }]}>
                  <FontAwesome5 name="bullhorn" size={18} color="#ffffff" />
                </View>
                <Text style={styles.quickActionText}>Announce</Text>
              </AnimatedPressable>
            )}
          </View>
        </Animated.View>
      </ScrollView>
      <ShareEventModal
        visible={isShareOpen}
        event={event as Event}
        onClose={() => setIsShareOpen(false)}
      />
      <HostAnnouncementModal
        visible={isAnnouncementOpen}
        eventId={event.id}
        eventTitle={event.title}
        onClose={() => setIsAnnouncementOpen(false)}
        onSuccess={(result) => {
          console.log('Announcement sent successfully:', result);
        }}
      />
      <TodoListModal
        visible={isTodoModalOpen}
        onClose={() => setIsTodoModalOpen(false)}
        eventId={event.id}
        todos={todos}
        onTodosUpdate={fetchTodos}
      />
      <ImageAlbumModal
        visible={isAlbumModalOpen}
        onClose={() => setIsAlbumModalOpen(false)}
        eventId={event.id}
        currentUserId={user?._id || ''}
        isCreator={event.creator._id === user?._id}
      />

      <ParticipantsModal
        visible={isParticipantsModalOpen}
        onClose={() => setIsParticipantsModalOpen(false)}
        participants={event.participants || []}
        creator={event.creator}
      />

      <ReminderModal
        visible={isReminderModalOpen}
        onClose={() => {
          setIsReminderModalOpen(false);
          checkReminder(); // Refresh reminder status after modal closes
        }}
        eventId={event.id}
        eventTitle={event.title}
        eventStartDate={event.startDate}
        eventStartTime={event.startTime}
      />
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
    backgroundColor: '#18181b',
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
    paddingBottom: 32,
  },

  // Status badges
  statusBadgesRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 4,
  },

  publicBadge: {
    backgroundColor: '#10b981',
  },

  privateBadge: {
    backgroundColor: '#71717a',
  },

  rsvpBadge: {
    backgroundColor: '#3b82f6',
  },

  statusText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },

  content: {
    padding: 16,
    gap: 16,
  },

  // Hero Card Styles
  heroCard: {
    backgroundColor: '#18181b',
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#27272a',
  },

  posterContainer: {
    position: 'relative',
    width: '100%',
    height: 320,
  },

  posterImage: {
    width: '100%',
    height: '100%',
  },

  posterOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
    backgroundColor: 'transparent',
  },

  posterPlaceholder: {
    width: '100%',
    height: 240,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },

  heroContent: {
    padding: 20,
    gap: 12,
  },

  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    lineHeight: 36,
  },

  // Card Styles
  card: {
    backgroundColor: '#18181b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272a',
  },

  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },

  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    flex: 1,
  },

  cardContent: {
    gap: 12,
  },

  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  infoText: {
    fontSize: 15,
    color: '#e4e4e7',
    flex: 1,
    lineHeight: 22,
  },

  locationText: {
    fontSize: 15,
    color: '#e4e4e7',
    lineHeight: 24,
  },

  descriptionText: {
    fontSize: 15,
    color: '#a1a1aa',
    lineHeight: 24,
  },

  emptyStateText: {
    fontSize: 14,
    color: '#71717a',
    textAlign: 'center',
    paddingVertical: 12,
  },

  // Participants Styles
  participantsContainer: {
    gap: 16,
  },

  participantCountBox: {
    alignItems: 'center',
    paddingVertical: 12,
    backgroundColor: '#27272a',
    borderRadius: 12,
  },

  participantCount: {
    fontSize: 48,
    fontWeight: '800',
    color: '#8b5cf6',
    lineHeight: 56,
  },

  participantMax: {
    fontSize: 32,
    fontWeight: '600',
    color: '#71717a',
  },

  participantLabel: {
    fontSize: 14,
    color: '#a1a1aa',
    marginTop: 4,
    fontWeight: '500',
  },

  participantProgressContainer: {
    gap: 12,
  },

  participantProgressBar: {
    height: 8,
    backgroundColor: '#27272a',
    borderRadius: 4,
    overflow: 'hidden',
  },

  participantProgressFill: {
    height: '100%',
    borderRadius: 4,
  },

  fullBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ef444420',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignSelf: 'center',
  },

  fullBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ef4444',
    textTransform: 'uppercase',
  },

  // RSVP Styles
  rsvpButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },

  rsvpButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#27272a',
    borderWidth: 2,
    borderColor: 'transparent',
  },

  rsvpButtonSelected: {
    backgroundColor: '#3b82f6',
    borderColor: '#60a5fa',
  },

  rsvpButtonText: {
    fontSize: 14,
    fontWeight: '700',
  },

  // Quick Actions Grid
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },

  quickActionButton: {
    flex: 1,
    minWidth: '47%',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 16,
    paddingHorizontal: 12,
    backgroundColor: '#18181b',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#27272a',
  },

  quickActionIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quickActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
  },
  // Weather Styles
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  weatherIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Album Actions
  albumActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },

  secondaryButton: {
    flex: 1,
    backgroundColor: '#27272a',
    borderWidth: 1,
    borderColor: '#3f3f46',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
  },

  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
  },

  // Todo List Styles
  todoList: {
    gap: 10,
  },

  todoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 12,
    backgroundColor: '#27272a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },

  todoCheckbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#3f3f46',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    marginTop: 2,
  },

  todoCheckboxChecked: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },

  todoCheckmark: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '900',
  },

  todoContent: {
    flex: 1,
    gap: 6,
  },

  todoDescription: {
    fontSize: 15,
    color: '#e4e4e7',
    lineHeight: 22,
    fontWeight: '500',
  },

  todoDescriptionCompleted: {
    textDecorationLine: 'line-through',
    color: '#71717a',
  },

  todoMeta: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },

  todoMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  todoMetaText: {
    fontSize: 12,
    color: '#71717a',
  },

  todoStatsChip: {
    backgroundColor: '#22c55e20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },

  todoStatsText: {
    fontSize: 12,
    color: '#22c55e',
    fontWeight: '700',
  },

  manageTodoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#27272a',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },

  manageTodoCardText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },

  manageAlbumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#27272a',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },

  manageAlbumCardText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '600',
  },

  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },

  priorityText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  // Participants List Styles
  participantCount: {
    backgroundColor: '#3b82f620',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 'auto',
  },
  participantCountText: {
    fontSize: 12,
    color: '#3b82f6',
    fontWeight: '700',
  },
  participantsList: {
    gap: 12,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#27272a',
    padding: 12,
    borderRadius: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  participantAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#3f3f46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  participantInfo: {
    flex: 1,
  },
  participantName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  participantEmail: {
    fontSize: 13,
    color: '#71717a',
  },
  rsvpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  rsvpBadgeYes: {
    backgroundColor: '#22c55e',
  },
  rsvpBadgeMaybe: {
    backgroundColor: '#f59e0b',
  },
  rsvpBadgeNo: {
    backgroundColor: '#ef4444',
  },
  rsvpBadgeHost: {
    backgroundColor: '#f59e0b',
  },
  rsvpBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  // Playlist Styles
  playlistContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#1DB95420',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1DB954',
  },

  playlistImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
  },

  playlistInfo: {
    flex: 1,
  },

  playlistName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },

  playlistOwner: {
    color: '#a1a1aa',
    fontSize: 13,
    marginBottom: 2,
  },

  playlistTracks: {
    color: '#71717a',
    fontSize: 12,
    fontWeight: '500',
  },
  // Duration Badge Styles
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#8b5cf620',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  durationText: {
    color: '#8b5cf6',
    fontSize: 13,
    fontWeight: '600',
  },
  reminderActiveBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#10b98120',
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: '#10b981',
  },
});
