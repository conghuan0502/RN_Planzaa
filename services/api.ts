import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosError, AxiosInstance } from 'axios';
import Constants from 'expo-constants';
import { Event, CreateEventData } from '../types/event'; // Import consolidated types

// API Configuration with fallbacks for different environments
function getApiBaseUrl(): string {
  // Prefer build-time public env var
  const envUrl = process.env.EXPO_PUBLIC_API_BASE_URL;
  if (envUrl && envUrl.length > 0) return envUrl;

  // Then try runtime config from app.config.ts (dev and classic builds)
  const extra: any = Constants?.expoConfig?.extra ?? (Constants as any)?.manifest?.extra;
  const extraUrl: string | undefined = extra?.apiBaseUrl;
  if (extraUrl && extraUrl.length > 0) return extraUrl;

  // Final fallback to the previous hardcoded value
  return 'https://api-planzaa.onrender.com/api';
}

const API_BASE_URL = getApiBaseUrl();

// Log the API URL for debugging
console.log('🔗 API Base URL:', API_BASE_URL);

// Custom error class for API errors
export class ApiError extends Error {
  constructor(
    public message: string,
    public status?: number,
    public code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

// --- Interfaces (User, Auth) ---
interface User {
  _id: string;
  id?: string;
  name: string;
  email: string;
  dateOfBirth?: string;
  avatar?: {
    url: string;
    cloudinaryId: string;
  };
  password?: string;
  createdEvents?: string[];
  joinedEvents?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface LoginCredentials {
  email: string;
  password: string;
}

interface RegisterData {
  name: string;
  email: string;
  password: string;
  dateOfBirth?: string;
  phoneNumber?: string;
}

class ApiService {
  private static instance: ApiService;
  private authToken: string | null = null;
  private readonly axios: AxiosInstance;
  private debugMode: boolean = false; // Set to true for verbose logging

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  constructor() {
    this.axios = axios.create({
      baseURL: API_BASE_URL,
      timeout: 15000, // 15s - Increased for slow API server
      headers: { 'Content-Type': 'application/json' },
    });
    this.initialize();
  }

  private async initialize() {
    await this.loadAuthToken();
    this.setupInterceptors();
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

  private setupInterceptors(): void {
    // Request interceptor to add auth token
    this.axios.interceptors.request.use(
      (config) => {
        // Only log essential request info, not full data
        console.log('🔗 API Request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
          hasAuthToken: !!this.authToken,
          dataType: typeof FormData !== 'undefined' && config.data instanceof FormData
            ? 'FormData'
            : typeof config.data
        });
        
        if (this.authToken) {
          config.headers.Authorization = `Bearer ${this.authToken}`;
        }
        return config;
      },
      (error) => {
        console.error('❌ Axios Request Error:', error);
        return Promise.reject(error);
      },
    );

    // Response interceptor for error handling
    this.axios.interceptors.response.use(
      (response) => {
        // Always log successful responses for debugging
        console.log('✅ API Response:', {
          url: response.config.url,
          status: response.status,
          hasData: !!response.data
        });
        return response;
      },
      (error: AxiosError) => {
        console.error('🔗 API Error:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          message: error.message,
          code: error.code
        });

        if (error.code === 'ECONNABORTED') {
          console.error('❌ API Timeout: Request took longer than 10 seconds');
        }

        if (error.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          const data: any = error.response.data;
          // Only log error data if it's not too large
          if (JSON.stringify(data).length < 1000) {
            console.error('🔗 API Error response data:', data);
          } else {
            console.error('🔗 API Error response data: [Large response data omitted]');
          }
          const message = data?.message || data?.error || (typeof data === 'string' ? data : 'An error occurred');
          const status = error.response.status;

          if (status === 401) {
            // Handle unauthorized errors by logging out the user
            this.logout();
          }
          return Promise.reject(new ApiError(message, status));
        } else if (error.request) {
          // The request was made but no response was received
          console.error('❌ Network Error - No response received');
          return Promise.reject(new ApiError(
            'Unable to connect to the server. Please check your internet connection and try again.',
            -1,
            'NETWORK_ERROR'
          ));
        } else {
          // Something happened in setting up the request that triggered an Error
          console.error('❌ Request Setup Error:', error.message);
          return Promise.reject(new ApiError(
            'Failed to make request. Please try again.',
            -1,
            'REQUEST_ERROR'
          ));
        }
      },
    );
  }

  // --- Auth Methods ---
  async login(credentials: LoginCredentials): Promise<{ user: User; token: string }> {
    try {
      console.log('🔗 API: Login request starting...');
      console.log('🔗 API: Credentials:', { email: credentials.email, hasPassword: !!credentials.password });

      const response = await this.axios.post('/users/login', credentials);

      console.log('✅ API: Login response received');
      console.log('✅ API: Response status:', response.status);
      console.log('✅ API: Response data keys:', Object.keys(response.data));

      const { token, data } = response.data;
      if (token) {
        await this.saveAuthToken(token);
        console.log('✅ API: Token saved');
      }
      console.log('✅ API: Login complete, returning user data');
      return { user: data.user, token };
    } catch (error: any) {
      console.error('❌ API: Login failed');
      console.error('❌ API: Error details:', {
        message: error?.message,
        code: error?.code,
        isApiError: error instanceof ApiError,
        response: error?.response?.status
      });

      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Login failed. Please check your credentials and try again.');
    }
  }

  async register(userData: RegisterData): Promise<{ user: User; token: string }> {
    try {
      console.log('🔗 API: Registration request...');
      
      const response = await this.axios.post('/users/register', userData);
      
      console.log('✅ API: Registration successful');
      
      const { token, data } = response.data;
      if (token) {
        await this.saveAuthToken(token);
        console.log('✅ API: Token saved');
      }
      return { user: data.user, token };
    } catch (error: any) {
      console.error('❌ API: Registration failed:', error?.message || 'Unknown error');
      
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Registration failed. Please try again.');
    }
  }

  async getProfile(): Promise<User> {
    try {
      const response = await this.axios.get('/users/profile');
      return response.data.data.user;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to get profile information.');
    }
  }

  async updateProfile(userData: Partial<User>): Promise<User> {
    try {
      const response = await this.axios.patch('/users/profile', userData);
      return response.data.data.user;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to update profile.');
    }
  }

  async updateAvatar(formData: FormData): Promise<User> {
    try {
      const response = await this.axios.patch('/users/avatar', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data.user;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to update avatar.');
    }
  }

  async logout(): Promise<void> {
    try {
      await this.removeAuthToken();
      // Optionally call logout endpoint if your API has one
      // await this.axios.post('/users/logout');
    } catch (error) {
      console.error('Logout error:', error);
      // Even if the API call fails, we should still clear local storage
      await this.removeAuthToken();
    }
  }

  async requestPasswordResetOTP(email: string): Promise<{ message: string }> {
    try {
      console.log('🔗 API: Requesting password reset OTP...');
      const response = await this.axios.post('/users/request-otp', { email });
      console.log('✅ API: OTP request successful');
      return { message: response.data.message || 'OTP sent to your email' };
    } catch (error: any) {
      console.error('❌ API: OTP request failed:', error?.message || 'Unknown error');

      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to send OTP. Please try again.');
    }
  }

  async resetPassword(email: string, otp: string, newPassword: string): Promise<{ message: string }> {
    try {
      console.log('🔗 API: Resetting password...');
      const response = await this.axios.post('/users/reset-password', { email, otp, newPassword });
      console.log('✅ API: Password reset successful');
      return { message: response.data.message || 'Password reset successfully' };
    } catch (error: any) {
      console.error('❌ API: Password reset failed:', error?.message || 'Unknown error');

      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to reset password. Please try again.');
    }
  }

  // --- Event Methods ---
  async createEventForm(form: FormData): Promise<Event> {
    // Send multipart form-data so the server receives the file correctly
    const response = await this.axios.post('/events', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data?.data?.event ?? response.data?.data ?? response.data;
  }

  async getAllEvents(params?: any): Promise<{ events: Event[]; totalPages: number; currentPage: number; totalEvents: number }> {
    const response = await this.axios.get('/events', { params });
    return response.data.data ?? response.data;
  }

  async getEvent(eventId: string): Promise<Event> {
    const response = await this.axios.get(`/events/${eventId}`);
    return response.data.data ?? response.data;
  }

  async updateEvent(eventId: string, eventData: Partial<CreateEventData>): Promise<Event> {
    const response = await this.axios.patch(`/events/${eventId}`, eventData);
    return response.data.data ?? response.data;
  }

  async updateEventForm(eventId: string, form: FormData): Promise<Event> {
    console.log('🌐 API: PUT /events/' + eventId + ' with FormData');
    console.log('📦 FormData content type: multipart/form-data');

    // Try PUT instead of PATCH - some backends handle file uploads differently
    // First try PUT
    try {
      const response = await this.axios.put(`/events/${eventId}`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      console.log('✅ API Response (PUT):', response.status, response.statusText);
      console.log('📥 Response data:', response.data);

      return response.data?.data?.event ?? response.data?.data ?? response.data;
    } catch (putError: any) {
      console.log('❌ PUT failed, trying PATCH...', putError.response?.status);

      // Fallback to PATCH if PUT doesn't work
      const response = await this.axios.patch(`/events/${eventId}`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      console.log('✅ API Response (PATCH):', response.status, response.statusText);
      console.log('📥 Response data:', response.data);

      return response.data?.data?.event ?? response.data?.data ?? response.data;
    }
  }

  async deleteEvent(eventId: string): Promise<void> {
    await this.axios.delete(`/events/${eventId}`);
  }

  async joinEvent(eventId: string, status?: 'yes' | 'no' | 'maybe'): Promise<Event> {
    const body = status ? { status } : {};
    const response = await this.axios.post(`/events/${eventId}/join`, body);
    return response.data.data ?? response.data;
  }

  async updateRSVP(eventId: string, status: 'yes' | 'no' | 'maybe'): Promise<Event> {
    const response = await this.axios.patch(`/events/${eventId}/rsvp`, { status });
    return response.data.event ?? response.data.data ?? response.data;
  }

  async leaveEvent(eventId: string): Promise<void> {
    await this.axios.delete(`/events/${eventId}/rsvp`);
  }

  async joinEventByInviteLink(inviteLink: string, status?: 'yes' | 'no' | 'maybe'): Promise<Event> {
    try {
      // Clean the invite link - remove any query parameters or fragments
      const cleanInviteLink = inviteLink.trim().split('?')[0].split('#')[0];
      
      if (!cleanInviteLink) {
        throw new ApiError('Invalid invite link format');
      }
      
      console.log('🔗 Joining event via invite link:', { inviteLink: cleanInviteLink });
      const body = status ? { status } : {};
      const response = await this.axios.post(`/events/join/${encodeURIComponent(cleanInviteLink)}`, body);
      
      // Handle the new response format
      if (response.data.status === 'success' && response.data.data) {
        return response.data.data;
      }
      
      throw new ApiError(response.data.message || 'Failed to join event');
    } catch (error: any) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to join event. Please check the invite link and try again.');
    }
  }

  async getUserEvents(params?: any): Promise<{ events: Event[]; totalPages: number; currentPage: number; totalEvents: number }> {
    const response = await this.axios.get('/events/my-events', { params });
    return response.data.data ?? response.data;
  }

  async getMyEvents(params?: any): Promise<{ events: Event[]; pagination: any }> {
    const response = await this.axios.get('/events/my-events', { params });
    return response.data.data ?? response.data;
  }

  async getJoinedEvents(params?: any): Promise<{ events: Event[]; pagination: any }> {
    const response = await this.axios.get('/events/joined-events', { params });
    return response.data.data ?? response.data;
  }

  // --- Todo Methods ---
  async getTodos(eventId: string): Promise<{ todos: any[]; stats: any; overdue: any[] }> {
    const response = await this.axios.get(`/events/${eventId}/todos`);
    return response.data.data ?? response.data;
  }

  async addTodo(eventId: string, todoData: any): Promise<any> {
    const response = await this.axios.post(`/events/${eventId}/todos`, todoData);
    return response.data.data ?? response.data;
  }

  async updateTodo(eventId: string, todoId: string, updates: any): Promise<any> {
    const response = await this.axios.patch(`/events/${eventId}/todos/${todoId}`, updates);
    return response.data.data ?? response.data;
  }

  async deleteTodo(eventId: string, todoId: string): Promise<void> {
    await this.axios.delete(`/events/${eventId}/todos/${todoId}`);
  }

  // --- Location Methods ---
  async searchLocations(query: string, limit: number = 10): Promise<any> {
    const response = await this.axios.get(`/locations/search`, { params: { query, limit } });
    
    // Return the full response structure for the MapPicker to handle
    return response.data;
  }

  async reverseGeocode(latitude: number, longitude: number): Promise<any> {
    // Align with API spec: GET /locations/details for reverse geocoding
    const response = await this.axios.get(`/locations/details`, { params: { lat: latitude, lon: longitude } });
    
    // Handle the response structure: { status, results, data: { locations: [...] } }
    if (response.data.status === 'success' && response.data.data?.locations?.[0]) {
      const location = response.data.data.locations[0];
      return {
        id: location.place_id,
        name: location.display_name.split(',')[0],
        title: location.display_name.split(',')[0],
        subtitle: location.display_name,
        formatted_address: location.display_name,
        latitude: parseFloat(location.lat),
        longitude: parseFloat(location.lon),
        lat: parseFloat(location.lat),
        lon: parseFloat(location.lon),
        type: location.type,
        importance: location.importance,
        address: location.address
      };
    }
    
    return null;
  }

  async nearbyLocations(latitude: number, longitude: number): Promise<any> {
    // Align with API spec: GET /locations/nearby
    const response = await this.axios.get(`/locations/nearby`, { params: { lat: latitude, lon: longitude } });
    
    // Handle the response structure: { status, results, data: { locations: [...] } }
    if (response.data.status === 'success' && response.data.data?.locations) {
      return response.data.data.locations.map((location: any) => ({
        id: location.place_id,
        name: location.display_name.split(',')[0],
        title: location.display_name.split(',')[0],
        subtitle: location.display_name,
        formatted_address: location.display_name,
        latitude: parseFloat(location.lat),
        longitude: parseFloat(location.lon),
        lat: parseFloat(location.lat),
        lon: parseFloat(location.lon),
        type: location.type,
        importance: location.importance,
        address: location.address
      }));
    }
    
    return [];
  }

  // --- Weather Methods ---
  async getWeatherForecast(latitude: number, longitude: number, startDate: string, endDate: string): Promise<any> {
    const response = await this.axios.get(`/weather/forecast`, {
      params: { lat: latitude, lon: longitude, startDate, endDate },
    });
    // API response shape: { status, data: { weather: { daily: [], hourly: [] } } }
    return response.data?.data?.weather ?? response.data?.weather ?? response.data;
  }

  // --- Utility Methods ---
  isAuthenticated(): boolean {
    return !!this.authToken;
  }

  getAuthToken(): string | null {
    return this.authToken;
  }

  // --- FCM Methods ---
  async registerFCMToken(fcmToken: string): Promise<{ success: boolean; message: string }> {
    try {
      console.log('🔗 API: Registering FCM token...');
      const response = await this.axios.post('/users/fcm-token', { fcmToken });

      // Log response structure for debugging
      const raw = response.data;
      console.log('🔗 API: FCM token registration response:', {
        status: response.status,
        hasData: !!raw,
        dataKeys: raw ? Object.keys(raw) : 'No data',
        success: raw?.success,
        statusField: raw?.status,
        message: raw?.message || raw?.data?.message
      });

      // Normalize to { success, message }
      const success = raw?.status === 'success' || raw?.success === true;
      const message =
        raw?.message ||
        raw?.data?.message ||
        (success ? 'FCM token registered' : 'Failed to register FCM token');

      return { success, message };
    } catch (error) {
      console.error('🔗 API: FCM token registration failed:', error);

      if (error instanceof ApiError) {
        throw error;
      }

      // Enhanced error handling for FCM token registration
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as any;
        if (axiosError.response?.data) {
          const errorData = axiosError.response.data;
          const message = errorData?.message || errorData?.error || 'Failed to register FCM token';
          throw new ApiError(message, axiosError.response.status);
        }
      }

      throw new ApiError('Failed to register FCM token.');
    }
  }

  async updateNotificationSettings(settings: {
    pushNotifications?: boolean;
    eventUpdates?: boolean;
    eventReminders?: boolean;
    weatherAlerts?: boolean;
  }): Promise<{ success: boolean; data: { user: { notificationSettings: any } } }> {
    try {
      const response = await this.axios.patch('/users/notification-settings', settings);
      return response.data;
    } catch (error) {
      // Handle 404 error specifically for missing endpoint
      if (error instanceof ApiError && error.status === 404) {
        console.log('🔗 API: Notification settings endpoint not available, using profile update fallback');
        // Fallback: Try to update via profile endpoint if notification-settings doesn't exist
        try {
          const profileResponse = await this.axios.patch('/users/profile', {
            notificationSettings: settings
          });
          return {
            success: true,
            data: {
              user: {
                notificationSettings: settings
              }
            }
          };
        } catch (profileError) {
          console.error('🔗 API: Profile fallback also failed:', profileError);
          // Return success with default settings if both endpoints fail
          return {
            success: true,
            data: {
              user: {
                notificationSettings: {
                  pushNotifications: true,
                  eventUpdates: true,
                  eventReminders: true,
                  weatherAlerts: true,
                  ...settings
                }
              }
            }
          };
        }
      }
      
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to update notification settings.');
    }
  }

  async getNotificationSettings(): Promise<{ success: boolean; data: { user: { notificationSettings: any } } }> {
    try {
      const response = await this.axios.get('/users/notification-settings');
      return response.data;
    } catch (error) {
      // Handle 404 error specifically for missing endpoint
      if (error instanceof ApiError && error.status === 404) {
        console.log('🔗 API: Notification settings endpoint not available, using profile fallback');
        // Fallback: Try to get settings from profile endpoint
        try {
          const profileResponse = await this.axios.get('/users/profile');
          const user = profileResponse.data.data?.user || profileResponse.data?.user;
          
          if (user?.notificationSettings) {
            return {
              success: true,
              data: {
                user: {
                  notificationSettings: user.notificationSettings
                }
              }
            };
          }
          
          // If no settings in profile, return default settings
          console.log('🔗 API: No notification settings found, returning defaults');
          return {
            success: true,
            data: {
              user: {
                notificationSettings: {
                  pushNotifications: true,
                  eventUpdates: true,
                  eventReminders: true,
                  weatherAlerts: true
                }
              }
            }
          };
        } catch (profileError) {
          console.error('🔗 API: Profile fallback also failed:', profileError);
          // Return default settings if both endpoints fail
          return {
            success: true,
            data: {
              user: {
                notificationSettings: {
                  pushNotifications: true,
                  eventUpdates: true,
                  eventReminders: true,
                  weatherAlerts: true
                }
              }
            }
          };
        }
      }
      
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to get notification settings.');
    }
  }

  // --- Notification Methods ---
  async getNotifications(params?: { page?: number; limit?: number; unreadOnly?: boolean }): Promise<{
    notifications: any[];
    totalCount: number;
    unreadCount: number;
    hasMore: boolean;
  }> {
    try {
      const response = await this.axios.get('/notifications', { params });
      return response.data.data ?? response.data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to fetch notifications.');
    }
  }

  async markNotificationAsRead(notificationId: string): Promise<void> {
    try {
      await this.axios.patch(`/notifications/${notificationId}/read`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to mark notification as read.');
    }
  }

  async markAllNotificationsAsRead(): Promise<void> {
    try {
      await this.axios.patch('/notifications/read-all');
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to mark all notifications as read.');
    }
  }

  async deleteNotification(notificationId: string): Promise<void> {
    try {
      await this.axios.delete(`/notifications/${notificationId}`);
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to delete notification.');
    }
  }

  async getNotificationStats(): Promise<{
    totalCount: number;
    unreadCount: number;
    readCount: number;
  }> {
    try {
      const response = await this.axios.get('/notifications/stats');
      return response.data.data ?? response.data;
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Failed to fetch notification stats.');
    }
  }

  // Host Announcement
  async sendHostAnnouncement(eventId: string, payload: { message: string; title?: string; priority?: 'low' | 'normal' | 'high' }): Promise<any> {
    try {
      console.log('🔗 API: Sending host announcement to event:', eventId);
      console.log('📤 API: Payload:', JSON.stringify(payload, null, 2));
      console.log('🔗 API: Request URL:', `/fcm/event/${eventId}/host-announcement`);

      const response = await this.axios.post(`/fcm/event/${eventId}/host-announcement`, payload);

      console.log('✅ API: Host announcement sent successfully');
      console.log('📥 API: Response status:', response.status);
      console.log('📥 API: Response data:', JSON.stringify(response.data, null, 2));

      return response.data.data ?? response.data;
    } catch (error: any) {
      console.error('❌ API: Failed to send host announcement:', error);
      console.error('❌ API: Error type:', typeof error);
      console.error('❌ API: Error instanceof ApiError:', error instanceof ApiError);

      if (error instanceof ApiError) {
        throw error;
      }

      // Enhanced error handling
      if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as any;
        console.error('❌ API: Axios error response status:', axiosError.response?.status);
        console.error('❌ API: Axios error response data:', JSON.stringify(axiosError.response?.data, null, 2));

        if (axiosError.response?.data) {
          const errorData = axiosError.response.data;
          let message = errorData?.message || errorData?.error || 'Failed to send host announcement';

          // Add helpful context for 500 errors (server-side issues)
          if (axiosError.response?.status === 500) {
            message = `Server error: ${message}. This may be due to Firebase Cloud Messaging not being configured on the server, or participants not having valid notification tokens.`;
          }

          throw new ApiError(message, axiosError.response.status);
        }
      }

      throw new ApiError('Failed to send host announcement. Please try again.');
    }
  }

  // Test API connection
  async testConnection(): Promise<boolean> {
    try {
      console.log('🔗 Testing API connection to:', API_BASE_URL);
      // Since most endpoints require auth, we'll just test if the base URL is reachable
      // by making a simple request that will likely return 401 (unauthorized) but confirms the server is up
      const response = await this.axios.get('/events/my-events');
      console.log('✅ API connection successful:', response.data);
      return true;
    } catch (error: any) {
      // If we get 401 (unauthorized), the server is up but we need auth - this is expected
      if (error.response?.status === 401) {
        console.log('✅ API server is reachable (authentication required)');
        return true;
      }
      console.error('❌ API connection failed:', error);
      return false;
    }
  }

  // ===== Image Album Methods =====

  /**
   * Get all images from an event's album
   */
  async getAlbumImages(eventId: string): Promise<any> {
    const response = await this.axios.get(`/events/${eventId}/album`);
    return response.data.data ?? response.data;
  }

  /**
   * Upload a single image to event album
   */
  async uploadAlbumImage(eventId: string, imageData: FormData): Promise<any> {
    const response = await this.axios.post(`/events/${eventId}/album`, imageData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data ?? response.data;
  }

  /**
   * Upload multiple images to event album
   */
  async uploadAlbumImagesMultiple(eventId: string, imagesData: FormData): Promise<any> {
    const response = await this.axios.post(`/events/${eventId}/album/multiple`, imagesData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data.data ?? response.data;
  }

  /**
   * Update image description
   */
  async updateAlbumImageDescription(
    eventId: string,
    imageId: string,
    description: string
  ): Promise<any> {
    const response = await this.axios.patch(`/events/${eventId}/album/${imageId}`, {
      description,
    });
    return response.data.data ?? response.data;
  }

  /**
   * Delete an image from event album
   */
  async deleteAlbumImage(eventId: string, imageId: string): Promise<void> {
    await this.axios.delete(`/events/${eventId}/album/${imageId}`);
  }

  // Debug mode control
  setDebugMode(enabled: boolean): void {
    this.debugMode = enabled;
    console.log(`🔗 API Debug mode: ${enabled ? 'enabled' : 'disabled'}`);
  }

  isDebugMode(): boolean {
    return this.debugMode;
  }
}

export const apiService = ApiService.getInstance();
export type { User, LoginCredentials, RegisterData }; // Export local types
export type { Event, CreateEventData }; // Re-export consolidated types
