import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  Pressable,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useAuth } from '../../contexts/AuthContext';
import { apiService } from '../../services/api';

interface ProfileUpdateData {
  name: string;
  email: string;
  currentPassword?: string;
  password?: string;
  confirmPassword?: string;
  dateOfBirth?: string;
}

export default function ProfileUpdate() {
  const { user, refreshUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [formData, setFormData] = useState<ProfileUpdateData>({
    name: user?.name || '',
    email: user?.email || '',
    currentPassword: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: user?.dateOfBirth || '',
  });

  useEffect(() => {
    if (user?.dateOfBirth) {
      setSelectedDate(new Date(user.dateOfBirth));
    }
  }, [user]);

  const handleInputChange = (field: keyof ProfileUpdateData, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleDateChange = (event: any, date?: Date) => {
    setShowDatePicker(false);
    if (date) {
      setSelectedDate(date);
      const formattedDate = date.toISOString().split('T')[0];
      handleInputChange('dateOfBirth', formattedDate);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        setAvatarUri(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Failed to pick image. Please try again.');
    }
  };

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      Alert.alert('Error', 'Name is required');
      return false;
    }

    if (!formData.email.trim()) {
      Alert.alert('Error', 'Email is required');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return false;
    }

    // If user wants to change password, validate all password fields
    if (formData.password || formData.currentPassword || formData.confirmPassword) {
      if (!formData.currentPassword) {
        Alert.alert('Error', 'Current password is required to change password');
        return false;
      }

      if (!formData.password) {
        Alert.alert('Error', 'New password is required');
        return false;
      }

      if (formData.password.length < 6) {
        Alert.alert('Error', 'New password must be at least 6 characters long');
        return false;
      }

      if (!formData.confirmPassword) {
        Alert.alert('Error', 'Please confirm your new password');
        return false;
      }

      if (formData.password !== formData.confirmPassword) {
        Alert.alert('Error', 'New password and confirmation do not match');
        return false;
      }
    }

    return true;
  };

  const handleUpdateProfile = async () => {
    if (!validateForm()) return;

    setIsLoading(true);
    try {
      const updateData: any = {
        name: formData.name.trim(),
        email: formData.email.trim(),
      };

      if (formData.password && formData.currentPassword) {
        updateData.currentPassword = formData.currentPassword;
        updateData.password = formData.password;
      }

      if (formData.dateOfBirth) {
        updateData.dateOfBirth = formData.dateOfBirth;
      }

      // If there's a new avatar, upload it first
      if (avatarUri) {
        const formDataToSend = new FormData();
        formDataToSend.append('avatar', {
          uri: avatarUri,
          type: 'image/jpeg',
          name: 'avatar.jpg',
        } as any);

        // Upload avatar
        await apiService.updateAvatar(formDataToSend);
      }

      // Update profile data
      await apiService.updateProfile(updateData);

      // Refresh user data in context
      await refreshUser();

      Alert.alert(
        'Success',
        'Profile updated successfully!',
        [
          {
            text: 'OK',
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error: any) {
      console.error('Profile update error:', error);
      Alert.alert(
        'Error',
        error.message || 'Failed to update profile. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return 'Select Date of Birth';
    const date = new Date(dateString);
    return date.toLocaleDateString();
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <FontAwesome5 name="arrow-left" size={20} color="#ffffff" />
        </Pressable>
        <Text style={styles.headerTitle}>Update Profile</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <View style={styles.avatarContainer}>
            <Image
              source={{
                uri: avatarUri || user?.avatar?.url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&h=200&auto=format&fit=crop&ixlib=rb-4.0.3',
              }}
              style={styles.avatar}
            />
            <Pressable style={styles.avatarEditButton} onPress={pickImage}>
              <FontAwesome5 name="camera" size={16} color="#ffffff" />
            </Pressable>
          </View>
          <Text style={styles.heroTitle}>Edit Your Profile</Text>
          <Text style={styles.heroDescription}>
            Update your personal information and account settings
          </Text>
        </View>

        {/* Basic Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Basic Information</Text>

          <View style={styles.inputCard}>
            <View style={styles.inputIconContainer}>
              <FontAwesome5 name="user" size={16} color="#3b82f6" />
            </View>
            <View style={styles.inputContent}>
              <Text style={styles.inputLabel}>Name</Text>
              <TextInput
                style={styles.textInput}
                value={formData.name}
                onChangeText={(value) => handleInputChange('name', value)}
                placeholder="Enter your name"
                placeholderTextColor="#71717a"
                autoCapitalize="words"
              />
            </View>
          </View>

          <View style={styles.inputCard}>
            <View style={styles.inputIconContainer}>
              <FontAwesome5 name="envelope" size={16} color="#10b981" />
            </View>
            <View style={styles.inputContent}>
              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                style={styles.textInput}
                value={formData.email}
                onChangeText={(value) => handleInputChange('email', value)}
                placeholder="Enter your email"
                placeholderTextColor="#71717a"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>
          </View>

          <View style={styles.inputCard}>
            <View style={styles.inputIconContainer}>
              <FontAwesome5 name="calendar" size={16} color="#f59e0b" />
            </View>
            <View style={styles.inputContent}>
              <Text style={styles.inputLabel}>Date of Birth</Text>
              <Pressable
                style={styles.dateInputButton}
                onPress={() => setShowDatePicker(true)}
              >
                <Text style={[styles.dateText, !formData.dateOfBirth && styles.placeholderText]}>
                  {formatDate(formData.dateOfBirth)}
                </Text>
                <FontAwesome5 name="chevron-right" size={14} color="#71717a" />
              </Pressable>
            </View>
          </View>
        </View>

        {/* Security Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Security</Text>

          <View style={styles.inputCard}>
            <View style={styles.inputIconContainer}>
              <FontAwesome5 name="lock" size={16} color="#ef4444" />
            </View>
            <View style={styles.inputContent}>
              <Text style={styles.inputLabel}>Current Password</Text>
              <TextInput
                style={styles.textInput}
                value={formData.currentPassword}
                onChangeText={(value) => handleInputChange('currentPassword', value)}
                placeholder="Enter current password"
                placeholderTextColor="#71717a"
                secureTextEntry
                autoCapitalize="none"
              />
              <Text style={styles.inputHint}>Required only if changing password</Text>
            </View>
          </View>

          <View style={styles.inputCard}>
            <View style={styles.inputIconContainer}>
              <FontAwesome5 name="key" size={16} color="#8b5cf6" />
            </View>
            <View style={styles.inputContent}>
              <Text style={styles.inputLabel}>New Password</Text>
              <TextInput
                style={styles.textInput}
                value={formData.password}
                onChangeText={(value) => handleInputChange('password', value)}
                placeholder="Enter new password"
                placeholderTextColor="#71717a"
                secureTextEntry
                autoCapitalize="none"
              />
              <Text style={styles.inputHint}>Leave blank to keep current password</Text>
            </View>
          </View>

          <View style={styles.inputCard}>
            <View style={styles.inputIconContainer}>
              <FontAwesome5 name="check-circle" size={16} color="#06b6d4" />
            </View>
            <View style={styles.inputContent}>
              <Text style={styles.inputLabel}>Confirm New Password</Text>
              <TextInput
                style={styles.textInput}
                value={formData.confirmPassword}
                onChangeText={(value) => handleInputChange('confirmPassword', value)}
                placeholder="Confirm new password"
                placeholderTextColor="#71717a"
                secureTextEntry
                autoCapitalize="none"
              />
            </View>
          </View>
        </View>

        {/* Info Section */}
        <View style={styles.infoSection}>
          <View style={styles.infoCard}>
            <FontAwesome5 name="info-circle" size={16} color="#3b82f6" />
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>
                Your profile information is private and will only be shared with event participants when you join or create events.
              </Text>
            </View>
          </View>

          <View style={styles.infoCard}>
            <FontAwesome5 name="shield-alt" size={16} color="#10b981" />
            <View style={styles.infoContent}>
              <Text style={styles.infoText}>
                We use industry-standard encryption to protect your password and personal information.
              </Text>
            </View>
          </View>
        </View>

        {/* Update Button */}
        <View style={styles.buttonSection}>
          <Pressable
            style={[styles.updateButton, isLoading && styles.updateButtonDisabled]}
            onPress={handleUpdateProfile}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={styles.updateButtonText}>Save Changes</Text>
                <FontAwesome5 name="check" size={16} color="#ffffff" />
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* Date Picker Modal */}
      {showDatePicker && (
        <DateTimePicker
          value={selectedDate || new Date()}
          mode="date"
          display="default"
          onChange={handleDateChange}
          maximumDate={new Date()}
        />
      )}
    </SafeAreaView>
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
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  heroSection: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 24,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 4,
    borderColor: '#27272a',
  },
  avatarEditButton: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3b82f6',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#0f0f0f',
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 12,
    textAlign: 'center',
  },
  heroDescription: {
    fontSize: 16,
    color: '#a1a1aa',
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 340,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginBottom: 20,
    letterSpacing: -0.3,
  },
  inputCard: {
    flexDirection: 'row',
    backgroundColor: '#18181b',
    padding: 20,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#27272a',
    gap: 16,
  },
  inputIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#27272a',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  inputContent: {
    flex: 1,
    gap: 8,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#ffffff',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  textInput: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: '#27272a',
  },
  inputHint: {
    fontSize: 12,
    color: '#71717a',
    marginTop: 2,
    lineHeight: 16,
  },
  dateInputButton: {
    backgroundColor: '#0f0f0f',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: '#27272a',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dateText: {
    fontSize: 16,
    color: '#ffffff',
  },
  placeholderText: {
    color: '#71717a',
  },
  infoSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
    gap: 16,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    backgroundColor: '#18181b',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#27272a',
  },
  infoContent: {
    flex: 1,
  },
  infoText: {
    fontSize: 14,
    color: '#a1a1aa',
    lineHeight: 20,
  },
  buttonSection: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  updateButton: {
    backgroundColor: '#3b82f6',
    borderRadius: 16,
    paddingVertical: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: '#3b82f6',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  updateButtonDisabled: {
    backgroundColor: '#27272a',
    shadowOpacity: 0,
    elevation: 0,
  },
  updateButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    letterSpacing: 0.3,
  },
});
