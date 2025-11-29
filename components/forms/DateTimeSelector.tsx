import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';

interface DateTimeSelectorProps {
  startDate: string;
  endDate?: string;
  startTime: string;
  endTime: string;
  onDateChange: (date: string) => void;
  onEndDateChange: (date: string) => void;
  onStartTimeChange: (time: string) => void;
  onEndTimeChange: (time: string) => void;
  isMultiDay: boolean;
  onToggleMultiDay: (isMultiDay: boolean) => void;
  // Optional ISO emitters for reliable parsing
  onDateChangeISO?: (iso: string) => void;
  onEndDateChangeISO?: (iso: string) => void;
}

export const DateTimeSelector: React.FC<DateTimeSelectorProps> = ({
  startDate,
  endDate,
  startTime,
  endTime,
  onDateChange,
  onEndDateChange,
  onStartTimeChange,
  onEndTimeChange,
  isMultiDay,
  onToggleMultiDay,
  onDateChangeISO,
  onEndDateChangeISO,
}) => {
  const [showDateModal, setShowDateModal] = useState(false);
  const [showEndDateModal, setShowEndDateModal] = useState(false);
  const [showStartTimeModal, setShowStartTimeModal] = useState(false);
  const [showEndTimeModal, setShowEndTimeModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedEndDate, setSelectedEndDate] = useState(new Date());
  const [selectedStartTime, setSelectedStartTime] = useState(new Date());
  const [selectedEndTime, setSelectedEndTime] = useState(new Date(Date.now() + 3600000));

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
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    };
    // Replace the AM/PM part and trim any whitespace.
    return new Intl.DateTimeFormat('en-US', options).format(date);
  };

  const handleDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowDateModal(false);
    }
    if (date) {
      setSelectedDate(date);
      onDateChange(formatDate(date));
      if (onDateChangeISO) onDateChangeISO(date.toISOString());
      // Ensure end date is not before start date
      if (isMultiDay && selectedEndDate < date) {
        setSelectedEndDate(date);
        onEndDateChange(formatDate(date));
         if (onEndDateChangeISO) onEndDateChangeISO(date.toISOString());
      }
    }
  };

  const handleEndDateChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowEndDateModal(false);
    }
    if (date) {
      if (date >= selectedDate) {
        setSelectedEndDate(date);
        onEndDateChange(formatDate(date));
        if (onEndDateChangeISO) onEndDateChangeISO(date.toISOString());
      } else {
        setSelectedEndDate(selectedDate);
        onEndDateChange(formatDate(selectedDate));
        if (onEndDateChangeISO) onEndDateChangeISO(selectedDate.toISOString());
      }
    }
  };

  const handleStartTimeChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowStartTimeModal(false);
    }
    if (date) {
      setSelectedStartTime(date);
      onStartTimeChange(formatTime(date));
      
      // Update end time to be at least 1 hour after start time
      const newEndTime = new Date(date.getTime() + 3600000);
      setSelectedEndTime(newEndTime);
      onEndTimeChange(formatTime(newEndTime));
    }
  };

  const handleEndTimeChange = (event: any, date?: Date) => {
    if (Platform.OS === 'android') {
      setShowEndTimeModal(false);
    }
    if (date) {
      if (date > selectedStartTime) {
        setSelectedEndTime(date);
        onEndTimeChange(formatTime(date));
      } else {
        // If end time is before start time, set it to 1 hour after start time
        const newEndTime = new Date(selectedStartTime.getTime() + 3600000);
        setSelectedEndTime(newEndTime);
        onEndTimeChange(formatTime(newEndTime));
      }
    }
  };

  const confirmDate = () => {
    setShowDateModal(false);
  };

  const confirmEndDate = () => {
    setShowEndDateModal(false);
  };

  const confirmStartTime = () => {
    setShowStartTimeModal(false);
  };

  const confirmEndTime = () => {
    setShowEndTimeModal(false);
  };

  return (
    <View style={styles.container}>
      {/* Date Selector */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Date</Text>
        <View style={styles.multiDayRow}>
          <Text style={styles.multiDayLabel}>Multi-day event</Text>
          <TouchableOpacity
            style={[styles.toggleButton, isMultiDay && styles.toggleButtonActive]}
            onPress={() => {
              const next = !isMultiDay;
              onToggleMultiDay(next);
              if (next && startDate) {
                // Initialize end date to start date when enabling
                const start = selectedDate;
                setSelectedEndDate(start);
                onEndDateChange(formatDate(start));
              } else if (!next) {
                // Clearing end date when disabling handled by parent if needed
              }
            }}
          >
            <Text style={[styles.toggleButtonText, isMultiDay && styles.toggleButtonTextActive]}>
              {isMultiDay ? 'On' : 'Off'}
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={styles.selectorButton}
          onPress={() => setShowDateModal(true)}
        >
          <View style={styles.selectorContent}>
            <View style={styles.iconContainer}>
              <FontAwesome5 name="calendar-alt" size={20} color="#3b82f6" />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.selectorLabel}>Event Date</Text>
              <Text style={[styles.selectorValue, !startDate && styles.placeholderText]}>
                {startDate || 'Select a date'}
              </Text>
            </View>
          </View>
          <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
        </TouchableOpacity>
        {isMultiDay && (
          <TouchableOpacity
            style={[styles.selectorButton, { marginTop: 12 }]}
            onPress={() => setShowEndDateModal(true)}
          >
            <View style={styles.selectorContent}>
              <View style={styles.iconContainer}>
                <FontAwesome5 name="calendar-check" size={20} color="#3b82f6" />
              </View>
              <View style={styles.textContainer}>
                <Text style={styles.selectorLabel}>End Date</Text>
                <Text style={[styles.selectorValue, !endDate && styles.placeholderText]}>
                  {endDate || 'Select end date'}
                </Text>
              </View>
            </View>
            <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
          </TouchableOpacity>
        )}
      </View>

      {/* Time Selector */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Time</Text>
        <View style={styles.timeContainer}>
          <TouchableOpacity
            style={[styles.selectorButton, styles.timeButton]}
            onPress={() => setShowStartTimeModal(true)}
          >
            <View style={styles.selectorContent}>
              <View style={styles.iconContainer}>
                <FontAwesome5 name="clock" size={20} color="#10b981" />
              </View>
              <View style={styles.textContainer}>
                <Text style={styles.selectorLabel}>Start Time</Text>
                <Text style={[styles.selectorValue, !startTime && styles.placeholderText]}>
                  {startTime || 'Select time'}
                </Text>
              </View>
            </View>
            <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
          </TouchableOpacity>

          <View style={styles.timeDivider}>
            <View style={styles.timeDividerLine} />
            <Text style={styles.timeDividerText}>to</Text>
            <View style={styles.timeDividerLine} />
          </View>

          <TouchableOpacity
            style={[styles.selectorButton, styles.timeButton]}
            onPress={() => setShowEndTimeModal(true)}
          >
            <View style={styles.selectorContent}>
              <View style={styles.iconContainer}>
                <FontAwesome5 name="clock" size={20} color="#ef4444" />
              </View>
              <View style={styles.textContainer}>
                <Text style={styles.selectorLabel}>End Time</Text>
                <Text style={[styles.selectorValue, !endTime && styles.placeholderText]}>
                  {endTime || 'Select time'}
                </Text>
              </View>
            </View>
            <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Date Picker Modal */}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={showDateModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowDateModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Date</Text>
                <TouchableOpacity onPress={confirmDate} style={styles.confirmButton}>
                  <Text style={styles.confirmButtonText}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedDate}
                mode="date"
                display="spinner"
                onChange={handleDateChange}
                minimumDate={new Date()}
                textColor="#ffffff"
                style={styles.picker}
              />
            </View>
          </View>
        </Modal>
      ) : (
        showDateModal && (
          <DateTimePicker
            value={selectedDate}
            mode="date"
            display="default"
            onChange={handleDateChange}
            minimumDate={new Date()}
          />
        )
      )}

      {/* End Date Picker Modal */}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={showEndDateModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowEndDateModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select End Date</Text>
                <TouchableOpacity onPress={confirmEndDate} style={styles.confirmButton}>
                  <Text style={styles.confirmButtonText}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedEndDate}
                mode="date"
                display="spinner"
                onChange={handleEndDateChange}
                minimumDate={selectedDate}
                textColor="#ffffff"
                style={styles.picker}
              />
            </View>
          </View>
        </Modal>
      ) : (
        showEndDateModal && (
          <DateTimePicker
            value={selectedEndDate}
            mode="date"
            display="default"
            onChange={handleEndDateChange}
            minimumDate={selectedDate}
          />
        )
      )}

      {/* Start Time Picker Modal */}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={showStartTimeModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowStartTimeModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select Start Time</Text>
                <TouchableOpacity onPress={confirmStartTime} style={styles.confirmButton}>
                  <Text style={styles.confirmButtonText}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedStartTime}
                mode="time"
                display="spinner"
                onChange={handleStartTimeChange}
                textColor="#ffffff"
                style={styles.picker}
              />
            </View>
          </View>
        </Modal>
      ) : (
        showStartTimeModal && (
          <DateTimePicker
            value={selectedStartTime}
            mode="time"
            display="default"
            onChange={handleStartTimeChange}
          />
        )
      )}

      {/* End Time Picker Modal */}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={showEndTimeModal}
          transparent={true}
          animationType="slide"
          onRequestClose={() => setShowEndTimeModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Select End Time</Text>
                <TouchableOpacity onPress={confirmEndTime} style={styles.confirmButton}>
                  <Text style={styles.confirmButtonText}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={selectedEndTime}
                mode="time"
                display="spinner"
                onChange={handleEndTimeChange}
                minimumDate={selectedStartTime}
                textColor="#ffffff"
                style={styles.picker}
              />
            </View>
          </View>
        </Modal>
      ) : (
        showEndTimeModal && (
          <DateTimePicker
            value={selectedEndTime}
            mode="time"
            display="default"
            onChange={handleEndTimeChange}
            minimumDate={selectedStartTime}
          />
        )
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 24,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  multiDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  multiDayLabel: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '500',
  },
  selectorButton: {
    backgroundColor: '#27272a',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  timeButton: {
    flex: 1,
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  selectorLabel: {
    fontSize: 12,
    color: '#71717a',
    marginBottom: 2,
  },
  selectorValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  placeholderText: {
    color: '#71717a',
    fontWeight: '400',
  },
  timeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  timeDivider: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
  },
  timeDividerLine: {
    width: 20,
    height: 1,
    backgroundColor: '#3f3f46',
    marginVertical: 4,
  },
  timeDividerText: {
    color: '#71717a',
    fontSize: 12,
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1f2937',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 20,
    paddingBottom: Platform.OS === 'ios' ? 40 : 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  confirmButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  confirmButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  picker: {
    backgroundColor: 'transparent',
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
