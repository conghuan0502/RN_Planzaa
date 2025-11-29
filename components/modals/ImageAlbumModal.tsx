import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  Dimensions,
  TextInput,
  Platform,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import eventService from '../../services/eventService';
import { pickImage, pickMultipleImages, takePhoto } from '../../utils/imagePicker';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const IMAGE_SIZE = (SCREEN_WIDTH - 60) / 3; // 3 columns with padding

interface AlbumImage {
  imageId: string;
  originalName: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  cloudinaryId: string;
  url: string;
  uploadedBy: {
    _id: string;
    name: string;
    email?: string;
  };
  uploadedAt: string;
  description?: string | null;
}

interface ImageAlbumModalProps {
  visible: boolean;
  onClose: () => void;
  eventId: string;
  currentUserId: string;
  isCreator: boolean;
}

export default function ImageAlbumModal({
  visible,
  onClose,
  eventId,
  currentUserId,
  isCreator,
}: ImageAlbumModalProps) {
  const [images, setImages] = useState<AlbumImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<AlbumImage | null>(null);
  const [editingDescription, setEditingDescription] = useState(false);
  const [descriptionText, setDescriptionText] = useState('');

  useEffect(() => {
    console.log('📸 ImageAlbumModal useEffect triggered - visible:', visible, 'eventId:', eventId);
    if (visible) {
      console.log('📸 Modal is visible, loading images...');
      loadAlbumImages();
    }
  }, [visible, eventId]);

  const loadAlbumImages = async () => {
    try {
      setIsLoading(true);
      console.log('📸 Loading album images for event:', eventId);
      const response = await eventService.getAlbumImages(eventId);
      console.log('📸 Album images loaded - Response:', JSON.stringify(response, null, 2));
      console.log('📸 Images count:', response.images?.length || 0);
      setImages(response.images || []);
      console.log('📸 Images state updated with', response.images?.length || 0, 'images');
    } catch (error: any) {
      console.error('❌ Error loading album images:', error);
      console.error('❌ Error details:', JSON.stringify(error, null, 2));
      Alert.alert('Error', error.message || 'Failed to load album images');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePickImage = async () => {
    try {
      const images = await pickMultipleImages({ selectionLimit: 10 });
      if (images && images.length > 0) {
        if (images.length === 1) {
          // Upload single image
          await uploadImage(images[0]);
        } else {
          // Upload multiple images
          await uploadMultipleImages(images);
        }
      }
    } catch (error: any) {
      console.error('Error picking image:', error);
      Alert.alert('Error', error.message || 'Failed to pick image');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const photo = await takePhoto();
      if (photo && photo.uri) {
        await uploadImage(photo);
      }
    } catch (error: any) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', error.message || 'Failed to take photo');
    }
  };

  const uploadImage = async (image: { uri: string; fileName?: string; type?: string }) => {
    try {
      setIsUploading(true);
      console.log('📸 Uploading image to album:', image);

      const imageData = {
        uri: image.uri,
        name: image.fileName || 'photo.jpg',
        type: image.type || 'image/jpeg',
      };

      const response = await eventService.uploadAlbumImage(eventId, imageData);
      console.log('📸 Image uploaded successfully:', response);

      // Refresh the entire album to get the latest images
      await loadAlbumImages();

      Alert.alert('Success', 'Image uploaded successfully!');
    } catch (error: any) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', error.message || 'Failed to upload image');
    } finally {
      setIsUploading(false);
    }
  };

  const uploadMultipleImages = async (images: Array<{ uri: string; fileName?: string; type?: string }>) => {
    try {
      setIsUploading(true);
      console.log('📸 Uploading multiple images to album:', images.length);

      const imageDataArray = images.map((image) => ({
        uri: image.uri,
        name: image.fileName || 'photo.jpg',
        type: image.type || 'image/jpeg',
      }));

      const response = await eventService.uploadAlbumImagesMultiple(eventId, imageDataArray);
      console.log('📸 Multiple images uploaded successfully:', response);

      // Refresh the entire album to get the latest images
      await loadAlbumImages();

      Alert.alert('Success', `${response.count || images.length} images uploaded successfully!`);
    } catch (error: any) {
      console.error('Error uploading multiple images:', error);
      Alert.alert('Error', error.message || 'Failed to upload images');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteImage = async (imageId: string) => {
    Alert.alert('Delete Image', 'Are you sure you want to delete this image?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await eventService.deleteAlbumImage(eventId, imageId);
            setSelectedImage(null);

            // Refresh the album to get updated list
            await loadAlbumImages();

            Alert.alert('Success', 'Image deleted successfully');
          } catch (error: any) {
            console.error('Error deleting image:', error);
            Alert.alert('Error', error.message || 'Failed to delete image');
          }
        },
      },
    ]);
  };

  const handleUpdateDescription = async () => {
    if (!selectedImage) return;

    try {
      const response = await eventService.updateAlbumImageDescription(
        eventId,
        selectedImage.imageId,
        descriptionText
      );

      // Refresh the album to get updated data
      await loadAlbumImages();

      // Update the selected image with new description
      setSelectedImage({ ...selectedImage, description: descriptionText });
      setEditingDescription(false);
      Alert.alert('Success', 'Description updated successfully');
    } catch (error: any) {
      console.error('Error updating description:', error);
      Alert.alert('Error', error.message || 'Failed to update description');
    }
  };

  const canModifyImage = (image: AlbumImage) => {
    return isCreator || image.uploadedBy._id === currentUserId;
  };

  const openImageView = (image: AlbumImage) => {
    setSelectedImage(image);
    setDescriptionText(image.description || '');
    setEditingDescription(false);
  };

  const closeImageView = () => {
    setSelectedImage(null);
    setEditingDescription(false);
    setDescriptionText('');
  };

  const renderImageGrid = () => {
    if (isLoading) {
      return (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#38bdf8" />
          <Text style={styles.loadingText}>Loading images...</Text>
        </View>
      );
    }

    if (images.length === 0) {
      return (
        <View style={styles.centerContainer}>
          <FontAwesome5 name="images" size={64} color="#3f3f46" />
          <Text style={styles.emptyText}>No images yet</Text>
          <Text style={styles.emptySubtext}>Upload your first photo to get started</Text>
        </View>
      );
    }

    return (
      <View style={styles.imageGrid}>
        {images.map((image) => (
          <TouchableOpacity
            key={image.imageId}
            style={styles.imageCard}
            onPress={() => openImageView(image)}
          >
            <Image source={{ uri: image.url }} style={styles.gridImage} />
            {image.description && (
              <View style={styles.imageDescriptionBadge}>
                <FontAwesome5 name="file-alt" size={10} color="#38bdf8" />
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderImageViewer = () => {
    if (!selectedImage) return null;

    return (
      <Modal visible={true} transparent animationType="fade" onRequestClose={closeImageView}>
        <View style={styles.imageViewerContainer}>
          <View style={styles.imageViewerContent}>
            {/* Header */}
            <View style={styles.imageViewerHeader}>
              <Text style={styles.imageViewerTitle}>{selectedImage.originalName}</Text>
              <TouchableOpacity onPress={closeImageView} style={styles.closeButton}>
                <FontAwesome5 name="times" size={20} color="#a1a1aa" />
              </TouchableOpacity>
            </View>

            {/* Image */}
            <ScrollView style={styles.imageViewerScroll} contentContainerStyle={styles.imageViewerScrollContent}>
              <Image
                source={{ uri: selectedImage.url }}
                style={styles.fullImage}
                resizeMode="contain"
              />

              {/* Image Info */}
              <View style={styles.imageInfo}>
                <View style={styles.infoRow}>
                  <FontAwesome5 name="user" size={14} color="#a1a1aa" />
                  <Text style={styles.infoText}>{selectedImage.uploadedBy.name}</Text>
                </View>
                <View style={styles.infoRow}>
                  <FontAwesome5 name="clock" size={14} color="#a1a1aa" />
                  <Text style={styles.infoText}>
                    {new Date(selectedImage.uploadedAt).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.infoRow}>
                  <FontAwesome5 name="file" size={14} color="#a1a1aa" />
                  <Text style={styles.infoText}>
                    {(selectedImage.fileSize / 1024 / 1024).toFixed(2)} MB
                  </Text>
                </View>
              </View>

              {/* Description */}
              <View style={styles.descriptionSection}>
                <View style={styles.descriptionHeader}>
                  <Text style={styles.sectionTitle}>Description</Text>
                  {canModifyImage(selectedImage) && !editingDescription && (
                    <TouchableOpacity onPress={() => setEditingDescription(true)}>
                      <FontAwesome5 name="edit" size={16} color="#38bdf8" />
                    </TouchableOpacity>
                  )}
                </View>

                {editingDescription ? (
                  <View style={styles.editDescriptionContainer}>
                    <TextInput
                      style={styles.descriptionInput}
                      value={descriptionText}
                      onChangeText={setDescriptionText}
                      placeholder="Add a description..."
                      placeholderTextColor="#71717a"
                      multiline
                      autoFocus
                    />
                    <View style={styles.editDescriptionActions}>
                      <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={() => {
                          setEditingDescription(false);
                          setDescriptionText(selectedImage.description || '');
                        }}
                      >
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.saveButton}
                        onPress={handleUpdateDescription}
                      >
                        <Text style={styles.saveButtonText}>Save</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.descriptionText}>
                    {selectedImage.description || 'No description'}
                  </Text>
                )}
              </View>

              {/* Actions */}
              {canModifyImage(selectedImage) && (
                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDeleteImage(selectedImage.imageId)}
                >
                  <FontAwesome5 name="trash" size={16} color="#ef4444" />
                  <Text style={styles.deleteButtonText}>Delete Image</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    );
  };

  return (
    <>
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <FontAwesome5 name="images" size={24} color="#38bdf8" />
              <Text style={styles.headerTitle}>Event Album</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.headerCloseButton}>
              <FontAwesome5 name="times" size={24} color="#a1a1aa" />
            </TouchableOpacity>
          </View>

          {/* Upload Actions */}
          <View style={styles.uploadSection}>
            <TouchableOpacity
              style={[styles.uploadButton, isUploading && styles.uploadButtonDisabled]}
              onPress={handlePickImage}
              disabled={isUploading}
            >
              <FontAwesome5 name="images" size={18} color="#ffffff" />
              <Text style={styles.uploadButtonText}>Pick Images (Max 10)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.uploadButton, isUploading && styles.uploadButtonDisabled]}
              onPress={handleTakePhoto}
              disabled={isUploading}
            >
              <FontAwesome5 name="camera" size={18} color="#ffffff" />
              <Text style={styles.uploadButtonText}>Take Photo</Text>
            </TouchableOpacity>
          </View>

          {isUploading && (
            <View style={styles.uploadingBanner}>
              <ActivityIndicator size="small" color="#38bdf8" />
              <Text style={styles.uploadingText}>Uploading...</Text>
            </View>
          )}

          {/* Image Grid */}
          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
            {renderImageGrid()}
          </ScrollView>
        </View>
      </Modal>

      {/* Image Viewer Modal */}
      {renderImageViewer()}
    </>
  );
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
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingBottom: 20,
    backgroundColor: '#18181b',
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  headerCloseButton: {
    padding: 8,
  },
  uploadSection: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#18181b',
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  uploadButton: {
    flex: 1,
    backgroundColor: '#38bdf8',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  uploadButtonDisabled: {
    opacity: 0.5,
  },
  uploadButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  uploadingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: '#18181b',
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  uploadingText: {
    color: '#38bdf8',
    fontSize: 14,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    color: '#a1a1aa',
    fontSize: 16,
    marginTop: 16,
  },
  emptyText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#71717a',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  imageCard: {
    width: IMAGE_SIZE,
    height: IMAGE_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#18181b',
    position: 'relative',
  },
  gridImage: {
    width: '100%',
    height: '100%',
  },
  imageDescriptionBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    borderRadius: 12,
    padding: 6,
  },

  // Image Viewer Styles
  imageViewerContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageViewerContent: {
    flex: 1,
    width: '100%',
    backgroundColor: '#0f0f0f',
  },
  imageViewerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 60 : 20,
    paddingBottom: 16,
    backgroundColor: '#18181b',
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  imageViewerTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  closeButton: {
    padding: 8,
  },
  imageViewerScroll: {
    flex: 1,
  },
  imageViewerScrollContent: {
    padding: 20,
  },
  fullImage: {
    width: SCREEN_WIDTH - 40,
    height: SCREEN_WIDTH - 40,
    borderRadius: 12,
    backgroundColor: '#18181b',
  },
  imageInfo: {
    marginTop: 20,
    backgroundColor: '#18181b',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoText: {
    color: '#a1a1aa',
    fontSize: 14,
  },
  descriptionSection: {
    marginTop: 20,
    backgroundColor: '#18181b',
    borderRadius: 12,
    padding: 16,
  },
  descriptionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  descriptionText: {
    color: '#a1a1aa',
    fontSize: 14,
    lineHeight: 20,
  },
  editDescriptionContainer: {
    gap: 12,
  },
  descriptionInput: {
    backgroundColor: '#27272a',
    borderRadius: 8,
    padding: 12,
    color: '#ffffff',
    fontSize: 14,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  editDescriptionActions: {
    flexDirection: 'row',
    gap: 12,
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#27272a',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#a1a1aa',
    fontSize: 14,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#38bdf8',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    backgroundColor: '#27272a',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 10,
    paddingVertical: 12,
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '600',
  },
});
