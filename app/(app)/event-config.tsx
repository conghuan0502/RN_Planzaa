import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, Image, ScrollView, Pressable, Alert, TextInput, Switch, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEvents } from '../../contexts/EventContext';
import { useAuth } from '../../contexts/AuthContext';
import { Event } from '../../types/event';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Platform } from 'react-native';
import { getPosterUrl, hasValidPoster } from '../../utils/posterUtils';
import eventService from '../../services/eventService';

export default function EventConfig() {
  const { eventId } = useLocalSearchParams<{ eventId: string }>();
  const { events, refreshEvents } = useEvents();
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);

  // Find the event by ID
  const event = events.find(e => e.id === eventId);

  // Form state for editing
  const [formData, setFormData] = useState<Partial<Event>>({});
  const [selectedStartDate, setSelectedStartDate] = useState(new Date());
  const [selectedEndDate, setSelectedEndDate] = useState(new Date());
  const [selectedStartTime, setSelectedStartTime] = useState(new Date());
  const [selectedEndTime, setSelectedEndTime] = useState(new Date());

  useEffect(() => {
    if (event) {
      setFormData(event);
      // Parse date and time strings to Date objects
      try {
        // startDate is an ISO string from the API (e.g., "2024-12-21T00:00:00.000Z")
        if (event.startDate) {
          const date = new Date(event.startDate);
          setSelectedStartDate(date);
        }

        // endDate for multi-day events
        if (event.endDate) {
          const date = new Date(event.endDate);
          setSelectedEndDate(date);
        } else if (event.startDate) {
          // Default to same as start date if no end date
          setSelectedEndDate(new Date(event.startDate));
        }

        // Parse time strings if they exist
        if (event.startTime) {
          // Create a date object for time picker (using today's date with the event time)
          const timeParts = event.startTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
          if (timeParts) {
            const hours = parseInt(timeParts[1]);
            const minutes = parseInt(timeParts[2]);
            const isPM = timeParts[3].toUpperCase() === 'PM';
            const adjustedHours = isPM && hours !== 12 ? hours + 12 : (!isPM && hours === 12 ? 0 : hours);
            const startTime = new Date();
            startTime.setHours(adjustedHours, minutes, 0, 0);
            setSelectedStartTime(startTime);
          }
        }

        if (event.endTime) {
          const timeParts = event.endTime.match(/(\d+):(\d+)\s*(AM|PM)/i);
          if (timeParts) {
            const hours = parseInt(timeParts[1]);
            const minutes = parseInt(timeParts[2]);
            const isPM = timeParts[3].toUpperCase() === 'PM';
            const adjustedHours = isPM && hours !== 12 ? hours + 12 : (!isPM && hours === 12 ? 0 : hours);
            const endTime = new Date();
            endTime.setHours(adjustedHours, minutes, 0, 0);
            setSelectedEndTime(endTime);
          }
        }
      } catch (error) {
        console.error('Error parsing date:', error);
      }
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

  // Check if current user is the host
  const isHost = event.organizer === user?.id;
  
  if (!isHost) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.errorContainer}>
          <FontAwesome5 name="lock" size={48} color="#f59e0b" />
          <Text style={styles.errorTitle}>Access Denied</Text>
          <Text style={styles.errorText}>Only the event host can modify this event.</Text>
          <Pressable style={styles.errorBackButton} onPress={() => router.back()}>
            <Text style={styles.errorBackButtonText}>Go Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleCancelEdit = () => {
    // Reset form data to original event data
    if (event) {
      setFormData(event);
      setIsEditing(false);
    }
  };

  const handleBack = () => {
    if (isEditing) {
      Alert.alert(
        'Discard Changes?',
        'Are you sure you want to discard your changes?',
        [
          { text: 'Stay', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              handleCancelEdit();
              router.back();
            }
          }
        ]
      );
    } else {
      router.back();
    }
  };

  const handleSave = async () => {
    if (!eventId || !event) return;

    // Validate required fields
    if (!formData.title?.trim()) {
      Alert.alert('Validation Error', 'Event title is required.');
      return;
    }

    if (!formData.description?.trim()) {
      Alert.alert('Validation Error', 'Event description is required.');
      return;
    }

    setIsSaving(true);
    try {
      // Prepare the update data - only send changed fields
      const updateData: any = {};

      if (formData.title !== event.title) updateData.title = formData.title;
      if (formData.description !== event.description) updateData.description = formData.description;
      if (formData.startDate !== event.startDate) updateData.startDate = formData.startDate;
      if (formData.endDate !== event.endDate) updateData.endDate = formData.endDate;
      if (formData.startTime !== event.startTime) updateData.startTime = formData.startTime;
      if (formData.endTime !== event.endTime) updateData.endTime = formData.endTime;
      if (formData.dressCode !== event.dressCode) updateData.dressCode = formData.dressCode;

      // Handle location updates
      if (formData.location?.name !== event.location?.name ||
          formData.location?.address !== event.location?.address) {
        updateData.location = formData.location;
      }

      // Check if there are any changes
      if (Object.keys(updateData).length === 0) {
        Alert.alert('No Changes', 'No changes were made to the event.');
        setIsEditing(false);
        return;
      }

      console.log('📤 Updating event with data:', updateData);

      // Call the API to update the event
      const updatedEvent = await eventService.updateEvent(eventId, updateData);

      console.log('✅ Event updated successfully:', updatedEvent);

      // Refresh events to get the latest data
      await refreshEvents();

      Alert.alert('Success', 'Event updated successfully!');
      setIsEditing(false);
    } catch (error: any) {
      console.error('❌ Error updating event:', error);
      console.error('Error details:', error.response?.data);
      Alert.alert(
        'Update Failed',
        error.response?.data?.message || error.message || 'Failed to update event. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Event?',
      'Are you sure you want to delete this event? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (!eventId) return;

            setIsDeleting(true);
            try {
              // Call the API to delete the event
              await eventService.deleteEvent(eventId);

              // Navigate to home screen first to avoid rendering issues
              router.replace('/(tabs)');

              // Refresh events to remove the deleted event from the list
              await refreshEvents();

              // Show success message after navigation
              setTimeout(() => {
                Alert.alert('Success', 'Event has been deleted successfully.');
              }, 300);
            } catch (error: any) {
              console.error('Error deleting event:', error);
              setIsDeleting(false);
              Alert.alert(
                'Delete Failed',
                error.response?.data?.message || error.message || 'Failed to delete event. Please try again.'
              );
            }
          }
        }
      ]
    );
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

  const handleStartDateChange = (event: any, date?: Date) => {
    setShowStartDatePicker(false);
    if (date) {
      setSelectedStartDate(date);
      // Store as ISO string for API compatibility
      setFormData(prev => ({ ...prev, startDate: date.toISOString() }));
    }
  };

  const handleEndDateChange = (event: any, date?: Date) => {
    setShowEndDatePicker(false);
    if (date) {
      setSelectedEndDate(date);
      // Store as ISO string for API compatibility
      setFormData(prev => ({ ...prev, endDate: date.toISOString() }));
    }
  };

  const handleStartTimeChange = (event: any, date?: Date) => {
    setShowStartTimePicker(false);
    if (date) {
      setSelectedStartTime(date);
      setFormData(prev => ({ ...prev, startTime: formatTime(date) }));
    }
  };

  const handleEndTimeChange = (event: any, date?: Date) => {
    setShowEndTimePicker(false);
    if (date) {
      setSelectedEndTime(date);
      setFormData(prev => ({ ...prev, endTime: formatTime(date) }));
    }
  };

  const renderEditableField = (
    label: string,
    value: string,
    field: keyof Event,
    placeholder?: string,
    multiline?: boolean
  ) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      {isEditing ? (
        <TextInput
          style={[styles.input, multiline && styles.textArea]}
          value={formData[field] as string || ''}
          onChangeText={(text) => setFormData(prev => ({ ...prev, [field]: text }))}
          placeholder={placeholder}
          placeholderTextColor="#71717a"
          multiline={multiline}
          numberOfLines={multiline ? 4 : 1}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
      ) : (
        <View style={styles.readOnlyField}>
          <Text style={styles.readOnlyText}>{value || 'Not set'}</Text>
        </View>
      )}
    </View>
  );

  const renderDateField = (label: string, value: string, onPress: () => void) => (
    <View style={styles.inputGroup}>
      <Text style={styles.label}>{label}</Text>
      {isEditing ? (
        <Pressable style={styles.input} onPress={onPress}>
          <Text style={[styles.inputText, value ? { color: '#ffffff' } : undefined]}>
            {value || 'Select date/time'}
          </Text>
          <FontAwesome5 name="calendar" size={16} color="#71717a" />
        </Pressable>
      ) : (
        <View style={styles.readOnlyField}>
          <Text style={styles.readOnlyText}>{value}</Text>
        </View>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={handleBack} style={styles.backButton}>
          <FontAwesome5 name="arrow-left" size={20} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>
          {isEditing ? 'Edit Event' : 'Event Configuration'}
        </Text>
        <View style={styles.headerActions}>
          {isEditing ? (
            <>
              <Pressable
                onPress={handleCancelEdit}
                style={styles.cancelButton}
                disabled={isSaving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSave}
                style={[styles.saveButton, isSaving && styles.disabledButton]}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save</Text>
                )}
              </Pressable>
            </>
          ) : (
            <Pressable onPress={() => setIsEditing(true)} style={styles.editButton}>
              <FontAwesome5 name="edit" size={16} color="#ffffff" />
              <Text style={styles.editButtonText}>Edit</Text>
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
        <View style={styles.imageSection}>
          <Image
            source={{
              uri: getPosterUrl(event.poster) || ''
            }}
            style={styles.coverImage}
            resizeMode="cover"
          />
        </View>

        {/* Event Content */}
        <View style={styles.content}>
          {/* Event Title */}
          {renderEditableField('Event Title', event.title, 'title', 'Enter event title')}

          {/* Start Date */}
          {renderDateField(
            'Start Date',
            formData.startDate ? formatDate(new Date(formData.startDate)) : event.startDate ? formatDate(new Date(event.startDate)) : 'Not set',
            () => setShowStartDatePicker(true)
          )}

          {/* End Date */}
          {renderDateField(
            'End Date',
            formData.endDate ? formatDate(new Date(formData.endDate)) : event.endDate ? formatDate(new Date(event.endDate)) : formData.startDate ? formatDate(new Date(formData.startDate)) : 'Not set',
            () => setShowEndDatePicker(true)
          )}

          {/* Time */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Time</Text>
            {isEditing ? (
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

                <Text style={styles.timeSeparator}>to</Text>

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
            ) : (
              <View style={styles.readOnlyField}>
                <Text style={styles.readOnlyText}>
                  {event.startTime} - {event.endTime}
                </Text>
              </View>
            )}
          </View>

          {/* Location */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Location</Text>
            {isEditing ? (
              <TextInput
                style={styles.input}
                value={formData.location?.name || formData.location?.address || ''}
                onChangeText={(text) => setFormData(prev => ({ 
                  ...prev, 
                  location: { 
                    name: text,
                    address: text,
                    coordinates: prev.location?.coordinates || { lat: 0, lon: 0 }
                  } 
                }))}
                placeholder="Enter location"
                placeholderTextColor="#71717a"
              />
            ) : (
              <View style={styles.readOnlyField}>
                <Text style={styles.readOnlyText}>
                  {event.location?.name || event.location?.address || 'Not set'}
                </Text>
              </View>
            )}
          </View>

          {/* Description */}
          {renderEditableField(
            'Description', 
            event.description, 
            'description', 
            'Enter description',
            true
          )}

          {/* Dress Code */}
          {renderEditableField('Dress Code', event.dressCode || '', 'dressCode', 'Enter dress code')}

          {/* Date Pickers */}
          {showStartDatePicker && (
            <DateTimePicker
              value={selectedStartDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleStartDateChange}
              minimumDate={new Date()}
              textColor="#ffffff"
            />
          )}

          {showEndDatePicker && (
            <DateTimePicker
              value={selectedEndDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleEndDateChange}
              minimumDate={selectedStartDate}
              textColor="#ffffff"
            />
          )}

          {showStartTimePicker && (
            <DateTimePicker
              value={selectedStartTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleStartTimeChange}
              textColor="#ffffff"
            />
          )}

          {showEndTimePicker && (
            <DateTimePicker
              value={selectedEndTime}
              mode="time"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={handleEndTimeChange}
              textColor="#ffffff"
            />
          )}

          {/* Danger Zone */}
          <View style={styles.dangerZone}>
            <Text style={styles.dangerZoneTitle}>Danger Zone</Text>
            <Pressable
              style={[styles.deleteButton, isDeleting && styles.disabledButton]}
              onPress={handleDelete}
              disabled={isDeleting || isSaving}
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <FontAwesome5 name="trash" size={16} color="#ffffff" />
                  <Text style={styles.deleteButtonText}>Delete Event</Text>
                </>
              )}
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
    flex: 1,
    textAlign: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  editButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  editButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  cancelButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  cancelButtonText: {
    color: '#71717a',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#10b981',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  disabledButton: {
    opacity: 0.5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 20,
  },
  imageSection: {
    position: 'relative',
  },
  coverImage: {
    width: '100%',
    height: 200,
  },
  changeImageButton: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  changeImageText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    padding: 20,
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
    color: '#71717a',
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    paddingTop: 16,
    textAlignVertical: 'top',
  },
  readOnlyField: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
  },
  readOnlyText: {
    color: '#e4e4e7',
    fontSize: 16,
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeInput: {
    flex: 1,
  },
  timeSeparator: {
    color: '#71717a',
    fontSize: 16,
  },
  section: {
    gap: 16,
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
  dangerZone: {
    marginTop: 32,
    padding: 20,
    backgroundColor: '#1f1f23',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  dangerZoneTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ef4444',
    marginBottom: 16,
  },
  deleteButton: {
    backgroundColor: '#ef4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  deleteButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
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
});
