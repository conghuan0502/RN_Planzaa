import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Pressable,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { HostAnnouncementPayload } from '../../types/notification';
import { apiService } from '../../services/api';

interface HostAnnouncementModalProps {
  visible: boolean;
  eventId: string;
  eventTitle: string;
  onClose: () => void;
  onSuccess?: (result: any) => void;
}

export default function HostAnnouncementModal({
  visible,
  eventId,
  eventTitle,
  onClose,
  onSuccess,
}: HostAnnouncementModalProps) {
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<'low' | 'normal' | 'high'>('normal');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!message.trim()) {
      Alert.alert('Error', 'Please enter a message');
      return;
    }

    try {
      setIsLoading(true);

      const payload = {
        message: message.trim(),
        title: title.trim() || 'Event Update',
        priority: priority,
      };

      console.log('📤 HostAnnouncementModal: Sending announcement:', {
        eventId,
        payload,
      });

      // API call to send host announcement
      const response = await apiService.sendHostAnnouncement(eventId, payload);

      console.log('✅ HostAnnouncementModal: Response received:', response);

      const participantCount = response.eligibleParticipants || 0;
      
      if (participantCount === 0) {
        Alert.alert(
          'Announcement Sent',
          'Your announcement was prepared successfully. However, none of your participants have push notifications enabled yet. They can enable notifications in their app settings to receive future announcements.',
          [
            {
              text: 'OK',
              onPress: () => {
                setMessage('');
                setTitle('');
                setPriority('normal');
                onSuccess && onSuccess(response);
                onClose();
              },
            },
          ]
        );
      } else {
        Alert.alert(
          'Success',
          `Announcement sent successfully to ${participantCount} participant${participantCount === 1 ? '' : 's'}`,
          [
            {
              text: 'OK',
              onPress: () => {
                setMessage('');
                setTitle('');
                setPriority('normal');
                onSuccess && onSuccess(response);
                onClose();
              },
            },
          ]
        );
      }
    } catch (error: any) {
      console.error('❌ HostAnnouncementModal: Error sending host announcement:', error);
      console.error('❌ Error details:', {
        message: error?.message,
        response: error?.response,
        status: error?.response?.status,
        data: error?.response?.data,
      });

      const errorMessage = error?.message || error?.response?.data?.message || 'Failed to send announcement. Please try again.';

      Alert.alert(
        'Error Sending Host Announcement',
        errorMessage
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    if (message.trim() || title.trim()) {
      Alert.alert(
        'Discard Changes?',
        'You have unsaved changes. Are you sure you want to close?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => {
              setMessage('');
              setTitle('');
              setPriority('normal');
              onClose();
            },
          },
        ]
      );
    } else {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <FontAwesome5 name="bullhorn" size={24} color="#8b5cf6" />
              <Text style={styles.headerTitle}>Send Announcement</Text>
            </View>
            <Pressable onPress={handleCancel} style={styles.closeButton}>
              <FontAwesome5 name="times" size={20} color="#71717a" />
            </Pressable>
          </View>

          {/* Event Info */}
          <View style={styles.eventInfo}>
            <Text style={styles.eventLabel}>Event</Text>
            <Text style={styles.eventTitle} numberOfLines={2}>
              {eventTitle}
            </Text>
          </View>

          <ScrollView 
            style={styles.content}
            showsVerticalScrollIndicator={false}
          >
            {/* Title Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Title (Optional)</Text>
              <TextInput
                style={styles.input}
                value={title}
                onChangeText={setTitle}
                placeholder="e.g., Event Update, Important Notice"
                placeholderTextColor="#71717a"
                maxLength={50}
              />
              <Text style={styles.characterCount}>{title.length}/50</Text>
            </View>

            {/* Priority Selector */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Priority</Text>
              <View style={styles.priorityContainer}>
                {(['low', 'normal', 'high'] as const).map((level) => (
                  <TouchableOpacity
                    key={level}
                    style={[
                      styles.priorityButton,
                      priority === level && styles.priorityButtonSelected,
                      level === 'low' && styles.priorityButtonLow,
                      level === 'high' && styles.priorityButtonHigh,
                    ]}
                    onPress={() => setPriority(level)}
                  >
                    <FontAwesome5
                      name={
                        level === 'high'
                          ? 'exclamation-triangle'
                          : level === 'normal'
                          ? 'bell'
                          : 'bell-slash'
                      }
                      size={16}
                      color={priority === level ? '#ffffff' : '#71717a'}
                    />
                    <Text
                      style={[
                        styles.priorityText,
                        priority === level && styles.priorityTextSelected,
                      ]}
                    >
                      {level.charAt(0).toUpperCase() + level.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Message Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Message *</Text>
              <TextInput
                style={[styles.input, styles.messageInput]}
                value={message}
                onChangeText={setMessage}
                placeholder="Write your announcement message here..."
                placeholderTextColor="#71717a"
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                maxLength={500}
              />
              <Text style={styles.characterCount}>{message.length}/500</Text>
            </View>

            {/* Info Box */}
            <View style={styles.infoBox}>
              <View style={styles.infoHeader}>
                <FontAwesome5 name="info-circle" size={16} color="#3b82f6" />
                <Text style={styles.infoTitle}>About Announcements</Text>
              </View>
              <Text style={styles.infoText}>
                • Your message will be sent to all event participants
              </Text>
              <Text style={styles.infoText}>
                • Participants can disable announcements in their settings
              </Text>
              <Text style={styles.infoText}>
                • High priority messages appear as urgent notifications
              </Text>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={handleCancel}
              disabled={isLoading}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.sendButton,
                (!message.trim() || isLoading) && styles.sendButtonDisabled,
              ]}
              onPress={handleSend}
              disabled={!message.trim() || isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <>
                  <FontAwesome5 name="paper-plane" size={16} color="#ffffff" />
                  <Text style={styles.sendButtonText}>Send</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#27272a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 20,
    flexShrink: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#3f3f46',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#ffffff',
  },
  closeButton: {
    padding: 8,
  },
  eventInfo: {
    padding: 20,
    backgroundColor: '#1f1f23',
    borderBottomWidth: 1,
    borderBottomColor: '#3f3f46',
  },
  eventLabel: {
    fontSize: 12,
    color: '#71717a',
    marginBottom: 4,
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  eventTitle: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '500',
  },
  content: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#1f1f23',
    borderWidth: 1,
    borderColor: '#3f3f46',
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: '#ffffff',
  },
  messageInput: {
    height: 140,
    textAlignVertical: 'top',
  },
  characterCount: {
    fontSize: 12,
    color: '#71717a',
    textAlign: 'right',
    marginTop: 4,
  },
  priorityContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 12,
    borderRadius: 12,
    backgroundColor: '#1f1f23',
    borderWidth: 1,
    borderColor: '#3f3f46',
  },
  priorityButtonSelected: {
    backgroundColor: '#8b5cf6',
    borderColor: '#8b5cf6',
  },
  priorityButtonLow: {
    // Low priority styling
  },
  priorityButtonHigh: {
    // High priority styling
  },
  priorityText: {
    fontSize: 14,
    color: '#71717a',
    fontWeight: '500',
  },
  priorityTextSelected: {
    color: '#ffffff',
  },
  infoBox: {
    backgroundColor: '#1e3a8a',
    padding: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  infoText: {
    fontSize: 13,
    color: '#93c5fd',
    marginBottom: 4,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    paddingTop: 0,
  },
  cancelButton: {
    flex: 1,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#1f1f23',
    borderWidth: 1,
    borderColor: '#3f3f46',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  sendButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#8b5cf6',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  sendButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
});
