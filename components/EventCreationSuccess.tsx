import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Share, Platform, Modal } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Event } from '../types/event';

interface EventCreationSuccessProps {
  event: Event;
  visible: boolean;
  onClose?: () => void;
}

export function EventCreationSuccess({ event, visible, onClose }: EventCreationSuccessProps) {
  // Log the event object received by the success component
  console.log('🎉 EventCreationSuccess - Event received:', event);
  console.log('🎉 EventCreationSuccess - Event type:', typeof event);
  console.log('🎉 EventCreationSuccess - Event keys:', event ? Object.keys(event) : 'No event');
  console.log('🎉 EventCreationSuccess - Event location:', event?.location);
  
  const handleShareInvite = async () => {
    if (!safeEvent.inviteLink) return;

    const shareMessage = `Join me at ${safeString(safeEvent.title)}!\n\n${safeString(safeEvent.inviteLink)}`;
    
    try {
      await Share.share({
        message: shareMessage,
        title: `Invite to ${safeString(safeEvent.title)}`,
      });
    } catch (error) {
      console.error('Failed to share:', error);
    }
  };

  const handleCopyInviteLink = async () => {
    if (!safeEvent.inviteLink) return;
    
    // For now, just share the invite since clipboard API has platform issues
    handleShareInvite();
  };

  const handleViewEvent = () => {
    if (onClose) {
      onClose();
    } else {
      router.replace(`/event/${safeEvent.id}` as any);
    }
  };

  const handleCreateAnother = () => {
    if (onClose) {
      onClose();
    } else {
      router.replace('/create' as any);
    }
  };

  const handleClose = () => {
    if (onClose) {
      onClose();
    }
    // Navigate to homescreen
    router.replace('/(tabs)/' as any);
  };

  // Safety check to ensure event object is valid
  if (!event || typeof event !== 'object') {
    console.error('EventCreationSuccess - Invalid event object:', event);
    return null;
  }

  // Additional safety check for nested objects
  const safeString = (value: any): string => {
    if (typeof value === 'string') return value;
    if (typeof value === 'number') return String(value);
    if (typeof value === 'boolean') return String(value);
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
      console.warn('EventCreationSuccess - Attempting to render object as string:', value);
      try {
        return JSON.stringify(value);
      } catch (error) {
        console.error('EventCreationSuccess - Failed to stringify object:', error);
        return '[Complex Object]';
      }
    }
    return String(value);
  };

  // Clean the event object to ensure it's safe to render
  const cleanEvent = (eventObj: any): any => {
    if (!eventObj || typeof eventObj !== 'object') return eventObj;
    
    const cleaned: any = {};
    for (const [key, value] of Object.entries(eventObj)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || value === null || value === undefined) {
        cleaned[key] = value;
      } else if (typeof value === 'object' && value !== null) {
        // For nested objects like location, only keep primitive values
        if (key === 'location' && typeof value === 'object' && value !== null && 'name' in value) {
          cleaned[key] = {
            name: safeString((value as any).name),
            address: safeString((value as any).address),
            coordinates: (value as any).coordinates
          };
        } else {
          cleaned[key] = safeString(value);
        }
      }
    }
    return cleaned;
  };

  const safeEvent = cleanEvent(event);
  
  // Log the cleaned event object
  console.log('🧹 EventCreationSuccess - Cleaned event:', safeEvent);
  console.log('🧹 EventCreationSuccess - Cleaned event type:', typeof safeEvent);
  
  try {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
      >
        <SafeAreaView style={styles.container} edges={['top']}>
          <View style={styles.content}>
            {/* Header with close button */}
            <View style={styles.header}>
              <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
                <FontAwesome5 name="times" size={20} color="#71717a" />
              </TouchableOpacity>
            </View>

            {/* Success Icon */}
            <View style={styles.iconContainer}>
              <FontAwesome5 name="check-circle" size={80} color="#22c55e" />
            </View>

            {/* Success Message */}
            <Text style={styles.title}>Event Created Successfully!</Text>
            <Text style={styles.subtitle}>
              Your event "{safeString(safeEvent.title)}" has been created and is ready to share.
            </Text>

            {/* Invite Link Section */}
            <View style={styles.inviteSection}>
              <Text style={styles.sectionTitle}>Invite Link</Text>
              <View style={styles.inviteLinkContainer}>
                <Text style={styles.inviteLink} numberOfLines={2}>
                  {safeString(safeEvent.inviteLink || 'Generating invite link...')}
                </Text>
                <TouchableOpacity
                  style={styles.copyButton}
                  onPress={handleCopyInviteLink}
                  disabled={!safeEvent.inviteLink}
                >
                  <FontAwesome5 name="copy" size={16} color="#ffffff" />
                </TouchableOpacity>
              </View>
              
              {safeEvent.inviteLink ? (
                <TouchableOpacity
                  style={styles.shareButton}
                  onPress={handleShareInvite}
                >
                  <FontAwesome5 name="share-alt" size={16} color="#ffffff" />
                  <Text style={styles.shareButtonText}>Share Invite</Text>
                </TouchableOpacity>
              ) : (
                <View style={[styles.shareButton, { backgroundColor: '#6b7280', opacity: 0.6 }]}>
                  <FontAwesome5 name="clock" size={16} color="#ffffff" />
                  <Text style={styles.shareButtonText}>Link Generating...</Text>
                </View>
              )}
            </View>

            {/* Event Details Preview */}
            <View style={styles.eventPreview}>
              <Text style={styles.previewTitle}>Event Details</Text>
              <View style={styles.previewRow}>
                <FontAwesome5 name="calendar" size={16} color="#9ca3af" />
                <Text style={styles.previewText}>
                  {safeEvent.startDate ? new Date(safeEvent.startDate).toLocaleDateString() : 'Date not set'} at {safeString(safeEvent.startTime)}
                </Text>
              </View>
              <View style={styles.previewRow}>
                <FontAwesome5 name="map-marker-alt" size={16} color="#9ca3af" />
                <Text style={styles.previewText} numberOfLines={1}>
                  {safeString(safeEvent.location?.name || safeEvent.location?.address || 'Location not specified')}
                </Text>
              </View>
            </View>

            {/* Action Buttons */}
            <View style={styles.actionButtons}>
              <TouchableOpacity style={styles.primaryButton} onPress={handleViewEvent}>
                <FontAwesome5 name="eye" size={16} color="#ffffff" />
                <Text style={styles.primaryButtonText}>View Event</Text>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.secondaryButton} onPress={handleCreateAnother}>
                <FontAwesome5 name="plus" size={16} color="#3b82f6" />
                <Text style={styles.secondaryButtonText}>Create Another</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
    );
  } catch (error) {
    console.error('EventCreationSuccess - Render error:', error);
    return null;
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  closeButton: {
    padding: 8,
  },
  content: {
    flex: 1,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconContainer: {
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  inviteSection: {
    width: '100%',
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
    textAlign: 'center',
  },
  inviteLinkContainer: {
    flexDirection: 'row',
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    alignItems: 'center',
  },
  inviteLink: {
    flex: 1,
    color: '#3b82f6',
    fontSize: 14,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    marginRight: 12,
  },
  copyButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButton: {
    backgroundColor: '#22c55e',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  eventPreview: {
    width: '100%',
    backgroundColor: '#27272a',
    borderRadius: 16,
    padding: 20,
    marginBottom: 32,
  },
  previewTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
    textAlign: 'center',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  previewText: {
    flex: 1,
    color: '#d1d5db',
    fontSize: 14,
  },
  actionButtons: {
    width: '100%',
    gap: 16,
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#3b82f6',
  },
  secondaryButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: '600',
  },
});
