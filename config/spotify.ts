// Spotify Configuration
// Update these values with your Spotify Developer Dashboard credentials

export const SPOTIFY_CONFIG = {
  // Your Spotify Client ID from the Spotify Developer Dashboard
  CLIENT_ID: process.env.EXPO_PUBLIC_SPOTIFY_CLIENT_ID || '',
  
  // Redirect URI - must match what you set in Spotify Dashboard
  REDIRECT_URI: 'planzaa://spotify-callback',
  
  // Scopes for Spotify access
  SCOPES: [
    'user-read-private',
    'user-read-email',
    'user-read-playback-state',
    'user-modify-playback-state',
    'user-read-currently-playing',
    'playlist-read-private',
    'playlist-read-collaborative',
    'playlist-modify-public',
    'playlist-modify-private',
  ],
  
  // API endpoints
  ENDPOINTS: {
    AUTH: 'https://accounts.spotify.com/authorize',
    TOKEN: 'https://accounts.spotify.com/api/token',
    API_BASE: 'https://api.spotify.com/v1',
  },
} as const;

// Validation function to check if configuration is complete
export function validateSpotifyConfig(): boolean {
  if (!SPOTIFY_CONFIG.CLIENT_ID) {
    console.error('❌ Spotify Client ID is missing. Please set EXPO_PUBLIC_SPOTIFY_CLIENT_ID in your .env file');
    return false;
  }
  
  console.log('✅ Spotify configuration is valid');
  return true;
}

// Helper function to get scopes as a space-separated string
export function getSpotifyScopes(): string {
  return SPOTIFY_CONFIG.SCOPES.join(' ');
}
