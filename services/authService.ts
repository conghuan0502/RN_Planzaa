import { apiService, ApiError } from './api';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserData {
  name: string;
  email: string;
  password: string;
  dateOfBirth?: string;
  phoneNumber?: string;
}

interface LoginCredentials {
  email: string;
  password: string;
}

interface ProfileData {
  name?: string;
  email?: string;
  dateOfBirth?: string;
  phoneNumber?: string;
  password?: string;
}

interface AuthResponse {
  user: any;
  token: string;
}

class AuthService {
  private static instance: AuthService;
  private authToken: string | null = null;

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  constructor() {
    this.initialize();
  }

  private async initialize() {
    await this.loadAuthToken();
  }

  private async loadAuthToken(): Promise<void> {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      this.authToken = token;
    } catch (error) {
      console.error('Error loading auth token:', error);
    }
  }

  private async saveAuthToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem('auth_token', token);
      this.authToken = token;
    } catch (error) {
      console.error('Error saving auth token:', error);
    }
  }

  private async removeAuthToken(): Promise<void> {
    try {
      await AsyncStorage.removeItem('auth_token');
      this.authToken = null;
    } catch (error) {
      console.error('Error removing auth token:', error);
    }
  }

  async register(userData: UserData): Promise<AuthResponse> {
    try {
      console.log('🔄 AuthService: Starting registration...');
      const response = await apiService.register(userData);
      console.log('✅ AuthService: Registration successful');
      
      // Store user data and token
      await this.saveAuthToken(response.token);
      await AsyncStorage.setItem('userData', JSON.stringify(response.user));
      
      return response;
    } catch (error) {
      console.error('❌ AuthService: Registration failed:', error);
      if (error instanceof ApiError) {
        throw error;
      }
      throw new Error('Registration failed. Please try again.');
    }
  }

  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      console.log('🔄 AuthService: Starting login...');
      const response = await apiService.login(credentials);
      console.log('✅ AuthService: Login successful');
      
      // Store user data and token
      await this.saveAuthToken(response.token);
      await AsyncStorage.setItem('userData', JSON.stringify(response.user));
      
      return response;
    } catch (error) {
      console.error('❌ AuthService: Login failed:', error);
      if (error instanceof ApiError) {
        throw error;
      }
      throw new Error('Login failed. Please check your credentials and try again.');
    }
  }

  async logout(): Promise<void> {
    try {
      console.log('🔄 AuthService: Starting logout...');
      await apiService.logout();
      await this.removeAuthToken();
      await AsyncStorage.removeItem('userData');
      console.log('✅ AuthService: Logout successful');
    } catch (error) {
      console.error('❌ AuthService: Logout error:', error);
      // Even if the API call fails, we should still clear local storage
      await this.removeAuthToken();
      await AsyncStorage.removeItem('userData');
    }
  }

  async getProfile() {
    try {
      const profile = await apiService.getProfile();
      return profile;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new Error('Failed to get profile information.');
    }
  }

  async updateProfile(profileData: ProfileData) {
    try {
      const updatedProfile = await apiService.updateProfile(profileData);
      // Update stored user data
      await AsyncStorage.setItem('userData', JSON.stringify(updatedProfile));
      return updatedProfile;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new Error('Failed to update profile.');
    }
  }

  async isAuthenticated(): Promise<boolean> {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      return !!token;
    } catch (error) {
      console.error('Error checking authentication status:', error);
      return false;
    }
  }

  async getStoredUser() {
    try {
      const userData = await AsyncStorage.getItem('userData');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting stored user data:', error);
      return null;
    }
  }

  async clearStoredData() {
    try {
      await AsyncStorage.multiRemove(['auth_token', 'userData']);
      this.authToken = null;
    } catch (error) {
      console.error('Error clearing stored data:', error);
    }
  }

  getAuthToken(): string | null {
    return this.authToken;
  }

  async requestPasswordResetOTP(email: string): Promise<{ message: string }> {
    try {
      console.log('🔄 AuthService: Requesting password reset OTP...');
      const response = await apiService.requestPasswordResetOTP(email);
      console.log('✅ AuthService: OTP request successful');
      return response;
    } catch (error) {
      console.error('❌ AuthService: OTP request failed:', error);
      if (error instanceof ApiError) {
        throw error;
      }
      throw new Error('Failed to send OTP. Please try again.');
    }
  }

  async resetPassword(email: string, otp: string, newPassword: string): Promise<{ message: string }> {
    try {
      console.log('🔄 AuthService: Resetting password...');
      const response = await apiService.resetPassword(email, otp, newPassword);
      console.log('✅ AuthService: Password reset successful');
      return response;
    } catch (error) {
      console.error('❌ AuthService: Password reset failed:', error);
      if (error instanceof ApiError) {
        throw error;
      }
      throw new Error('Failed to reset password. Please try again.');
    }
  }

  // Validation methods
  validateEmail(email: string): { isValid: boolean; error?: string } {
    if (!email) return { isValid: false, error: 'Email is required' };
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(email)) {
      return { isValid: false, error: 'Please enter a valid email address' };
    }
    return { isValid: true };
  }

  validatePassword(password: string): { isValid: boolean; error?: string } {
    if (!password) return { isValid: false, error: 'Password is required' };
    if (password.length < 8) return { isValid: false, error: 'Password must be at least 8 characters' };
    if (password.length > 16) return { isValid: false, error: 'Password must be no more than 16 characters' };
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=[\]{};':"\\|,.<>\/?])/.test(password)) {
      return { isValid: false, error: 'Password must include uppercase, lowercase, number, and special character' };
    }
    return { isValid: true };
  }

  validateName(name: string): { isValid: boolean; error?: string } {
    if (!name.trim()) return { isValid: false, error: 'Name is required' };
    if (name.length < 2) return { isValid: false, error: 'Name must be at least 2 characters' };
    if (name.length > 50) return { isValid: false, error: 'Name must be less than 50 characters' };
    if (!/^[A-Za-zÀ-ÖØ-öø-ÿ\s'\-]+$/.test(name.trim())) {
      return { isValid: false, error: 'Name can only contain letters, spaces, apostrophes, and hyphens' };
    }
    return { isValid: true };
  }

  validatePhone(phone: string): { isValid: boolean; error?: string } {
    if (!phone.trim()) return { isValid: false, error: 'Phone number is required' };
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 10) return { isValid: false, error: 'Phone number must be at least 10 digits' };
    if (digits.length > 15) return { isValid: false, error: 'Phone number must be less than 15 digits' };
    if (!/^\d+$/.test(digits)) return { isValid: false, error: 'Phone number can only contain digits' };
    return { isValid: true };
  }

  validateBirthDate(birthDate: string): { isValid: boolean; error?: string } {
    if (!birthDate) return { isValid: false, error: 'Birth date is required' };
    const birthDateObj = new Date(birthDate);
    const today = new Date();
    const age = today.getFullYear() - birthDateObj.getFullYear();
    const monthDiff = today.getMonth() - birthDateObj.getMonth();
    if (age < 13 || (age === 13 && monthDiff < 0) || (age === 13 && monthDiff === 0 && today.getDate() < birthDateObj.getDate())) {
      return { isValid: false, error: 'You must be at least 13 years old' };
    }
    return { isValid: true };
  }
}

export default AuthService.getInstance();
export type { UserData, LoginCredentials, ProfileData, AuthResponse };
