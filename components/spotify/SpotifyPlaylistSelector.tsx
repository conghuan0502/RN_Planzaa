import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, Image, ActivityIndicator } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { useSpotifyAuth } from '../../hooks';
import { SpotifyLoginButton } from './SpotifyLoginButton';
import { spotifyService } from '../../services/spotify';
import { SpotifyPlaylist } from '../../types/event';

interface SpotifyPlaylistSelectorProps {
  selectedPlaylist?: SpotifyPlaylist;
  onPlaylistSelect: (playlist: SpotifyPlaylist | undefined) => void;
}

export function SpotifyPlaylistSelector({ selectedPlaylist, onPlaylistSelect }: SpotifyPlaylistSelectorProps) {
  const { isAuthenticated, isLoading: isAuthLoading, shouldShowPlaylists, refreshAuthStatus } = useSpotifyAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [playlists, setPlaylists] = useState<SpotifyPlaylist[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPlaylists, setShowPlaylists] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Ensure we have the latest auth state when this selector mounts
    console.log('🔄 SpotifyPlaylistSelector: Refreshing auth status on mount');
    refreshAuthStatus().catch((error) => {
      console.error('❌ Failed to refresh auth status:', error);
    });
  }, [refreshAuthStatus]);

  useEffect(() => {
    console.log('🔄 SpotifyPlaylistSelector: Auth state changed', {
      showPlaylists,
      isAuthenticated,
      isAuthLoading,
      shouldShowPlaylists
    });
    
    // Automatically show playlists when authentication is successful
    if (shouldShowPlaylists && isAuthenticated && !showPlaylists) {
      console.log('🎯 Auto-showing playlists after successful authentication');
      setShowPlaylists(true);
    }
    
    if (showPlaylists && isAuthenticated) {
      console.log('🎵 Loading playlists...');
      loadPlaylists();
    }
  }, [showPlaylists, isAuthenticated, shouldShowPlaylists]);

  const loadPlaylists = async () => {
    try {
      console.log('🎵 loadPlaylists: Starting to load playlists...');
      setIsLoading(true);
      setError(null);
      
      const response = await spotifyService.getPlaylists(50);
      console.log('🎵 loadPlaylists: Raw API response received:', {
        total: response.total,
        itemsCount: response.items?.length || 0
      });
      
      const userPlaylists = response.items.map((playlist: any) => ({
        id: playlist.id,
        name: playlist.name,
        description: playlist.description || '',
        imageUrl: playlist.images?.[0]?.url,
        trackCount: playlist.tracks.total,
        owner: playlist.owner.display_name,
      }));
      
      console.log('🎵 loadPlaylists: Processed playlists:', {
        count: userPlaylists.length,
        firstPlaylist: userPlaylists[0] ? {
          id: userPlaylists[0].id,
          name: userPlaylists[0].name,
          owner: userPlaylists[0].owner
        } : null
      });
      
      setPlaylists(userPlaylists);
    } catch (error) {
      console.error('❌ loadPlaylists: Error loading playlists:', error);
      setError('Failed to load playlists');
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPlaylists = playlists.filter(playlist =>
    playlist.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    playlist.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handlePlaylistSelect = (playlist: SpotifyPlaylist) => {
    onPlaylistSelect(playlist);
    setShowPlaylists(false);
    setSearchQuery('');
  };

  const handleRemovePlaylist = () => {
    onPlaylistSelect(undefined);
  };

  if (!isAuthenticated) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>Event Playlist</Text>
        <View style={styles.notConnectedContainer}>
          <FontAwesome5 name="music" size={24} color="#71717a" />
          {isAuthLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="small" color="#1DB954" />
              <Text style={styles.loadingText}>Checking Spotify status...</Text>
            </View>
          ) : (
            <Text style={styles.notConnectedText}>
              Connect to Spotify to add a playlist
            </Text>
          )}
          <SpotifyLoginButton
            onSuccess={async () => {
              await refreshAuthStatus();
              setShowPlaylists(true);
              // best-effort preload
              loadPlaylists();
            }}
            onError={(e) => setError(e)}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Event Playlist</Text>
      
      {selectedPlaylist ? (
        <View style={styles.selectedPlaylistContainer}>
          <View style={styles.selectedPlaylistInfo}>
            {selectedPlaylist.imageUrl && (
              <Image 
                source={{ uri: selectedPlaylist.imageUrl }} 
                style={styles.playlistImage}
              />
            )}
            <View style={styles.playlistDetails}>
              <Text style={styles.playlistName}>{selectedPlaylist.name}</Text>
              <Text style={styles.playlistOwner}>{selectedPlaylist.owner}</Text>
              <Text style={styles.playlistTracks}>
                {selectedPlaylist.trackCount} tracks
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={styles.removeButton}
            onPress={handleRemovePlaylist}
          >
            <FontAwesome5 name="times" size={16} color="#ef4444" />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity 
          style={styles.selectButton}
          onPress={() => setShowPlaylists(true)}
        >
          <FontAwesome5 name="plus" size={16} color="#71717a" />
          <Text style={styles.selectButtonText}>Add Spotify Playlist</Text>
        </TouchableOpacity>
      )}

      {showPlaylists && (
        <View style={styles.playlistModal}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Playlist</Text>
            <TouchableOpacity 
              onPress={() => setShowPlaylists(false)}
              style={styles.closeButton}
            >
              <FontAwesome5 name="times" size={20} color="#ffffff" />
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.searchInput}
            placeholder="Search playlists..."
            placeholderTextColor="#71717a"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#1DB954" />
              <Text style={styles.loadingText}>Loading playlists...</Text>
            </View>
          ) : error ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{error}</Text>
              <TouchableOpacity 
                style={styles.retryButton}
                onPress={loadPlaylists}
              >
                <Text style={styles.retryButtonText}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <ScrollView
              style={styles.playlistList}
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
            >
              {filteredPlaylists.map((item) => (
                <TouchableOpacity 
                  key={item.id}
                  style={styles.playlistItem}
                  onPress={() => handlePlaylistSelect(item)}
                >
                  {item.imageUrl && (
                    <Image 
                      source={{ uri: item.imageUrl }} 
                      style={styles.playlistItemImage}
                    />
                  )}
                  <View style={styles.playlistItemInfo}>
                    <Text style={styles.playlistItemName}>{item.name}</Text>
                    <Text style={styles.playlistItemOwner}>{item.owner}</Text>
                    <Text style={styles.playlistItemTracks}>
                      {item.trackCount} tracks
                    </Text>
                  </View>
                  <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ffffff',
  },
  notConnectedContainer: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  notConnectedText: {
    color: '#71717a',
    fontSize: 14,
    textAlign: 'center',
  },
  selectButton: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectButtonText: {
    color: '#71717a',
    fontSize: 16,
  },
  selectedPlaylistContainer: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectedPlaylistInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  playlistImage: {
    width: 48,
    height: 48,
    borderRadius: 6,
  },
  playlistDetails: {
    flex: 1,
  },
  playlistName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  playlistOwner: {
    color: '#71717a',
    fontSize: 14,
    marginBottom: 2,
  },
  playlistTracks: {
    color: '#71717a',
    fontSize: 12,
  },
  removeButton: {
    padding: 8,
  },
  playlistModal: {
    backgroundColor: '#18181b',
    borderRadius: 12,
    marginTop: 12,
    maxHeight: 500,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  closeButton: {
    padding: 4,
  },
  searchInput: {
    backgroundColor: '#27272a',
    borderRadius: 8,
    padding: 12,
    margin: 16,
    color: '#ffffff',
    fontSize: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#71717a',
    fontSize: 14,
  },
  errorContainer: {
    padding: 40,
    alignItems: 'center',
    gap: 12,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 14,
    textAlign: 'center',
  },
  retryButton: {
    backgroundColor: '#3b82f6',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  retryButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  playlistList: {
    height: 350,
  },
  playlistItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#27272a',
  },
  playlistItemImage: {
    width: 40,
    height: 40,
    borderRadius: 4,
    marginRight: 12,
  },
  playlistItemInfo: {
    flex: 1,
  },
  playlistItemName: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  playlistItemOwner: {
    color: '#71717a',
    fontSize: 14,
    marginBottom: 2,
  },
  playlistItemTracks: {
    color: '#71717a',
    fontSize: 12,
  },
});
