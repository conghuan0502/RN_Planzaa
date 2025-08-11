import { useState } from 'react';
import { StyleSheet, Text, View, TextInput, Pressable, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useEvents } from '../../contexts/EventContext';
import { CreateEventData } from '../../types/event';

export default function Create() {
  const { addEvent } = useEvents();
  const [formData, setFormData] = useState<CreateEventData>({
    title: '',
    date: '',
    startTime: '',
    endTime: '',
    location: '',
    description: '',
    dressCode: '',
    rsvpOption: null,
  });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedStartTime, setSelectedStartTime] = useState(new Date());
  const [selectedEndTime, setSelectedEndTime] = useState(new Date(Date.now() + 3600000)); // +1 hour

  const handleCreateEvent = () => {
    // Validate form data
    if (!formData.title || !formData.date || !formData.startTime || !formData.endTime || !formData.location) {
      // TODO: Show error message
      return;
    }

    // Create event
    addEvent(formData);

    // Navigate back to home
    router.push('/(tabs)');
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
        </View>

        {/* Create Button */}
        <TouchableOpacity 
          style={styles.createButton}
          onPress={handleCreateEvent}
        >
          <Text style={styles.createButtonText}>Create Event</Text>
        </TouchableOpacity>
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
}); 