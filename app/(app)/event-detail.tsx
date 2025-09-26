import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, Pressable, Alert, Share, Linking, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import { useAuth } from '../../contexts/AuthContext';
import { Event } from '../../types/event';
import weatherService from '../../services/weatherService';
import { getPosterUrl, hasValidPoster } from '../../utils/posterUtils';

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

  const handleRSVP = (status: 'Yes' | 'No' | 'Maybe') => {
    setRsvpStatus(status);
    Alert.alert(
      'RSVP Updated',
      `You have RSVP'd: ${status}`,
      [{ text: 'OK' }]
    );
  };

  const handleToggleTodo = (index: number) => {
    if (!event.todoItems) return;
    const updated = [...event.todoItems];
    updated[index] = { ...updated[index], completed: !updated[index].completed };
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out this event: ${event.title}\n\nDate: ${event.startDate}\nTime: ${formatTime(event.startTime)} - ${formatTime(event.endTime)}\nLocation: ${event.location.address}\n\n${event.description}`,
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
          {event.organizer === user?.id && (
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
        {hasValidPoster(event.poster) && (
          <Image
            source={{ 
              uri: getPosterUrl(event.poster)!
            }}
            style={styles.coverImage}
            resizeMode="cover"
          />
        )}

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
                <Text style={styles.infoText}>{event.startDate}</Text>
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
              <Text style={styles.locationText}>{event.location.address}</Text>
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

          {/* Weather Section */}
          {event.hasWeather && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <FontAwesome5 name="cloud" size={20} color="#60a5fa" />
                <Text style={styles.sectionTitle}>Weather</Text>
              </View>
              <View style={styles.sectionContent}>
                {!isWeatherEligible && (
                  <Text style={styles.infoText}>Weather forecast available within 7 days of the event and requires coordinates.</Text>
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

          {/* To-do List Section */}
          {!!event.hasTodoList && (event.todoItems?.length ?? 0) > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <FontAwesome5 name="tasks" size={20} color="#22c55e" />
                <Text style={styles.sectionTitle}>To-do List</Text>
              </View>
              <View style={styles.sectionContent}>
                {event.todoItems!.map((item, idx) => (
                  <View key={item.id || String(idx)} style={styles.todoRow}>
                    <View style={[styles.todoCheckbox, item.completed && styles.todoCheckboxChecked]}>
                      {item.completed && <Text style={styles.todoCheckmark}>✓</Text>}
                    </View>
                    <Text style={[styles.infoText, item.completed && { textDecorationLine: 'line-through', color: '#9ca3af' }]}>
                      {item.text}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Image Album Section */}
          {!!event.hasImageAlbum && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <FontAwesome5 name="images" size={20} color="#38bdf8" />
                <Text style={styles.sectionTitle}>Image Album</Text>
              </View>
              <View style={styles.sectionContent}>
                <Text style={styles.infoText}>Guests can upload and view photos for this event.</Text>
                <View style={styles.albumActions}>
                  <Pressable style={styles.secondaryButton} onPress={() => Alert.alert('Coming soon', 'Image album feature is under development.') }>
                    <FontAwesome5 name="upload" size={16} color="#3b82f6" />
                    <Text style={styles.secondaryButtonText}>Upload Photo</Text>
                  </Pressable>
                  <Pressable style={styles.secondaryButton} onPress={() => Alert.alert('Coming soon', 'Image album feature is under development.') }>
                    <FontAwesome5 name="images" size={16} color="#3b82f6" />
                    <Text style={styles.secondaryButtonText}>View Album</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          )}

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
                    name={getRsvpIcon(status as 'Yes' | 'No' | 'Maybe')} 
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
  weatherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#0b1220',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#1f2937',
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
  albumActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  todoCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#3f3f46',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  todoCheckboxChecked: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  todoCheckmark: {
    color: '#111827',
    fontSize: 12,
    fontWeight: '900',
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
