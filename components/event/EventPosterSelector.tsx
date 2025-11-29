import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { pickImage as pickFromLibrary, takePhoto as takePhotoFromCamera } from '../../utils/imagePicker';
import { openAppSettings } from '../../utils/permissions';

interface PosterSelection {
  uri: string;
  fileName?: string;
  mimeType?: string;
}

interface EventPosterSelectorProps {
  selectedImage: string | null;
  onImageSelect: (asset: PosterSelection | null) => void;
}

export const EventPosterSelector: React.FC<EventPosterSelectorProps> = ({
  selectedImage,
  onImageSelect,
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const pickImage = async () => {
    setIsLoading(true);
    try {
      const asset = await pickFromLibrary();
      if (asset && asset.uri) {
        onImageSelect({ uri: asset.uri, fileName: asset.fileName, mimeType: asset.type as any });
      }
    } catch (error) {
      console.error('pickImage error', error);
      const message = (error as any)?.message || 'Failed to pick image. Please try again.';

      // If permission is denied, show helpful message
      if (message.toLowerCase().includes('permission')) {
        Alert.alert(
          'Permission Required',
          'This app needs access to your photos to select an event poster. Please grant permission when prompted.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: openAppSettings }
          ]
        );
      } else {
        Alert.alert('Error', message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const takePhoto = async () => {
    setIsLoading(true);
    try {
      const asset = await takePhotoFromCamera();
      if (asset && asset.uri) {
        onImageSelect({ uri: asset.uri, fileName: asset.fileName, mimeType: asset.type as any });
      }
    } catch (error) {
      console.error('takePhoto error', error);
      const message = (error as any)?.message || 'Failed to take photo. Please try again.';

      // If permission is denied, show helpful message
      if (message.toLowerCase().includes('permission')) {
        Alert.alert(
          'Permission Required',
          'This app needs access to your camera to take photos. Please grant permission when prompted.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Open Settings', onPress: openAppSettings }
          ]
        );
      } else {
        Alert.alert('Error', message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const removeImage = () => {
    Alert.alert(
      'Remove Poster',
      'Are you sure you want to remove the event poster?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Remove', style: 'destructive', onPress: () => onImageSelect(null) },
      ]
    );
  };

  const showImageOptions = () => {
    Alert.alert(
      'Select Event Poster',
      'Choose how you want to add an image for your event poster',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Library', onPress: pickImage },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Event Poster</Text>
      
      {selectedImage ? (
        <View style={styles.imageContainer}>
          <Image source={{ uri: selectedImage }} style={styles.selectedImage} />
          <View style={styles.imageOverlay}>
            <TouchableOpacity
              style={styles.changeButton}
              onPress={showImageOptions}
              disabled={isLoading}
            >
              <FontAwesome5 name="edit" size={16} color="#ffffff" />
              <Text style={styles.changeButtonText}>Change</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.removeButton}
              onPress={removeImage}
              disabled={isLoading}
            >
              <FontAwesome5 name="trash" size={16} color="#ef4444" />
              <Text style={styles.removeButtonText}>Remove</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.uploadButton}
          onPress={showImageOptions}
          disabled={isLoading}
        >
          <View style={styles.uploadContent}>
            <View style={styles.iconContainer}>
              <FontAwesome5 name="image" size={24} color="#3b82f6" />
            </View>
            <View style={styles.textContainer}>
              <Text style={styles.uploadTitle}>Add Event Poster</Text>
              <Text style={styles.uploadSubtitle}>
                Choose a photo or take a new one
              </Text>
            </View>
          </View>
          <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
        </TouchableOpacity>
      )}

      {selectedImage && (
        <Text style={styles.helpText}>
          Tap the image to change or remove the poster
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  uploadButton: {
    backgroundColor: '#27272a',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#3f3f46',
    borderStyle: 'dashed',
  },
  uploadContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#1f2937',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  uploadTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  uploadSubtitle: {
    fontSize: 14,
    color: '#71717a',
  },
  imageContainer: {
    position: 'relative',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#27272a',
  },
  selectedImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    flexDirection: 'row',
    padding: 12,
    gap: 8,
  },
  changeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3b82f6',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  changeButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  removeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 6,
  },
  removeButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '600',
  },
  helpText: {
    fontSize: 12,
    color: '#71717a',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
