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

  static getInstance(): ApiService {
    if (!ApiService.instance) {
      ApiService.instance = new ApiService();
    }
    return ApiService.instance;
  }

  constructor() {
    this.axios = axios.create({
      baseURL: API_BASE_URL,
      timeout: 10000, // 10s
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
        console.log('🔗 Axios Request:', {
          method: config.method?.toUpperCase(),
          url: config.url,
          baseURL: config.baseURL,
          fullURL: `${config.baseURL}${config.url}`,
          hasAuthToken: !!this.authToken,
          data:
            typeof FormData !== 'undefined' && config.data instanceof FormData
              ? 'FormData'
              : config.data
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
      (response) => response, // Pass through successful responses
      (error: AxiosError) => {
        console.error('🔗 API Error:', {
          url: error.config?.url,
          method: error.config?.method,
          status: error.response?.status,
          message: error.message,
          code: error.code
        });

        if (error.response) {
          // The request was made and the server responded with a status code
          // that falls out of the range of 2xx
          const data: any = error.response.data;
          console.error('🔗 API Error response data:', JSON.stringify(data, null, 2));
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
      console.log('🔗 API: Starting login request...');
      console.log('🔗 API: URL:', `${API_BASE_URL}/users/login`);
      console.log('🔗 API: Data:', JSON.stringify(credentials, null, 2));
      
      const response = await this.axios.post('/users/login', credentials);
      
      console.log('✅ API: Login response received');
      console.log('✅ API: Status:', response.status);
      console.log('✅ API: Response data:', JSON.stringify(response.data, null, 2));
      
      const { token, data } = response.data;
      if (token) {
        await this.saveAuthToken(token);
        console.log('✅ API: Token saved successfully');
      }
      return { user: data.user, token };
    } catch (error: any) {
      console.error('❌ API: Login error details:');
      console.error('❌ API: Error type:', error?.constructor?.name || 'Unknown');
      console.error('❌ API: Error message:', error?.message || 'No message');
      console.error('❌ API: Error response:', error?.response?.data);
      console.error('❌ API: Error status:', error?.response?.status);
      console.error('❌ API: Error config:', {
        url: error?.config?.url,
        method: error?.config?.method,
        baseURL: error?.config?.baseURL,
        timeout: error?.config?.timeout
      });
      
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError('Login failed. Please check your credentials and try again.');
    }
  }

  async register(userData: RegisterData): Promise<{ user: User; token: string }> {
    try {
      console.log('🔗 API: Starting registration request...');
      console.log('🔗 API: URL:', `${API_BASE_URL}/users/register`);
      console.log('🔗 API: Data:', JSON.stringify(userData, null, 2));
      
      const response = await this.axios.post('/users/register', userData);
      
      console.log('✅ API: Registration response received');
      console.log('✅ API: Status:', response.status);
      console.log('✅ API: Response data:', JSON.stringify(response.data, null, 2));
      
      const { token, data } = response.data;
      if (token) {
        await this.saveAuthToken(token);
        console.log('✅ API: Token saved successfully');
      }
      return { user: data.user, token };
    } catch (error: any) {
      console.error('❌ API: Registration error details:');
      console.error('❌ API: Error type:', error?.constructor?.name || 'Unknown');
      console.error('❌ API: Error message:', error?.message || 'No message');
      console.error('❌ API: Error response:', error?.response?.data);
      console.error('❌ API: Error status:', error?.response?.status);
      console.error('❌ API: Error config:', {
        url: error?.config?.url,
        method: error?.config?.method,
        baseURL: error?.config?.baseURL,
        timeout: error?.config?.timeout
      });
      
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

  async deleteEvent(eventId: string): Promise<void> {
    await this.axios.delete(`/events/${eventId}`);
  }

  async joinEvent(eventId: string): Promise<Event> {
    const response = await this.axios.post(`/events/${eventId}/join`);
    return response.data.data ?? response.data;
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
}

export const apiService = ApiService.getInstance();
export type { User, LoginCredentials, RegisterData }; // Export local types
export type { Event, CreateEventData }; // Re-export consolidated types
