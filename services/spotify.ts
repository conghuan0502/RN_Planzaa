import * as AuthSession from 'expo-auth-session';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// Spotify OAuth configuration
const SPOTIFY_CLIENT_ID = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID || '';
const SPOTIFY_CLIENT_SECRET = process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_SECRET || '';

// Generate redirect URI based on environment
const SPOTIFY_REDIRECT_URI = AuthSession.makeRedirectUri({
  scheme: 'planzaa',
  path: 'spotify-callback',
});

// For development mode, use a hardcoded URI that we know will work
// This avoids the dynamic IP address issues that cause redirect mismatches
const DEV_REDIRECT_URI = 'exp://localhost:8081/--/spotify-callback';

// Use the appropriate redirect URI based on environment
const getRedirectUri = () => {
  // In development, use the predictable exp:// scheme
  if (__DEV__) {
    console.log('🔧 Development mode detected, using predictable exp:// scheme');
    return DEV_REDIRECT_URI;
  }
  console.log('🚀 Production mode detected, using planzaa:// scheme');
  return SPOTIFY_REDIRECT_URI;
};

// Debug: Log the redirect URI for troubleshooting
console.log('🔗 Spotify Redirect URIs:');
console.log('- Production:', SPOTIFY_REDIRECT_URI);
console.log('- Development:', DEV_REDIRECT_URI);
console.log('- Current (auto-detected):', getRedirectUri());
console.log('📝 Make sure BOTH URIs are added to your Spotify Dashboard Redirect URIs');
console.log('🔑 Client ID:', SPOTIFY_CLIENT_ID ? 'Set' : 'Missing');
console.log('🔐 Client Secret:', SPOTIFY_CLIENT_SECRET ? 'Set' : 'Missing');
console.log('🔍 URI Debug Info:');
console.log('  - __DEV__ value:', __DEV__);
console.log('  - getRedirectUri() result:', getRedirectUri());
console.log('  - URI type:', typeof getRedirectUri());

// Additional debugging for scheme configuration
console.log('🎯 App Scheme Configuration:');
console.log('- Production scheme:', 'planzaa');
console.log('- Development scheme:', 'exp');
console.log('- Current environment:', __DEV__ ? 'Development' : 'Production');

// Spotify API endpoints
const SPOTIFY_AUTH_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';

// Scopes for Spotify access
const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-read-playback-state',
  'user-modify-playback-state',
  'user-read-currently-playing',
  'playlist-read-private',
  'playlist-read-collaborative',
  'playlist-modify-public',
  'playlist-modify-private',
].join(' ');

interface SpotifyTokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
}

interface SpotifyUser {
  id: string;
  email: string;
  display_name: string;
  images: Array<{ url: string }>;
  country: string;
  product: string;
}

export class SpotifyService {
  private static instance: SpotifyService;
  private accessToken: string | null = null;
  private refreshToken: string | null = null;
  private tokenExpiry: number = 0;

  static getInstance(): SpotifyService {
    if (!SpotifyService.instance) {
      SpotifyService.instance = new SpotifyService();
    }
    return SpotifyService.instance;
  }

  async initialize(): Promise<void> {
    console.log('🔄 SpotifyService: Initializing...');
    // Load stored tokens on initialization
    await this.loadStoredTokens();
    console.log('🔄 SpotifyService: Initialization complete', {
      hasAccessToken: !!this.accessToken,
      hasRefreshToken: !!this.refreshToken,
      tokenExpiry: this.tokenExpiry,
      isExpired: this.tokenExpiry ? Date.now() > this.tokenExpiry : true
    });
  }

