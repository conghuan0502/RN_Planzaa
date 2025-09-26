import { StyleSheet, Text, View, Image, Pressable, ScrollView, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { SpotifyLoginButton } from '../../components/SpotifyLoginButton';

interface MenuItemProps {
  icon: string;
  title: string;
  onPress?: () => void;
  isLoading?: boolean;
}

const MenuItem = ({ icon, title, onPress, isLoading }: MenuItemProps) => (
  <Pressable 
    style={styles.menuItem} 
    onPress={onPress}
    disabled={isLoading}
  >
    <View style={styles.menuItemLeft}>
      <FontAwesome5 name={icon} size={20} color="#ffffff" />
      <Text style={styles.menuItemText}>
        {isLoading ? 'Logging out...' : title}
      </Text>
    </View>
    <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
  </Pressable>
);

export default function Profile() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { user, signOut, refreshUser } = useAuth();

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await signOut();
      // The RootNavigator will automatically switch to AuthStack when user is null
      // No need to manually navigate
    } catch (error) {
      console.error('Logout error:', error);
      // TODO: Show error message to user
    } finally {
      setIsLoggingOut(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      // Refresh user profile data using AuthContext
      await refreshUser();
      console.log('Profile refreshed successfully');
    } catch (error) {
      console.error('Failed to refresh profile:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshUser]);

  const handleViewProfile = () => {
    router.push('/(app)/profile-update');
  };

  const handleSentInvitations = () => {
    // TODO: Navigate to sent invitations screen
    console.log('Sent Invitations pressed');
  };

  const handleReceivedInvitations = () => {
    // TODO: Navigate to received invitations screen
    console.log('Received Invitations pressed');
  };

  const handleSettings = () => {
    // TODO: Navigate to settings screen
    console.log('Settings pressed');
  };

  const handleRefreshProfile = async () => {
    try {
      setIsRefreshing(true);
      await refreshUser();
      console.log('Profile refreshed manually');
    } catch (error) {
      console.error('Failed to refresh profile:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            tintColor="#ffffff"
            colors={["#ffffff"]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable style={styles.backButton}>
            <FontAwesome5 name="arrow-left" size={20} color="#ffffff" />
          </Pressable>
          <Text style={styles.headerTitle}>Profile</Text>
          <View style={styles.placeholder} />
        </View>

        {/* User Info */}
        <View style={styles.userSection}>
          <View style={styles.avatarContainer}>
            <Image
              source={{ 
                uri: user?.avatar?.url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&h=200&auto=format&fit=crop&ixlib=rb-4.0.3' 
              }}
              style={styles.avatar}
            />
          </View>
          <Text style={styles.userName}>{user?.name || 'User'}</Text>
          <Text style={styles.userEmail}>{user?.email || 'user@example.com'}</Text>
          {user?.createdEvents && (
            <Text style={styles.userStats}>
              Created {user.createdEvents.length} events
            </Text>
          )}
          {user?.joinedEvents && (
            <Text style={styles.userStats}>
              Joined {user.joinedEvents.length} events
            </Text>
          )}
        </View>

        {/* Manage Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Manage</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="user"
              title="View Profile"
              onPress={handleViewProfile}
            />
            <MenuItem
              icon="paper-plane"
              title="Sent Invitations"
              onPress={handleSentInvitations}
            />
            <MenuItem
              icon="inbox"
              title="Received Invitations"
              onPress={handleReceivedInvitations}
            />
          </View>
        </View>

        {/* Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="sync"
              title="Refresh Profile"
              onPress={handleRefreshProfile}
              isLoading={isRefreshing}
            />
            <MenuItem
              icon="cog"
              title="Settings"
              onPress={handleSettings}
            />
            <MenuItem
              icon="sign-out-alt"
              title="Logout"
              onPress={handleLogout}
              isLoading={isLoggingOut}
            />
          </View>
        </View>

        {/* Spotify Integration Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Music Integration</Text>
          <View style={styles.spotifyContainer}>
            <SpotifyLoginButton
              onSuccess={() => {
                console.log('Spotify connected successfully!');
                // You can add a toast notification here
              }}
              onError={(error) => {
                console.error('Spotify connection error:', error);
                // You can add a toast notification here
              }}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#18181b',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  placeholder: {
    width: 40,
  },
  userSection: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  avatarContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    marginBottom: 16,
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  userName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#71717a',
  },
  userStats: {
    fontSize: 14,
    color: '#71717a',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  menuContainer: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#3f3f46',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  menuItemText: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '500',
  },
  spotifyContainer: {
    backgroundColor: '#27272a',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
}); 