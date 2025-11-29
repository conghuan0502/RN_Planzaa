import React, { useEffect, useRef } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, Share, Platform, Modal, Animated, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Event } from '../../types/event';
import QRCode from 'react-native-qrcode-svg';

interface EventCreationSuccessProps {
  event: Event;
  visible: boolean;
  onClose?: () => void;
}

export function EventCreationSuccess({ event, visible, onClose }: EventCreationSuccessProps) {
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const qrScaleAnim = useRef(new Animated.Value(0)).current;
  const successIconScale = useRef(new Animated.Value(0)).current;

  // Trigger animations when modal becomes visible
  useEffect(() => {
    if (visible) {
      // Reset animations
      fadeAnim.setValue(0);
      slideAnim.setValue(50);
      scaleAnim.setValue(0.8);
      qrScaleAnim.setValue(0);
      successIconScale.setValue(0);

      // Sequence animations
      Animated.sequence([
        // First: Fade in and slide up content
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.spring(slideAnim, {
            toValue: 0,
            tension: 50,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.spring(scaleAnim, {
            toValue: 1,
            tension: 50,
            friction: 7,
            useNativeDriver: true,
          }),
        ]),
        // Then: Pop in success icon
        Animated.spring(successIconScale, {
          toValue: 1,
          tension: 100,
          friction: 5,
          useNativeDriver: true,
        }),
        // Finally: Scale in QR code
        Animated.spring(qrScaleAnim, {
          toValue: 1,
          tension: 80,
          friction: 6,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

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
        animationType="fade"
        presentationStyle="pageSheet"
        onRequestClose={handleClose}
        transparent={false}
      >
        <SafeAreaView style={styles.container} edges={['top']}>
          {/* Header with close button */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Event Created</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeButton}>
              <FontAwesome5 name="times" size={22} color="#ffffff" />
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              style={[
                styles.content,
                {
                  opacity: fadeAnim,
                  transform: [
                    { translateY: slideAnim },
                    { scale: scaleAnim }
                  ],
                },
              ]}
            >
              {/* Success Icon */}
              <Animated.View
                style={[
                  styles.successIconContainer,
                  {
                    transform: [{ scale: successIconScale }],
                  },
                ]}
              >
                <View style={styles.successIconBg}>
                  <FontAwesome5 name="check" size={48} color="#ffffff" />
                </View>
              </Animated.View>

              {/* Success Message */}
              <Text style={styles.title}>Success!</Text>
              <Text style={styles.subtitle}>
                Your event <Text style={styles.eventName}>"{safeString(safeEvent.title)}"</Text> is ready to share
              </Text>

              {/* QR Code Section */}
              {safeEvent.inviteLink && (
                <Animated.View
                  style={[
                    styles.qrSection,
                    {
                      transform: [{ scale: qrScaleAnim }],
                    },
                  ]}
                >
                  <View style={styles.qrContainer}>
                    <QRCode
                      value={safeString(safeEvent.inviteLink)}
                      size={200}
                      backgroundColor="#ffffff"
                      color="#18181b"
                    />
                  </View>
                  <Text style={styles.qrLabel}>Scan to join event</Text>
                </Animated.View>
              )}

              {/* Quick Info Cards */}
              <View style={styles.infoCards}>
                <View style={styles.infoCard}>
                  <View style={[styles.infoIconCircle, { backgroundColor: '#3b82f620' }]}>
                    <FontAwesome5 name="calendar" size={18} color="#3b82f6" />
                  </View>
                  <Text style={styles.infoLabel}>Date</Text>
                  <Text style={styles.infoValue}>
                    {safeEvent.startDate ? new Date(safeEvent.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'TBD'}
                  </Text>
                </View>

                <View style={styles.infoCard}>
                  <View style={[styles.infoIconCircle, { backgroundColor: '#22c55e20' }]}>
                    <FontAwesome5 name="clock" size={18} color="#22c55e" />
                  </View>
                  <Text style={styles.infoLabel}>Time</Text>
                  <Text style={styles.infoValue}>{safeString(safeEvent.startTime)}</Text>
                </View>
              </View>

              {/* Location Card */}
              <View style={styles.locationCard}>
                <View style={styles.locationHeader}>
                  <FontAwesome5 name="map-marker-alt" size={16} color="#ef4444" />
                  <Text style={styles.locationLabel}>Location</Text>
                </View>
                <Text style={styles.locationText} numberOfLines={2}>
                  {safeString(safeEvent.location?.address || 'Location not specified')}
                </Text>
              </View>

              {/* Invite Link Section */}
              <View style={styles.inviteSection}>
                <Text style={styles.sectionTitle}>
                  <FontAwesome5 name="link" size={14} color="#8b5cf6" /> Invite Link
                </Text>
                <View style={styles.inviteLinkContainer}>
                  <Text style={styles.inviteLink} numberOfLines={1}>
                    {safeString(safeEvent.inviteLink || 'Generating...')}
                  </Text>
                  <TouchableOpacity
                    style={styles.copyButton}
                    onPress={handleCopyInviteLink}
                    disabled={!safeEvent.inviteLink}
                  >
                    <FontAwesome5 name="share-alt" size={14} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionButtons}>
                <TouchableOpacity style={styles.primaryButton} onPress={handleViewEvent}>
                  <FontAwesome5 name="eye" size={16} color="#ffffff" />
                  <Text style={styles.primaryButtonText}>View Event</Text>
                </TouchableOpacity>

                <View style={styles.secondaryActions}>
                  {safeEvent.inviteLink && (
                    <TouchableOpacity style={styles.iconButton} onPress={handleShareInvite}>
                      <FontAwesome5 name="share-nodes" size={18} color="#3b82f6" />
                      <Text style={styles.iconButtonText}>Share</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity style={styles.iconButton} onPress={handleCreateAnother}>
                    <FontAwesome5 name="plus-circle" size={18} color="#22c55e" />
                    <Text style={styles.iconButtonText}>New Event</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </Animated.View>
          </ScrollView>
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
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  closeButton: {
    padding: 8,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 40,
  },
  content: {
    alignItems: 'center',
    gap: 24,
  },
  successIconContainer: {
    marginBottom: 8,
  },
  successIconBg: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#22c55e',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#22c55e',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 8,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  eventName: {
    color: '#3b82f6',
    fontWeight: '700',
  },
  qrSection: {
    alignItems: 'center',
    marginVertical: 8,
  },
  qrContainer: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  qrLabel: {
    marginTop: 12,
    fontSize: 14,
    color: '#71717a',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  infoCards: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  infoCard: {
    flex: 1,
    backgroundColor: '#18181b',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  infoIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: '#71717a',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  infoValue: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '700',
  },
  locationCard: {
    width: '100%',
    backgroundColor: '#18181b',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  locationLabel: {
    fontSize: 12,
    color: '#71717a',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  locationText: {
    fontSize: 15,
    color: '#e4e4e7',
    lineHeight: 22,
  },
  inviteSection: {
    width: '100%',
    gap: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#8b5cf6',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  inviteLinkContainer: {
    flexDirection: 'row',
    backgroundColor: '#18181b',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  inviteLink: {
    flex: 1,
    color: '#3b82f6',
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  copyButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 8,
    padding: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtons: {
    width: '100%',
    gap: 12,
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#3b82f6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  secondaryActions: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    flex: 1,
    backgroundColor: '#18181b',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  iconButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#ffffff',
  },
});