  private async loadStoredTokens(): Promise<void> {
    try {
      console.log('🔄 SpotifyService: Loading stored tokens...');
      const accessToken = await SecureStore.getItemAsync('spotify_access_token');
      const refreshToken = await SecureStore.getItemAsync('spotify_refresh_token');
      const tokenExpiry = await SecureStore.getItemAsync('spotify_token_expiry');

      console.log('🔄 SpotifyService: Stored tokens found:', {
        hasAccessToken: !!accessToken,
        hasRefreshToken: !!refreshToken,
        hasTokenExpiry: !!tokenExpiry,
        tokenExpiryValue: tokenExpiry,
        accessTokenLength: accessToken?.length || 0,
        refreshTokenLength: refreshToken?.length || 0
      });

      if (accessToken && refreshToken && tokenExpiry) {
        this.accessToken = accessToken;
        this.refreshToken = refreshToken;
        this.tokenExpiry = parseInt(tokenExpiry, 10);
        console.log('✅ SpotifyService: Tokens loaded into memory');
      } else {
        console.log('⚠️ SpotifyService: Missing tokens:', {
          missingAccessToken: !accessToken,
          missingRefreshToken: !refreshToken,
          missingTokenExpiry: !tokenExpiry
        });
      }
    } catch (error) {
      console.error('❌ SpotifyService: Error loading stored tokens:', error);
    }
  }

  private async storeTokens(tokens: SpotifyTokens): Promise<void> {
    try {
      console.log('🔄 SpotifyService: Storing tokens...');
      const expiryTime = Date.now() + tokens.expires_in * 1000;
      console.log('🔄 SpotifyService: Token details:', {
        hasAccessToken: !!tokens.access_token,
        hasRefreshToken: !!tokens.refresh_token,
        expiresIn: tokens.expires_in,
        expiryTime,
        currentTime: Date.now()
      });

      // Always set access token and expiry
      console.log('🔄 SpotifyService: Storing access token...');
      await SecureStore.setItemAsync('spotify_access_token', tokens.access_token);
      console.log('🔄 SpotifyService: Storing token expiry...');
      await SecureStore.setItemAsync('spotify_token_expiry', expiryTime.toString());

      this.accessToken = tokens.access_token;
      this.tokenExpiry = expiryTime;
      console.log('✅ SpotifyService: Access token and expiry stored in memory');

      // Spotify may omit refresh_token on refresh responses; only overwrite when provided
      if (tokens.refresh_token) {
        console.log('🔄 SpotifyService: Storing refresh token...');
        await SecureStore.setItemAsync('spotify_refresh_token', tokens.refresh_token);
        this.refreshToken = tokens.refresh_token;
        console.log('✅ SpotifyService: Refresh token stored');
      } else {
        console.log('⚠️ SpotifyService: No refresh token in response, checking existing...');
        // Ensure in-memory refresh token remains available if previously set
        if (!this.refreshToken) {
          const existingRefresh = await SecureStore.getItemAsync('spotify_refresh_token');
          if (existingRefresh) {
            this.refreshToken = existingRefresh;
            console.log('✅ SpotifyService: Using existing refresh token from storage');
          } else {
            console.log('⚠️ SpotifyService: No existing refresh token found');
          }
        }
      }
      
      console.log('✅ SpotifyService: All tokens stored successfully');
    } catch (error) {
      console.error('❌ SpotifyService: Error storing tokens:', error);
      throw error; // Re-throw to see the error in the calling code
    }
  }

  async getAuthUrl(): Promise<string> {
    // Test configuration first
    await this.testOAuthConfiguration();
    
    const state = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      Math.random().toString(),
      { encoding: Crypto.CryptoEncoding.HEX }
    );

    const redirectUri = getRedirectUri();
    
    // Additional URI validation
    console.log('🔍 URI Validation:');
    console.log('  - redirectUri value:', redirectUri);
    console.log('  - redirectUri length:', redirectUri?.length || 0);
    console.log('  - redirectUri is string:', typeof redirectUri === 'string');
    console.log('  - redirectUri starts with exp://:', redirectUri?.startsWith('exp://') || false);
    
    const params = new URLSearchParams({
      client_id: SPOTIFY_CLIENT_ID,
      response_type: 'code',
      redirect_uri: redirectUri,
      state,
      scope: SPOTIFY_SCOPES,
    });

