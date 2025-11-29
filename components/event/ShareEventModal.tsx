import React, { useCallback, useMemo, useState, useRef } from 'react';
import { Modal, View, Text, Pressable, StyleSheet, Share, Linking, Platform, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import QRCode from 'react-native-qrcode-svg';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system';
import type { Event } from '../../types/event';

export interface ShareEventModalProps {
  visible: boolean;
  event: Event;
  onClose: () => void;
}

function getShareLink(event: Event): string {
  if (event.inviteLink && typeof event.inviteLink === 'string' && event.inviteLink.length > 0) return event.inviteLink;
  // Fallback to a generic public URL shape if inviteLink is missing
  return `https://planzaa.app/events/${event.id}`;
}

export function ShareEventModal({ visible, event, onClose }: ShareEventModalProps) {
  const [isCopying, setIsCopying] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const shareUrl = useMemo(() => getShareLink(event), [event]);
  const qrCodeRef = useRef<any>(null);

  const handleNativeShare = useCallback(async () => {
    try {
      await Share.share({
        title: event.title,
        message: `${event.title} — ${shareUrl}`,
        url: shareUrl,
      });
    } catch {}
  }, [event.title, shareUrl]);

  const handleOpenLink = useCallback(async () => {
    try {
      const supported = await Linking.canOpenURL(shareUrl);
      if (supported) await Linking.openURL(shareUrl);
    } catch {}
  }, [shareUrl]);

  const handleCopy = useCallback(async () => {
    try {
      setIsCopying(true);
      const navObj: any = typeof globalThis !== 'undefined' ? (globalThis as any).navigator : undefined;
      if (Platform.OS === 'web' && navObj?.clipboard?.writeText) {
        await navObj.clipboard.writeText(shareUrl);
      } else {
        // Fallback on native to open the share sheet, which typically includes copy action
        await Share.share({ message: shareUrl, url: shareUrl });
      }
    } finally {
      setIsCopying(false);
    }
  }, [shareUrl]);

  const handleSaveQRCode = useCallback(async () => {
    try {
      setIsSaving(true);

      // Request media library permissions
      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant permission to save images to your photo library.');
        return;
      }

      // Get QR code as base64
      qrCodeRef.current?.toDataURL(async (dataURL: string) => {
        try {
          const filename = `planzaa-${event.id}-qr.png`;
          const fileUri = FileSystem.cacheDirectory + filename;

          // Write base64 data to file
          await FileSystem.writeAsStringAsync(fileUri, dataURL, {
            encoding: FileSystem.EncodingType.Base64,
          });

          // Save to media library
          const asset = await MediaLibrary.createAssetAsync(fileUri);
          await MediaLibrary.createAlbumAsync('Planzaa', asset, false);

          Alert.alert('Success', 'QR code saved to your photo library!');
        } catch (error) {
          console.error('Error saving QR code:', error);
          Alert.alert('Error', 'Failed to save QR code. Please try again.');
        } finally {
          setIsSaving(false);
        }
      });
    } catch (error) {
      console.error('Error requesting permissions:', error);
      Alert.alert('Error', 'Failed to save QR code. Please try again.');
      setIsSaving(false);
    }
  }, [event.id]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <SafeAreaView style={styles.sheet} edges={['bottom']}>
          <View style={styles.headerRow}>
            <Text style={styles.title}>Share Event</Text>
            <Pressable accessibilityRole="button" onPress={onClose} style={styles.iconButton} accessibilityLabel="Close share modal">
              <FontAwesome5 name="times" size={18} color="#ffffff" />
            </Pressable>
          </View>

          <View style={styles.content}>
            <Text style={styles.eventTitle}>{event.title}</Text>
            <Text style={styles.linkText} numberOfLines={2}>{shareUrl}</Text>

            {/* QR Code Display */}
            <View style={styles.qrCodeContainer}>
              <QRCode
                value={shareUrl}
                size={200}
                color="#18181b"
                backgroundColor="#ffffff"
                getRef={(ref) => (qrCodeRef.current = ref)}
              />
            </View>
            <Text style={styles.qrCodeHint}>Scan this QR code to join the event</Text>
          </View>

          <View style={styles.actions}>
            <Pressable
              style={[styles.primaryButton, isSaving && styles.buttonDisabled]}
              onPress={handleSaveQRCode}
              accessibilityRole="button"
              disabled={isSaving}
            >
              {isSaving ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <FontAwesome5 name="download" size={16} color="#ffffff" />
              )}
              <Text style={styles.primaryButtonText}>Save QR Code</Text>
            </Pressable>

            <Pressable style={[styles.secondaryButton]} onPress={handleNativeShare} accessibilityRole="button">
              <FontAwesome5 name="share" size={16} color="#3b82f6" />
              <Text style={styles.secondaryButtonText}>Share Link</Text>
            </Pressable>

            <Pressable style={styles.secondaryButton} onPress={handleCopy} accessibilityRole="button">
              {isCopying ? (
                <ActivityIndicator color="#3b82f6" />
              ) : (
                <FontAwesome5 name="copy" size={16} color="#3b82f6" />
              )}
              <Text style={styles.secondaryButtonText}>Copy Link</Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#18181b',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  title: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  iconButton: {
    padding: 8,
  },
  content: {
    gap: 6,
    marginTop: 8,
    marginBottom: 16,
  },
  eventTitle: {
    color: '#e4e4e7',
    fontSize: 16,
    fontWeight: '500',
  },
  linkText: {
    color: '#60a5fa',
    fontSize: 14,
  },
  qrCodeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ffffff',
    padding: 20,
    borderRadius: 16,
    marginTop: 20,
    marginBottom: 12,
  },
  qrCodeHint: {
    color: '#a1a1aa',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 8,
  },
  actions: {
    gap: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButton: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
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
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
  },
  secondaryButtonText: {
    color: '#3b82f6',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default ShareEventModal;


