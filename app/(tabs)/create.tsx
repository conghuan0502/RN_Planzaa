import { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Pressable, TouchableOpacity, ScrollView, Platform, KeyboardAvoidingView, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useEvents } from '../../contexts/EventContext';
import { useAuth } from '../../contexts/AuthContext';
import { CreateEventData, SpotifyPlaylist } from '../../types/event';
import { SpotifyPlaylistSelector } from '../../components/SpotifyPlaylistSelector';

export default function Create() {
  const { addEvent } = useEvents();
  const { user } = useAuth();
  const [formData, setFormData] = useState<CreateEventData>({
    title: '',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    description: '',
    dressCode: '',
    rsvpOption: null,
    rsvpRequired: true,
    isPublic: true,
    maxAttendees: undefined,
  });
  const [selectedPlaylist, setSelectedPlaylist] = useState<SpotifyPlaylist | undefined>(undefined);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedStartTime, setSelectedStartTime] = useState(new Date());
  const [selectedEndTime, setSelectedEndTime] = useState(new Date(Date.now() + 3600000)); // +1 hour

  const handleCreateEvent = () => {
    // Validate form data
    if (!formData.title.trim()) {
      Alert.alert('Error', 'Please enter an event title');
      return;
    }
    if (!formData.date) {
      Alert.alert('Error', 'Please select a date');
      return;
    }
    if (!formData.startTime) {
      Alert.alert('Error', 'Please select a start time');
      return;
    }
    if (!formData.endTime) {
      Alert.alert('Error', 'Please select an end time');
      return;
    }
    if (!formData.location.trim()) {
      Alert.alert('Error', 'Please enter a location');
      return;
    }

    try {
      // Create event with user ID and playlist
      const newEvent = addEvent({
        ...formData,
        title: formData.title.trim(),
        location: formData.location.trim(),
        description: formData.description.trim(),
        dressCode: formData.dressCode.trim(),
        spotifyPlaylist: selectedPlaylist,
      });

      // Show success message and navigate back to home
      Alert.alert(
        'Success!', 
        'Event created successfully!',
        [
          {
            text: 'View Event',
            onPress: () => {
              // Navigate to the new event detail
              router.push({
                pathname: '/(app)/event-detail',
                params: { eventId: newEvent.id }
              });
            }
          },
          {
            text: 'Go Home',
            onPress: () => {
              // Navigate back to home screen to see the new event
              router.push('/(tabs)');
            },
            style: 'cancel'
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to create event. Please try again.');
    }
  };

  const handleBack = () => {
    router.back();
  };

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      const formattedDate = formatDate(date);
      setFormData(prev => ({ ...prev, date: formattedDate }));
    }
  };

  const handleStartTimeChange = (event: any, date?: Date) => {
    setShowStartTimePicker(false);
    if (date) {
      setSelectedStartTime(date);
      const formattedTime = formatTime(date);
      setFormData(prev => ({ ...prev, startTime: formattedTime }));
      
      // Update end time to be at least 1 hour after start time
      const newEndTime = new Date(date.getTime() + 3600000);
      setSelectedEndTime(newEndTime);
      setFormData(prev => ({ ...prev, endTime: formatTime(newEndTime) }));
    }
  };

  const handleEndTimeChange = (event: any, date?: Date) => {
    setShowEndTimePicker(false);
    if (date) {
      if (date > selectedStartTime) {
        setSelectedEndTime(date);
        const formattedTime = formatTime(date);
        setFormData(prev => ({ ...prev, endTime: formattedTime }));
      } else {
        // If end time is before start time, set it to 1 hour after start time
        const newEndTime = new Date(selectedStartTime.getTime() + 3600000);
        setSelectedEndTime(newEndTime);
        setFormData(prev => ({ ...prev, endTime: formatTime(newEndTime) }));
      }
    }
  };

  const formatDate = (date: Date): string => {
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    };
    return date.toLocaleString('en-US', options);
  };

  const formatTime = (date: Date): string => {
    const options: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    };
    return date.toLocaleString('en-US', options);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <KeyboardAvoidingView 
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        {/* Header */}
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
        {/* Form */}
        <View style={styles.form}>
          {/* Event Title */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Event Title</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter event title"
              placeholderTextColor="#71717a"
              value={formData.title}
              onChangeText={(text) => setFormData({ ...formData, title: text })}
            />
          </View>

          {/* Date */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Date</Text>
            <Pressable 
              style={styles.input}
              onPress={() => setShowDatePicker(true)}
            >
              <Text style={[styles.inputText, formData.date ? { color: '#ffffff' } : undefined]}>
                {formData.date || 'Select date'}
              </Text>
              <FontAwesome5 name="calendar" size={16} color="#71717a" />
            </Pressable>
          </View>

          {/* Time */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Time</Text>
            <View style={styles.timeContainer}>
              <Pressable 
                style={[styles.input, styles.timeInput]}
                onPress={() => setShowStartTimePicker(true)}
              >
                <Text style={[styles.inputText, formData.startTime ? { color: '#ffffff' } : undefined]}>
                  {formData.startTime || 'Start time'}
                </Text>
                <FontAwesome5 name="clock" size={16} color="#71717a" />
              </Pressable>

              <Text style={styles.timeSeperator}>to</Text>

              <Pressable 
                style={[styles.input, styles.timeInput]}
                onPress={() => setShowEndTimePicker(true)}
              >
                <Text style={[styles.inputText, formData.endTime ? { color: '#ffffff' } : undefined]}>
                  {formData.endTime || 'End time'}
                </Text>
                <FontAwesome5 name="clock" size={16} color="#71717a" />
              </Pressable>
            </View>
          </View>

          {/* Date Picker */}
          {showDatePicker && (
            <DateTimePicker
              value={selectedDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleDateChange}
              minimumDate={new Date()}
              textColor="#ffffff"
            />
          )}

          {/* Start Time Picker */}
          {showStartTimePicker && (
            <DateTimePicker
              value={selectedStartTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleStartTimeChange}
              textColor="#ffffff"
            />
          )}

          {/* End Time Picker */}
          {showEndTimePicker && (
            <DateTimePicker
              value={selectedEndTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleEndTimeChange}
              textColor="#ffffff"
              minimumDate={selectedStartTime}
            />
          )}

          {/* Location */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Location</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter location"
              placeholderTextColor="#71717a"
              value={formData.location}
              onChangeText={(text) => setFormData({ ...formData, location: text })}
            />
          </View>

          {/* Description */}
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

          {/* RSVP Options */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>RSVP Options</Text>
            <View style={styles.rsvpOptions}>
              {(['Yes', 'No', 'Maybe'] as const).map((option) => (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.rsvpOption,
                    formData.rsvpOption === option && styles.rsvpOptionSelected
                  ]}
                  onPress={() => setFormData(prev => ({ ...prev, rsvpOption: option }))}
                >
                  <Text style={[
                    styles.rsvpOptionText,
                    formData.rsvpOption === option && styles.rsvpOptionTextSelected
                  ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Dress Code */}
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

          {/* Spotify Playlist */}
          <SpotifyPlaylistSelector
            selectedPlaylist={selectedPlaylist}
            onPlaylistSelect={setSelectedPlaylist}
          />

          {/* Event Settings */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Event Settings</Text>
            
            {/* RSVP Required */}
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

            {/* Public Event */}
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

            {/* Max Attendees */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Max Attendees (Optional)</Text>
              <TextInput
                style={styles.input}
                placeholder="No limit"
                placeholderTextColor="#71717a"
                value={formData.maxAttendees?.toString() || ''}
                onChangeText={(text) => {
                  const value = text.trim() === '' ? undefined : parseInt(text);
                  setFormData(prev => ({ ...prev, maxAttendees: value }));
                }}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        {/* Create Button */}
        <TouchableOpacity 
          style={styles.createButton}
          onPress={handleCreateEvent}
        >
          <Text style={styles.createButtonText}>Create Event</Text>
        </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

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
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeInput: {
    flex: 1,
  },
  timeSeperator: {
    color: '#71717a',
    fontSize: 16,
  },
  inputText: {
    color: '#71717a',
    fontSize: 16,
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
}); 