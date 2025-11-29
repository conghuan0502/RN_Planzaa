import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { localNotificationService } from '../../services/localNotificationService';

interface ReminderModalProps {
  visible: boolean;
  onClose: () => void;
  eventId: string;
  eventTitle: string;
  eventStartDate: string;
  eventStartTime: string;
}

export default function ReminderModal({
  visible,
  onClose,
  eventId,
  eventTitle,
  eventStartDate,
  eventStartTime,
}: ReminderModalProps) {
  const [selectedOption, setSelectedOption] = useState<'30min' | 'custom' | null>(null);
  const [customDate, setCustomDate] = useState(new Date());
  const [customTime, setCustomTime] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [existingReminder, setExistingReminder] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Parse event start date/time
  const eventDateTime = React.useMemo(() => {
    const baseDate = new Date(eventStartDate);
    if (eventStartTime) {
      const match = eventStartTime.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
      if (match) {
        let hours = parseInt(match[1], 10);
        const minutes = parseInt(match[2] || '0', 10);
        const isPM = match[3].toUpperCase() === 'PM';
        if (hours === 12) hours = isPM ? 12 : 0;
        else if (isPM) hours += 12;
        baseDate.setHours(hours, minutes, 0, 0);
      }
    }
    return baseDate;
  }, [eventStartDate, eventStartTime]);

  // Load existing reminder on mount
  useEffect(() => {
    if (visible) {
      loadExistingReminder();
    }
  }, [visible, eventId]);

  const loadExistingReminder = async () => {
    try {
      const reminder = await localNotificationService.getReminder(eventId);
      setExistingReminder(reminder);

      if (reminder) {
        const reminderTime = new Date(reminder.reminderTime);
        const eventStart = eventDateTime;
        const diffMinutes = Math.floor((eventStart.getTime() - reminderTime.getTime()) / (1000 * 60));

        if (diffMinutes === 30) {
          setSelectedOption('30min');
        } else {
          setSelectedOption('custom');
          setCustomDate(reminderTime);
          setCustomTime(reminderTime);
        }
      }
    } catch (error) {
      console.error('Error loading existing reminder:', error);
    }
  };

  const handleSetReminder = async () => {
    try {
      setIsLoading(true);

      let reminderTime: Date;

      if (selectedOption === '30min') {
        reminderTime = localNotificationService.calculateReminderTime(eventDateTime, 30);
      } else if (selectedOption === 'custom') {
        // Combine custom date and time properly in LOCAL timezone
        // We need to be careful with Date objects - they store UTC internally
        // but getFullYear(), getMonth(), getDate() etc return LOCAL values

        // Extract year, month, day from the date picker (in local timezone)
        const year = customDate.getFullYear();
        const month = customDate.getMonth();
        const day = customDate.getDate();

        // Extract hours and minutes from the time picker (in local timezone)
        const hours = customTime.getHours();
        const minutes = customTime.getMinutes();

        // Create a new Date in LOCAL timezone using the Date constructor
        // new Date(year, month, day, hours, minutes) creates a date in LOCAL time
        reminderTime = new Date(year, month, day, hours, minutes, 0, 0);
      } else {
        Alert.alert('Error', 'Please select a reminder option');
        setIsLoading(false);
        return;
      }

      // Validate reminder time is in the future
      const now = new Date();
      if (reminderTime <= now) {
        Alert.alert(
          'Invalid Time',
          `Reminder time must be in the future.\n\nNow: ${now.toLocaleString()}\nReminder: ${reminderTime.toLocaleString()}`
        );
        setIsLoading(false);
        return;
      }

      // Validate reminder time is before event start
      if (reminderTime >= eventDateTime) {
        Alert.alert(
          'Invalid Time',
          `Reminder must be set before the event starts.\n\nEvent: ${eventDateTime.toLocaleString()}\nReminder: ${reminderTime.toLocaleString()}`
        );
        setIsLoading(false);
        return;
      }

      const result = await localNotificationService.scheduleReminder(
        eventId,
        eventTitle,
        eventDateTime,
        reminderTime
      );

      if (result.success) {
        Alert.alert(
          'Reminder Set',
          `You'll be reminded on:\n${reminderTime.toLocaleString()}\n\n(${localNotificationService.formatReminderTime(reminderTime.toISOString())})`,
          [{ text: 'OK', onPress: onClose }]
        );
      } else {
        Alert.alert('Error', result.error || 'Failed to set reminder');
      }
    } catch (error) {
      console.error('Error setting reminder:', error);
      Alert.alert('Error', 'Failed to set reminder. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancelReminder = async () => {
    try {
      setIsLoading(true);
      const success = await localNotificationService.cancelReminder(eventId);

      if (success) {
        Alert.alert('Reminder Cancelled', 'Your reminder has been removed', [
          { text: 'OK', onPress: onClose },
        ]);
      } else {
        Alert.alert('Error', 'Failed to cancel reminder');
      }
    } catch (error) {
      console.error('Error cancelling reminder:', error);
      Alert.alert('Error', 'Failed to cancel reminder');
    } finally {
      setIsLoading(false);
    }
  };

  const onDateChange = (event: any, selectedDate?: Date) => {
    setShowDatePicker(Platform.OS === 'ios');
    if (selectedDate) {
      setCustomDate(selectedDate);
    }
  };

  const onTimeChange = (event: any, selectedTime?: Date) => {
    setShowTimePicker(Platform.OS === 'ios');
    if (selectedTime) {
      setCustomTime(selectedTime);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <FontAwesome5 name="bell" size={20} color="#f59e0b" />
              <Text style={styles.headerTitle}>Set Reminder</Text>
            </View>
            <Pressable onPress={onClose} style={styles.closeButton}>
              <FontAwesome5 name="times" size={20} color="#a1a1aa" />
            </Pressable>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
            {/* Event Info */}
            <View style={styles.eventInfo}>
              <Text style={styles.eventTitle}>{eventTitle}</Text>
              <View style={styles.eventTimeRow}>
                <FontAwesome5 name="calendar" size={12} color="#71717a" />
                <Text style={styles.eventTime}>
                  {eventDateTime.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                  })}{' '}
                  at{' '}
                  {eventDateTime.toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            </View>

            {/* Existing Reminder Info */}
            {existingReminder && (
              <View style={styles.existingReminderBanner}>
                <FontAwesome5 name="check-circle" size={16} color="#10b981" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.existingReminderText}>
                    Reminder active
                  </Text>
                  <Text style={styles.existingReminderTime}>
                    {localNotificationService.formatReminderTime(existingReminder.reminderTime)}
                  </Text>
                </View>
              </View>
            )}

            {/* Reminder Options */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>When do you want to be reminded?</Text>

              {/* 30 Minutes Before */}
              <Pressable
                style={[
                  styles.optionCard,
                  selectedOption === '30min' && styles.optionCardSelected,
                ]}
                onPress={() => setSelectedOption('30min')}
              >
                <View style={styles.optionLeft}>
                  <View
                    style={[
                      styles.radio,
                      selectedOption === '30min' && styles.radioSelected,
                    ]}
                  >
                    {selectedOption === '30min' && (
                      <View style={styles.radioDot} />
                    )}
                  </View>
                  <View style={styles.optionContent}>
                    <Text style={styles.optionTitle}>30 minutes before</Text>
                    <Text style={styles.optionDescription}>
                      {localNotificationService
                        .calculateReminderTime(eventDateTime, 30)
                        .toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                    </Text>
                  </View>
                </View>
                <FontAwesome5 name="clock" size={18} color="#f59e0b" />
              </Pressable>

              {/* Custom Time */}
              <Pressable
                style={[
                  styles.optionCard,
                  selectedOption === 'custom' && styles.optionCardSelected,
                ]}
                onPress={() => setSelectedOption('custom')}
              >
                <View style={styles.optionLeft}>
                  <View
                    style={[
                      styles.radio,
                      selectedOption === 'custom' && styles.radioSelected,
                    ]}
                  >
                    {selectedOption === 'custom' && (
                      <View style={styles.radioDot} />
                    )}
                  </View>
                  <View style={styles.optionContent}>
                    <Text style={styles.optionTitle}>Custom time</Text>
                    <Text style={styles.optionDescription}>
                      Choose your own reminder time
                    </Text>
                  </View>
                </View>
                <FontAwesome5 name="calendar-alt" size={18} color="#3b82f6" />
              </Pressable>
            </View>

            {/* Custom Date/Time Pickers */}
            {selectedOption === 'custom' && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Select Date & Time</Text>

                {/* Date Picker Button */}
                <Pressable
                  style={styles.pickerButton}
                  onPress={() => setShowDatePicker(true)}
                >
                  <FontAwesome5 name="calendar" size={16} color="#3b82f6" />
                  <Text style={styles.pickerButtonText}>
                    {customDate.toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                </Pressable>

                {/* Time Picker Button */}
                <Pressable
                  style={styles.pickerButton}
                  onPress={() => setShowTimePicker(true)}
                >
                  <FontAwesome5 name="clock" size={16} color="#f59e0b" />
                  <Text style={styles.pickerButtonText}>
                    {customTime.toLocaleTimeString('en-US', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Text>
                </Pressable>

                {/* Date Picker */}
                {showDatePicker && (
                  <DateTimePicker
                    value={customDate}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={onDateChange}
                    minimumDate={new Date()}
                    maximumDate={eventDateTime}
                  />
                )}

                {/* Time Picker */}
                {showTimePicker && (
                  <DateTimePicker
                    value={customTime}
                    mode="time"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={onTimeChange}
                  />
                )}
              </View>
            )}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footer}>
            {existingReminder && (
              <Pressable
                style={styles.cancelReminderButton}
                onPress={handleCancelReminder}
                disabled={isLoading}
              >
                <FontAwesome5 name="trash" size={14} color="#ef4444" />
                <Text style={styles.cancelReminderButtonText}>Cancel Reminder</Text>
              </Pressable>
            )}

            <View style={styles.footerActions}>
              <Pressable style={styles.secondaryButton} onPress={onClose}>
                <Text style={styles.secondaryButtonText}>Close</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.primaryButton,
                  (!selectedOption || isLoading) && styles.primaryButtonDisabled,
                ]}
                onPress={handleSetReminder}
                disabled={!selectedOption || isLoading}
              >
                <FontAwesome5 name="bell" size={14} color="#ffffff" />
                <Text style={styles.primaryButtonText}>
                  {isLoading ? 'Setting...' : existingReminder ? 'Update Reminder' : 'Set Reminder'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#18181b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: '#27272a',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  closeButton: {
    padding: 8,
  },
  content: {
    padding: 20,
  },
  eventInfo: {
    backgroundColor: '#27272a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  eventTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eventTime: {
    fontSize: 14,
    color: '#a1a1aa',
  },
  existingReminderBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#10b98120',
    padding: 14,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#10b981',
  },
  existingReminderText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10b981',
  },
  existingReminderTime: {
    fontSize: 13,
    color: '#71717a',
    marginTop: 2,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#a1a1aa',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#27272a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#3f3f46',
  },
  optionCardSelected: {
    backgroundColor: '#f59e0b15',
    borderColor: '#f59e0b',
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#3f3f46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: {
    borderColor: '#f59e0b',
  },
  radioDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#f59e0b',
  },
  optionContent: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  optionDescription: {
    fontSize: 13,
    color: '#71717a',
  },
  pickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#27272a',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  pickerButtonText: {
    fontSize: 15,
    color: '#ffffff',
    fontWeight: '500',
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#27272a',
    gap: 12,
  },
  footerActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelReminderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#ef444420',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef4444',
  },
  cancelReminderButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ef4444',
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: '#27272a',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  primaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f59e0b',
    paddingVertical: 14,
    borderRadius: 12,
  },
  primaryButtonDisabled: {
    backgroundColor: '#3f3f46',
    opacity: 0.5,
  },
  primaryButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
  },
});