    const authUrl = `${SPOTIFY_AUTH_URL}?${params.toString()}`;
    
    // Debug: Log the complete auth URL and parameters
    console.log('🔍 Spotify OAuth Debug:');
    console.log('Client ID:', SPOTIFY_CLIENT_ID);
    console.log('Redirect URI:', redirectUri);
    console.log('State:', state);
    console.log('Scopes:', SPOTIFY_SCOPES);
    console.log('Full Auth URL:', authUrl);
    console.log('📱 IMPORTANT: Make sure this exact redirect URI is in your Spotify Dashboard!');
    console.log('🔗 Expected in Spotify Dashboard:', redirectUri);
    
    return authUrl;
  }

  async exchangeCodeForTokens(code: string): Promise<SpotifyTokens> {
    try {
      console.log('🔄 Token Exchange Debug:');
      console.log('Code:', code);
      const redirectUri = getRedirectUri();
      console.log('Redirect URI:', redirectUri);
      console.log('Client ID:', SPOTIFY_CLIENT_ID);
      
      const response = await fetch(SPOTIFY_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}`,
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
        }).toString(),
      });

      console.log('Response status:', response.status);
      console.log('Response status text:', response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Token exchange error response:', errorText);
        throw new Error(`Token exchange failed: ${response.statusText} - ${errorText}`);
      }

      const tokens: SpotifyTokens = await response.json();
      console.log('✅ Token exchange successful');
      await this.storeTokens(tokens);
      return tokens;
    } catch (error) {
      console.error('Error exchanging code for tokens:', error);
      throw error;
    }
  }

  async refreshAccessToken(): Promise<string> {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await fetch(SPOTIFY_TOKEN_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': `Basic ${btoa(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`)}`,
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: this.refreshToken,
        }).toString(),
      });

      if (!response.ok) {
        throw new Error(`Token refresh failed: ${response.statusText}`);
      }

      const tokens: SpotifyTokens = await response.json();
      await this.storeTokens(tokens);
      return tokens.access_token;
    } catch (error) {
      console.error('Error refreshing access token:', error);
      throw error;
    }
  }

  async getValidAccessToken(): Promise<string> {
    // Lazily hydrate from storage if needed
    if (!this.accessToken || !this.refreshToken || !this.tokenExpiry) {
      console.log('🔄 Lazy hydrating tokens from storage...');
      await this.initialize();
    }

    // If we still don't have an access token, try to rely on refresh
    const isAboutToExpire = Date.now() > this.tokenExpiry - 5 * 60 * 1000;
    console.log('🔍 Token status check:', {
      hasAccessToken: !!this.accessToken,
      hasRefreshToken: !!this.refreshToken,
      tokenExpiry: this.tokenExpiry,
      currentTime: Date.now(),
      isAboutToExpire,
      timeUntilExpiry: this.tokenExpiry - Date.now()
    });

    if (!this.accessToken || isAboutToExpire) {
      if (this.refreshToken) {
        console.log('🔄 Refreshing access token...');
        this.accessToken = await this.refreshAccessToken();
      } else {
        console.log('❌ No refresh token available for refresh');
        throw new Error('No valid access token available');
      }
    }

    // At this point, accessToken should be present
    if (!this.accessToken) {
      console.log('❌ Still no access token after refresh attempt');
      throw new Error('No valid access token available');
    }
    console.log('✅ Valid access token available');
    return this.accessToken;
  }

  async getCurrentUser(): Promise<SpotifyUser> {
    try {
      const accessToken = await this.getValidAccessToken();
      
      const response = await fetch(`${SPOTIFY_API_BASE}/me`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get user profile: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting current user:', error);
      throw error;
    }
  }

  async searchTracks(query: string, limit: number = 20): Promise<any> {
    try {
      const accessToken = await this.getValidAccessToken();
      
      const response = await fetch(
        `${SPOTIFY_API_BASE}/search?q=${encodeURIComponent(query)}&type=track&limit=${limit}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`Search failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error searching tracks:', error);
      throw error;
    }
  }

  async getPlaylists(limit: number = 20): Promise<any> {
    try {
      console.log('🎵 Getting playlists, limit:', limit);
      const accessToken = await this.getValidAccessToken();
      console.log('✅ Got valid access token for playlist request');
      
      const response = await fetch(
        `${SPOTIFY_API_BASE}/me/playlists?limit=${limit}`,
        {
          headers: {
            'Authorization': `Bearer ${accessToken}`,
          },
        }
      );

      console.log('📡 Playlist API response status:', response.status);
      console.log('📡 Playlist API response headers:', Object.fromEntries(response.headers.entries()));

      if (!response.ok) {
        const errorText = await response.text();
        console.error('❌ Playlist API error response:', errorText);
        throw new Error(`Failed to get playlists: ${response.statusText}`);
      }

      const playlistsData = await response.json();
      console.log('🎵 Playlists API response:', {
        total: playlistsData.total,
        limit: playlistsData.limit,
        offset: playlistsData.offset,
        itemsCount: playlistsData.items?.length || 0,
        firstItem: playlistsData.items?.[0] ? {
          id: playlistsData.items[0].id,
          name: playlistsData.items[0].name,
          owner: playlistsData.items[0].owner?.display_name
        } : null
      });
      return playlistsData;
    } catch (error) {
      console.error('Error getting playlists:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync('spotify_access_token');
      await SecureStore.deleteItemAsync('spotify_refresh_token');
      await SecureStore.deleteItemAsync('spotify_token_expiry');
      
      this.accessToken = null;
      this.refreshToken = null;
      this.tokenExpiry = 0;
    } catch (error) {
      console.error('Error during Spotify logout:', error);
    }
  }

  async clearAllTokens(): Promise<void> {
    try {
      console.log('🧹 Clearing all Spotify tokens...');
      await this.logout();
      console.log('✅ All Spotify tokens cleared');
    } catch (error) {
      console.error('Error clearing tokens:', error);
    }
  }

  isAuthenticated(): boolean {
    const isAuth = !!this.accessToken && Date.now() < this.tokenExpiry;
    console.log('🔍 SpotifyService: isAuthenticated check:', {
      hasAccessToken: !!this.accessToken,
      tokenExpiry: this.tokenExpiry,
      currentTime: Date.now(),
      isExpired: this.tokenExpiry ? Date.now() > this.tokenExpiry : true,
      result: isAuth
    });
    return isAuth;
  }

  async clearTokens(): Promise<void> {
    try {
      console.log('🔄 SpotifyService: Clearing all tokens...');
      this.accessToken = null;
      this.refreshToken = null;
      this.tokenExpiry = 0;
      
      // Clear from secure storage
      await SecureStore.deleteItemAsync('spotify_access_token');
      await SecureStore.deleteItemAsync('spotify_refresh_token');
      await SecureStore.deleteItemAsync('spotify_token_expiry');
      
      console.log('✅ SpotifyService: All tokens cleared');
    } catch (error) {
      console.error('❌ SpotifyService: Error clearing tokens:', error);
    }
  }

  async testOAuthConfiguration(): Promise<void> {
    console.log('🧪 Testing OAuth Configuration:');
    console.log('1. Client ID:', SPOTIFY_CLIENT_ID ? '✅ Set' : '❌ Missing');
    console.log('2. Client Secret:', SPOTIFY_CLIENT_SECRET ? '✅ Set' : '❌ Missing');
    console.log('3. Redirect URI:', SPOTIFY_REDIRECT_URI);
    console.log('4. Scopes:', SPOTIFY_SCOPES);
    
    if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET) {
      throw new Error('Missing Spotify credentials. Please check your .env file.');
    }
    
    console.log('✅ OAuth configuration looks good!');
  }
}

export const spotifyService = SpotifyService.getInstance();
