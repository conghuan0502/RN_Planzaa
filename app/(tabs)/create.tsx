import React, { useState, useEffect, useMemo } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Platform, KeyboardAvoidingView, Alert, Linking } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import eventService from '../../services/eventService';
import { useAuth } from '../../contexts/AuthContext';
import { CreateEventData, SpotifyPlaylist, Event } from '../../types/event';
import { SpotifyPlaylistSelector } from '../../components/spotify';
import { DateTimeSelector, MapPicker } from '../../components/forms';
import { EventPosterSelector, EventCreationSuccess } from '../../components/event';

interface CollapsibleSectionProps {
  title: string;
  subtitle?: string;
  icon: string;
  isExpanded: boolean;
  onToggle: () => void;
  isComplete?: boolean;
  children: React.ReactNode;
}

const CollapsibleSection = ({ title, subtitle, icon, isExpanded, onToggle, isComplete, children }: CollapsibleSectionProps) => (
  <View style={styles.collapsibleSection}>
    <TouchableOpacity style={styles.sectionHeaderButton} onPress={onToggle}>
      <View style={styles.sectionHeaderLeft}>
        <View style={styles.sectionHeaderIcon}>
          <FontAwesome5 name={icon} size={14} color="#ffffff" />
        </View>
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Text style={styles.sectionHeaderTitle}>{title}</Text>
            {isComplete && (
              <View style={styles.completionBadge}>
                <Text style={styles.completionBadgeText}>✓</Text>
              </View>
            )}
          </View>
          {subtitle && <Text style={styles.sectionHeaderSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <FontAwesome5
        name={isExpanded ? "chevron-up" : "chevron-down"}
        size={16}
        style={styles.chevronIcon}
      />
    </TouchableOpacity>
    {isExpanded && (
      <View style={styles.sectionContent}>
        {children}
      </View>
    )}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  backButton: {
    position: 'absolute',
    left: 20,
    zIndex: 1,
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 140,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ffffff',
  },
  input: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    color: '#ffffff',
    fontSize: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  inputText: {
    color: '#ffffff',
    fontSize: 16,
    flex: 1, 
  },
  todoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  },
  todoCheckboxChecked: {
    backgroundColor: '#22c55e',
    borderColor: '#22c55e',
  },
  todoCheckmark: {
    color: '#111827',
    fontSize: 14,
    fontWeight: '900',
  },
  todoInput: {
    flex: 1,
  },
  todoRemove: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  addTodoButton: {
    backgroundColor: '#27272a',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  addTodoText: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '600',
  },
  todoItemContainer: {
    backgroundColor: '#27272a',
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  todoPriorityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  todoPriorityLabel: {
    color: '#71717a',
    fontSize: 12,
    fontWeight: '500',
  },
  todoPriorityButtons: {
    flexDirection: 'row',
    gap: 6,
    flex: 1,
  },
  todoPriorityButton: {
    flex: 1,
    backgroundColor: '#18181b',
    borderRadius: 6,
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  todoPriorityButtonActive: {
    borderWidth: 1.5,
  },
  todoPriorityLow: {
    backgroundColor: '#14532d',
    borderColor: '#22c55e',
  },
  todoPriorityMedium: {
    backgroundColor: '#713f12',
    borderColor: '#f59e0b',
  },
  todoPriorityHigh: {
    backgroundColor: '#7f1d1d',
    borderColor: '#ef4444',
  },
  todoPriorityButtonText: {
    color: '#71717a',
    fontSize: 11,
    fontWeight: '600',
  },
  todoPriorityButtonTextActive: {
    color: '#ffffff',
  },
  textArea: {
    minHeight: 100,
    paddingTop: 16,
  },
  rsvpOptions: {
    flexDirection: 'row',
    gap: 12,
  },
  rsvpOption: {
    flex: 1,
    backgroundColor: '#27272a',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  rsvpOptionSelected: {
    backgroundColor: '#3b82f6',
  },
  rsvpOptionText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  rsvpOptionTextSelected: {
    color: '#ffffff',
  },
  createButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 32,
    marginBottom: 20,
  },
  createButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    gap: 16,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#3f3f46',
  },
  settingInfo: {
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ffffff',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#71717a',
  },
  toggleButton: {
    backgroundColor: '#3f3f46',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 60,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#3b82f6',
  },
  toggleButtonText: {
    color: '#71717a',
    fontSize: 14,
    fontWeight: '600',
  },
  toggleButtonTextActive: {
    color: '#ffffff',
  },
  collapsibleSection: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    marginBottom: 16,
    overflow: 'hidden',
  },
  sectionHeaderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: '#27272a',
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionHeaderIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionHeaderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  sectionHeaderSubtitle: {
    fontSize: 12,
    color: '#71717a',
    marginTop: 2,
  },
  chevronIcon: {
    color: '#71717a',
  },
  sectionContent: {
    padding: 16,
    paddingTop: 0,
    gap: 16,
  },
  completionBadge: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  completionBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '700',
  },
});

// Initial form state
const INITIAL_FORM_DATA = {
  title: '',
  startDate: '',
  endDate: undefined,
  startTime: '',
  endTime: '',
  description: '',
  dressCode: '',
  rsvpRequired: true,
  isPublic: true,
  maxAttendees: undefined,
  hasImageAlbum: false,
  hasWeather: false,
  hasTodoList: false,
  todoItems: [],
  category: '',
  tags: [],
};

const INITIAL_LOCATION = {
  name: '',
  address: '',
  coordinates: { lat: 0, lon: 0 },
};

export default function Create() {
  const { addEvent } = useEvents();
  const [formData, setFormData] = useState<Omit<CreateEventData, 'location'>>(INITIAL_FORM_DATA);
  const [location, setLocation] = useState(INITIAL_LOCATION);
  const [selectedPlaylist, setSelectedPlaylist] = useState<SpotifyPlaylist | undefined>(undefined);
  const [selectedPoster, setSelectedPoster] = useState<{ uri: string; name?: string; type?: string } | null>(null);
  const [isMultiDay, setIsMultiDay] = useState(false);
  const [isMapVisible, setIsMapVisible] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [createdEvent, setCreatedEvent] = useState<Event | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Collapsible sections state
  const [expandedSections, setExpandedSections] = useState({
    basic: true,
    details: true,
    settings: true,
  });

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Log state changes for debugging
  useEffect(() => {
    console.log('🔄 showSuccess state changed to:', showSuccess);
  }, [showSuccess]);

  useEffect(() => {
    console.log('🔄 createdEvent state changed to:', createdEvent);
  }, [createdEvent]);

  const isWeatherEligible = useMemo(() => {
    if (!formData.startDate || !location.coordinates.lat || !location.coordinates.lon) return false;

    const startDate = new Date(formData.startDate);
    if (isNaN(startDate.getTime())) return false;
    const endDate = isMultiDay && formData.endDate ? new Date(formData.endDate) : startDate;
    if (isNaN(endDate.getTime())) return false;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const msPerDay = 1000 * 60 * 60 * 24;
    const daysFromToday = (d: Date) => Math.floor((d.getTime() - startOfToday.getTime()) / msPerDay);
    const startDiff = daysFromToday(startDate);
    const endDiff = daysFromToday(endDate);
    return startDiff >= 0 && startDiff <= 7 && endDiff >= 0 && endDiff <= 7;
  }, [formData.startDate, formData.endDate, location, isMultiDay]);

  useEffect(() => {
    if (!isWeatherEligible && formData.hasWeather) {
      setFormData(prev => ({ ...prev, hasWeather: false }));
    }
  }, [isWeatherEligible]);

  const handleCreateEvent = async () => {
    // Prevent multiple submissions
    if (isCreating) {
      console.log('⚠️ Event creation already in progress, ignoring duplicate request');
      return;
    }

    if (!formData.title.trim()) { Alert.alert('Error', 'Please enter an event title'); return; }
    if (!formData.startDate) { Alert.alert('Error', 'Please select a date'); return; }
    if (!formData.startTime) { Alert.alert('Error', 'Please select a start time'); return; }
    if (!formData.endTime) { Alert.alert('Error', 'Please select an end time'); return; }
    if (!selectedPoster) { Alert.alert('Error', 'Event poster is required.'); return; }
    if (!location.address.trim()) { Alert.alert('Error', 'Please select a location'); return; }

    try {
      setIsCreating(true);
      // Helper function to safely convert any value to string
      const safeString = (value: any): string => {
        if (typeof value === 'string') return value;
        if (typeof value === 'number') return String(value);
        if (typeof value === 'boolean') return String(value);
        if (value === null || value === undefined) return '';
        if (typeof value === 'object') {
          console.warn('Create Event - Attempting to render object as string:', value);
          try {
            return JSON.stringify(value);
          } catch (error) {
            console.error('Create Event - Failed to stringify object:', error);
            return '[Complex Object]';
          }
        }
        return String(value);
      };

      // Log the form data being sent
      console.log('🔄 Creating event with form data:', {
        title: formData.title,
        startDate: formData.startDate,
        startTime: formData.startTime,
        endTime: formData.endTime,
        description: formData.description,
        dressCode: formData.dressCode,
        rsvpRequired: formData.rsvpRequired,
        isPublic: formData.isPublic,
        maxAttendees: formData.maxAttendees,
        hasImageAlbum: formData.hasImageAlbum,
        hasWeather: formData.hasWeather,
        hasTodoList: formData.hasTodoList,
        todoItems: formData.todoItems,
        category: formData.category,
        tags: formData.tags,
        location: location
      });

      // Remove todoItems from the event creation data since they will be added separately
      const { todoItems, ...eventFormData } = formData;

      const eventData: CreateEventData = {
        ...eventFormData,
        location: {
          ...location,
          name: location.name || location.address,
        },
      };

      if (selectedPoster) {
        const guessName = (uri: string) => uri.split('/').pop() || 'poster.jpg';
        const guessType = (name: string) => {
          const ext = name.split('.').pop()?.toLowerCase();
          if (ext === 'png') return 'image/png';
          if (ext === 'jpeg' || ext === 'jpg') return 'image/jpeg';
          return 'application/octet-stream';
        };
        const resolvedName = selectedPoster.name || guessName(selectedPoster.uri);
        const resolvedType = selectedPoster.type || guessType(resolvedName);
        eventData.poster = { uri: selectedPoster.uri, name: resolvedName, type: resolvedType };
      }

      // Add Spotify playlist if selected
      if (selectedPlaylist) {
        eventData.spotifyPlaylist = {
          ...selectedPlaylist,
          playlistId: selectedPlaylist.id,
          url: `https://open.spotify.com/playlist/${selectedPlaylist.id}`,
          embedUrl: `https://open.spotify.com/embed/playlist/${selectedPlaylist.id}`
        } as any;

        console.log('📤 Create Event: Adding Spotify playlist to event data:', {
          id: selectedPlaylist.id,
          name: selectedPlaylist.name,
          owner: selectedPlaylist.owner,
          trackCount: selectedPlaylist.trackCount
        });
      }

      console.log('📤 Create Event: Final eventData before API call:', {
        hasSpotifyPlaylist: !!eventData.spotifyPlaylist,
        spotifyPlaylistId: eventData.spotifyPlaylist?.id,
        spotifyPlaylistName: eventData.spotifyPlaylist?.name
      });

      const createdEvent = await eventService.createEvent(eventData);

      // Log the raw API response
      console.log('📡 API Response received - Event ID:', createdEvent?.id || createdEvent?._id);
      console.log('📡 API Response type:', typeof createdEvent);
      console.log('📡 API Response keys count:', createdEvent ? Object.keys(createdEvent).length : 0);

      // Additional validation
      if (!createdEvent) {
        console.error('❌ API returned null/undefined event');
        Alert.alert('Error', 'Failed to create event. Please try again.');
        return;
      }

      // If there are todo items, add them to the event after creation
      console.log('🔍 Debug - hasTodoList:', formData.hasTodoList);
      console.log('🔍 Debug - todoItems:', formData.todoItems);
      console.log('🔍 Debug - todoItems length:', formData.todoItems?.length);

      if (formData.hasTodoList && formData.todoItems && formData.todoItems.length > 0) {
        const eventId = createdEvent.id || createdEvent._id;

        if (!eventId) {
          console.error('❌ No event ID found in created event');
          Alert.alert('Error', 'Event created but missing event ID. Cannot add todo items.');
          return;
        }

        console.log('📝 ATTEMPTING TO ADD', formData.todoItems.length, 'todo items to event:', eventId);
        console.log('📝 Event ID type:', typeof eventId);
        console.log('📝 Todo items to add:', JSON.stringify(formData.todoItems, null, 2));

        try {
          // Add each todo item to the event
          for (let i = 0; i < formData.todoItems.length; i++) {
            const todoItem = formData.todoItems[i];
            console.log(`📝 Processing todo ${i + 1}/${formData.todoItems.length}:`, todoItem.description);

            if (todoItem.description && todoItem.description.trim()) {
              const todoData = {
                description: todoItem.description,
                completed: todoItem.completed || false,
                priority: todoItem.priority || 'medium'
              };

              console.log(`📤 Sending todo API request for: "${todoItem.description}"`);
              console.log('📤 Request data:', JSON.stringify(todoData, null, 2));
              console.log(`📌 Priority: ${todoData.priority}`);

              const result = await eventService.addTodo(eventId, todoData);

              console.log('✅ Todo added successfully:', todoItem.description);
              console.log('✅ API response:', JSON.stringify(result, null, 2));
            } else {
              console.warn(`⚠️ Skipping empty todo at index ${i}`);
            }
          }
          console.log('✅✅✅ ALL TODO ITEMS ADDED SUCCESSFULLY ✅✅✅');
        } catch (todoError: any) {
          console.error('❌❌❌ FAILED TO ADD TODO ITEMS ❌❌❌');
          console.error('❌ Error type:', typeof todoError);
          console.error('❌ Error message:', todoError?.message);
          console.error('❌ Error stack:', todoError?.stack);
          console.error('❌ Full error object:', JSON.stringify(todoError, null, 2));

          // Don't fail the entire event creation if todos fail
          Alert.alert(
            'Event Created',
            'Event created successfully, but some todo items could not be added. You can add them later from the event details page.\n\nError: ' + (todoError?.message || 'Unknown error'),
            [{ text: 'OK' }]
          );
        }
      } else {
        console.log('⚠️ Skipping todo creation - no todos to add or hasTodoList is false');
      }
      
      if (createdEvent) {
        // Normalize the API response to match our Event interface
        const apiResponse = createdEvent as any; // Type assertion for API response
        
        // Clean the location object to remove problematic fields
        let cleanLocation = { name: '', address: '', coordinates: { lat: 0, lon: 0 } };
        if (apiResponse.location && typeof apiResponse.location === 'object') {
          cleanLocation = {
            name: safeString(apiResponse.location.name || ''),
            address: safeString(apiResponse.location.address || ''),
            coordinates: apiResponse.location.coordinates || { lat: 0, lon: 0 }
          };
        }
        
        const normalizedEvent = {
          id: apiResponse.id || apiResponse._id || `temp-${Date.now()}`,
          title: safeString(apiResponse.title || 'Untitled Event'),
          description: safeString(apiResponse.description || ''),
          startDate: safeString(apiResponse.startDate || ''),
          endDate: apiResponse.endDate ? safeString(apiResponse.endDate) : null,
          startTime: safeString(apiResponse.startTime || ''),
          endTime: safeString(apiResponse.endTime || ''),
          location: cleanLocation,
          organizer: safeString(apiResponse.organizer || 'Unknown'),
          participants: apiResponse.participants || [],
          maxAttendees: apiResponse.maxAttendees,
          poster: apiResponse.poster,
          category: safeString(apiResponse.category || ''),
          tags: apiResponse.tags || [],
          isPublic: apiResponse.isPublic !== undefined ? apiResponse.isPublic : true,
          rsvpRequired: apiResponse.rsvpRequired !== undefined ? apiResponse.rsvpRequired : true,
          dressCode: safeString(apiResponse.dressCode || ''),
          hasImageAlbum: apiResponse.hasImageAlbum !== undefined ? apiResponse.hasImageAlbum : false,
          hasWeather: apiResponse.hasWeather !== undefined ? apiResponse.hasWeather : false,
          hasTodoList: apiResponse.hasTodoList !== undefined ? apiResponse.hasTodoList : false,
          todoItems: apiResponse.todoItems || [],
          spotifyPlaylist: apiResponse.spotifyPlaylist,
          attendees: apiResponse.attendees || [],
          inviteLink: safeString(apiResponse.inviteLink || ''),
          createdAt: safeString(apiResponse.createdAt || new Date().toISOString()),
          updatedAt: safeString(apiResponse.updatedAt || new Date().toISOString()),
        };

        console.log('🔧 Normalized event:', normalizedEvent);
        
        // The addEvent context likely expects a displayable poster URI.
        // The createdEvent returns a URL string, so we adapt it.
        const eventForContext = {
          ...normalizedEvent,
          poster: normalizedEvent.poster ? { uri: normalizedEvent.poster, name: 'poster', type: 'image/jpeg' } : undefined,
        };

        addEvent(eventForContext as any); // Using 'as any' to bypass strict type checking for now.

        // Validate the created event before showing success
        if (normalizedEvent && typeof normalizedEvent === 'object' && normalizedEvent.id) {
          console.log('✅ Event validation passed, showing success screen');
          console.log('✅ Setting createdEvent state to:', normalizedEvent);
          console.log('✅ Setting showSuccess state to: true');
          // Show success component instead of alert
          setCreatedEvent(normalizedEvent as Event);
          setShowSuccess(true);
        } else {
          console.error('❌ Create Event - Invalid event response:', normalizedEvent);
          console.error('❌ Event ID exists:', !!normalizedEvent?.id);
          console.error('❌ Event is object:', typeof normalizedEvent === 'object');
          Alert.alert('Error', 'Event created but received invalid response. Please check the event details.');
        }
      }
    } catch (error) {
      console.error('Failed to create event:', error);
      Alert.alert('Error', 'Failed to create event. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  const handleBack = () => router.back();

  const handleDateChange = (startDate: string) => {
    setFormData(prev => ({ ...prev, startDate }));
  };

  const handleEndDateChange = (date: string) => {
    setFormData(prev => ({ ...prev, endDate: date }));
  };

  const handleCloseSuccess = () => {
    // Reset all form data
    setFormData(INITIAL_FORM_DATA);
    setLocation(INITIAL_LOCATION);
    setSelectedPlaylist(undefined);
    setSelectedPoster(null);
    setIsMultiDay(false);

    // Reset success modal state
    setShowSuccess(false);
    setCreatedEvent(null);

    // Navigate to homescreen
    router.replace('/(tabs)/' as any);
  };

  // Helper function to safely convert any value to string
  const safeString = (value: any): string => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return String(value);
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
      console.warn('Create Event - Attempting to render object as string:', value);
      try {
        return JSON.stringify(value);
      } catch (error) {
        console.error('Create Event - Failed to stringify object:', error);
        return '[Complex Object]';
      }
    }
    return String(value);
  };

  // Debug logging for render
  console.log('🎨 Create Event Screen - Rendering with states:', { 
    showSuccess, 
    createdEvent: !!createdEvent,
    createdEventId: createdEvent?.id,
    createdEventTitle: createdEvent?.title
  });
  
  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backButton}>
            <FontAwesome5 name="times" size={20} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Create Event</Text>
        </View>

        <ScrollView 
          style={styles.scrollView}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.form}>
            {/* Basic Info Section */}
            <CollapsibleSection
              title="Basic Information"
              subtitle="Event name, date, time and location"
              icon="info-circle"
              isExpanded={expandedSections.basic}
              onToggle={() => toggleSection('basic')}
              isComplete={!!(formData.title && formData.startDate && formData.startTime && formData.endTime && location.address)}
            >
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Event Title *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter event title"
                  placeholderTextColor="#71717a"
                  value={formData.title}
                  onChangeText={(text) => setFormData({ ...formData, title: text })}
                />
              </View>

              <EventPosterSelector
                selectedImage={selectedPoster?.uri ?? null}
                onImageSelect={(asset) => setSelectedPoster(asset ? { uri: asset.uri, name: asset.fileName, type: asset.mimeType } : null)}
              />

              <DateTimeSelector
                startDate={formData.startDate}
                endDate={formData.endDate}
                startTime={formData.startTime}
                endTime={formData.endTime}
                onDateChange={handleDateChange}
                onEndDateChange={handleEndDateChange}
                onStartTimeChange={(t) => setFormData(prev => ({ ...prev, startTime: t }))}
                onEndTimeChange={(t) => setFormData(prev => ({ ...prev, endTime: t }))}
                isMultiDay={isMultiDay}
                onToggleMultiDay={setIsMultiDay}
              />

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Location *</Text>
                <TouchableOpacity
                  style={styles.input}
                  onPress={() => setIsMapVisible(true)}
                >
                  <Text style={[styles.inputText, !location.address && { color: '#71717a' }]} numberOfLines={1}>
                    {location.address || 'Search for a location'}
                  </Text>
                  <FontAwesome5 name="map-marker-alt" size={16} color="#9ca3af" />
                </TouchableOpacity>
              </View>
            </CollapsibleSection>

            {/* Event Details Section */}
            <CollapsibleSection
              title="Event Details"
              subtitle="Description, dress code and music"
              icon="align-left"
              isExpanded={expandedSections.details}
              onToggle={() => toggleSection('details')}
              isComplete={!!(formData.description || formData.dressCode || selectedPlaylist)}
            >
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Description</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Enter description"
                  placeholderTextColor="#71717a"
                  value={formData.description}
                  onChangeText={(text) => setFormData({ ...formData, description: text })}
                  multiline
                  numberOfLines={4}
                  textAlignVertical="top"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Dress Code</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter dress code"
                  placeholderTextColor="#71717a"
                  value={formData.dressCode}
                  onChangeText={(text) => setFormData({ ...formData, dressCode: text })}
                />
              </View>

              <SpotifyPlaylistSelector
                selectedPlaylist={selectedPlaylist}
                onPlaylistSelect={setSelectedPlaylist}
              />
            </CollapsibleSection>

            {/* Event Settings Section */}
            <CollapsibleSection
              title="Event Settings"
              subtitle="Privacy, RSVP, attendee limits"
              icon="sliders-h"
              isExpanded={expandedSections.settings}
              onToggle={() => toggleSection('settings')}
            >
              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>RSVP Required</Text>
                  <Text style={styles.settingDescription}>Guests must RSVP to attend</Text>
                </View>
                <TouchableOpacity
                  style={[styles.toggleButton, formData.rsvpRequired && styles.toggleButtonActive]}
                  onPress={() => setFormData(prev => ({ ...prev, rsvpRequired: !prev.rsvpRequired }))}
                >
                  <Text style={[styles.toggleButtonText, formData.rsvpRequired && styles.toggleButtonTextActive]}>
                    {formData.rsvpRequired ? 'Yes' : 'No'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Public Event</Text>
                  <Text style={styles.settingDescription}>Anyone can see and join this event</Text>
                </View>
                <TouchableOpacity
                  style={[styles.toggleButton, formData.isPublic && styles.toggleButtonActive]}
                  onPress={() => setFormData(prev => ({ ...prev, isPublic: !prev.isPublic }))}
                >
                  <Text style={[styles.toggleButtonText, formData.isPublic && styles.toggleButtonTextActive]}>
                    {formData.isPublic ? 'Yes' : 'No'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Enable Image Album</Text>
                  <Text style={styles.settingDescription}>Allow guests to upload photos</Text>
                </View>
                <TouchableOpacity
                  style={[styles.toggleButton, formData.hasImageAlbum && styles.toggleButtonActive]}
                  onPress={() => setFormData(prev => ({ ...prev, hasImageAlbum: !prev.hasImageAlbum }))}
                >
                  <Text style={[styles.toggleButtonText, formData.hasImageAlbum && styles.toggleButtonTextActive]}>
                    {formData.hasImageAlbum ? 'Yes' : 'No'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Weather Forecast</Text>
                  <Text style={styles.settingDescription}>
                    {isWeatherEligible ? 'Show forecast to attendees' : 'Available for events within 7 days'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={[styles.toggleButton, formData.hasWeather && styles.toggleButtonActive, !isWeatherEligible && { opacity: 0.5 }]}
                  onPress={() => isWeatherEligible && setFormData(prev => ({ ...prev, hasWeather: !prev.hasWeather }))}
                  disabled={!isWeatherEligible}
                >
                  <Text style={[styles.toggleButtonText, formData.hasWeather && styles.toggleButtonTextActive]}>
                    {formData.hasWeather ? 'Yes' : 'No'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Max Attendees (Optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="No limit"
                  placeholderTextColor="#71717a"
                  value={formData.maxAttendees?.toString() || ''}
                  onChangeText={(text) => setFormData(prev => ({ ...prev, maxAttendees: text.trim() === '' ? undefined : parseInt(text) }))}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.settingRow}>
                <View style={styles.settingInfo}>
                  <Text style={styles.settingLabel}>Enable To-do List</Text>
                  <Text style={styles.settingDescription}>Track tasks for this event</Text>
                </View>
                <TouchableOpacity
                  style={[styles.toggleButton, formData.hasTodoList && styles.toggleButtonActive]}
                  onPress={() => setFormData(prev => ({ ...prev, hasTodoList: !prev.hasTodoList }))}
                >
                  <Text style={[styles.toggleButtonText, formData.hasTodoList && styles.toggleButtonTextActive]}>
                    {formData.hasTodoList ? 'Yes' : 'No'}
                  </Text>
                </TouchableOpacity>
              </View>

              {formData.hasTodoList && (
                <View style={{ marginTop: 16 }}>
                  <Text style={styles.label}>To-do List</Text>
                  <View style={{ gap: 8, marginTop: 8 }}>
                    {(formData.todoItems || []).map((item, index) => (
                      <View key={item.id || String(index)} style={styles.todoItemContainer}>
                        <View style={styles.todoRow}>
                          <TouchableOpacity
                            style={[styles.todoCheckbox, item.completed && styles.todoCheckboxChecked]}
                            onPress={() => {
                              const next = [...(formData.todoItems || [])];
                              next[index] = { ...next[index], completed: !next[index].completed };
                              setFormData(prev => ({ ...prev, todoItems: next }));
                            }}
                          >
                            {item.completed && <Text style={styles.todoCheckmark}>✓</Text>}
                          </TouchableOpacity>
                          <TextInput
                            style={[styles.input, styles.todoInput]}
                            placeholder="Task description"
                            placeholderTextColor="#71717a"
                            value={item.description}
                            onChangeText={(description) => {
                              const next = [...(formData.todoItems || [])];
                              next[index] = { ...next[index], description };
                              setFormData(prev => ({ ...prev, todoItems: next }));
                            }}
                          />
                          <TouchableOpacity
                            style={styles.todoRemove}
                            onPress={() => setFormData(prev => ({ ...prev, todoItems: (prev.todoItems || []).filter((_, i) => i !== index) }))}
                          >
                            <Text style={{ color: '#ef4444', fontWeight: '700' }}>×</Text>
                          </TouchableOpacity>
                        </View>
                        <View style={styles.todoPriorityRow}>
                          <Text style={styles.todoPriorityLabel}>Priority:</Text>
                          <View style={styles.todoPriorityButtons}>
                            {['low', 'medium', 'high'].map((priority) => (
                              <TouchableOpacity
                                key={priority}
                                style={[
                                  styles.todoPriorityButton,
                                  item.priority === priority && styles.todoPriorityButtonActive,
                                  priority === 'low' && item.priority === priority && styles.todoPriorityLow,
                                  priority === 'medium' && item.priority === priority && styles.todoPriorityMedium,
                                  priority === 'high' && item.priority === priority && styles.todoPriorityHigh,
                                ]}
                                onPress={() => {
                                  const next = [...(formData.todoItems || [])];
                                  next[index] = { ...next[index], priority: priority as 'low' | 'medium' | 'high' };
                                  setFormData(prev => ({ ...prev, todoItems: next }));
                                }}
                              >
                                <Text style={[
                                  styles.todoPriorityButtonText,
                                  item.priority === priority && styles.todoPriorityButtonTextActive
                                ]}>
                                  {priority.charAt(0).toUpperCase() + priority.slice(1)}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      </View>
                    ))}
                    <TouchableOpacity
                      style={styles.addTodoButton}
                      onPress={() => setFormData(prev => ({ ...prev, todoItems: [...(prev.todoItems || []), { id: Date.now().toString(), description: '', completed: false }] }))}
                    >
                      <Text style={styles.addTodoText}>+ Add Task</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}
            </CollapsibleSection>
          </View>

          <TouchableOpacity
            style={[styles.createButton, isCreating && { opacity: 0.6 }]}
            onPress={handleCreateEvent}
            disabled={isCreating}
          >
            <Text style={styles.createButtonText}>
              {isCreating ? 'Creating Event...' : 'Create Event'}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <MapPicker
          visible={isMapVisible}
          onClose={() => setIsMapVisible(false)}
          onSelect={({ address, latitude, longitude }) => {
            setLocation({ address, name: '', coordinates: { lat: latitude, lon: longitude } });
            setIsMapVisible(false);
          }}
          initialAddress={location.address}
          initialLatitude={location.coordinates.lat}
          initialLongitude={location.coordinates.lon}
        />
      </KeyboardAvoidingView>

      {/* Event Creation Success Modal */}
      {showSuccess && createdEvent && (
        <EventCreationSuccess
          event={createdEvent}
          visible={true}
          onClose={handleCloseSuccess}
        />
      )}


    </SafeAreaView>
  );
}