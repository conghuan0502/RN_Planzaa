import { Text, View, Image, Pressable, ScrollView, RefreshControl, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FontAwesome5 } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, useCallback, useEffect, useRef } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { profileStyles as styles } from '../../styles/profile';

interface MenuItemProps {
  icon: string;
  title: string;
  onPress?: () => void;
  isLoading?: boolean;
  iconColor?: string;
  delay?: number;
}

const MenuItem = ({ icon, title, onPress, isLoading, iconColor = "#3b82f6", delay = 0 }: MenuItemProps) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        delay,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        delay,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 0.96,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 3,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Animated.View
      style={{
        transform: [{ scale: scaleAnim }],
        opacity: fadeAnim,
      }}
    >
      <Pressable
        style={styles.menuItem}
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={isLoading}
      >
        <View style={styles.menuItemLeft}>
          <View style={[styles.iconContainer, { backgroundColor: iconColor + '20' }]}>
            <FontAwesome5 name={icon} size={18} color={iconColor} />
          </View>
          <Text style={styles.menuItemText}>
            {isLoading ? 'Logging out...' : title}
          </Text>
        </View>
        <FontAwesome5 name="chevron-right" size={16} color="#71717a" />
      </Pressable>
    </Animated.View>
  );
};

export default function Profile() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { user, signOut, refreshUser } = useAuth();

  // Animation values
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const headerSlideAnim = useRef(new Animated.Value(-50)).current;
  const avatarScaleAnim = useRef(new Animated.Value(0)).current;
  const userInfoFadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(headerFadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(headerSlideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(avatarScaleAnim, {
        toValue: 1,
        delay: 200,
        tension: 50,
        friction: 7,
        useNativeDriver: true,
      }),
      Animated.timing(userInfoFadeAnim, {
        toValue: 1,
        delay: 300,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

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

  const handleConnectSpotify = () => {
    router.push('/(app)/spotify-connect');
  };

  const handleReceivedInvitations = () => {
    // TODO: Navigate to received invitations screen
    console.log('Received Invitations pressed');
  };

  const handleAppPermissions = () => {
    router.push('/(app)/app-permissions');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollViewContent}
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
        <Animated.View
          style={[
            styles.header,
            {
              opacity: headerFadeAnim,
              transform: [{ translateY: headerSlideAnim }],
            }
          ]}
        >
          <Text style={styles.headerTitle}>Profile</Text>
        </Animated.View>

        {/* User Info Card */}
        <Animated.View
          style={[
            styles.userCard,
            {
              opacity: userInfoFadeAnim,
              transform: [{ scale: avatarScaleAnim }],
            }
          ]}
        >
          <View style={styles.userCardContent}>
            {/* Avatar Section */}
            <View style={styles.avatarSection}>
              <View style={styles.avatarContainer}>
                <Image
                  source={{
                    uri: user?.avatar?.url || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&h=200&auto=format&fit=crop&ixlib=rb-4.0.3'
                  }}
                  style={styles.avatar}
                />
                <View style={styles.avatarGlow} />
              </View>
            </View>

            {/* User Info Grid */}
            <View style={styles.userInfoGrid}>
              {/* Name and Email */}
              <View style={styles.userInfoSection}>
                <Text style={styles.userName} numberOfLines={1} ellipsizeMode="tail">
                  {user?.name || 'User'}
                </Text>
                <Text style={styles.userEmail} numberOfLines={1} ellipsizeMode="tail">
                  {user?.email || 'user@example.com'}
                </Text>
              </View>

              {/* Stats Grid */}
              <View style={styles.statsGrid}>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{user?.createdEvents?.length || 0}</Text>
                  <Text style={styles.statLabel} numberOfLines={1}>Created</Text>
                </View>
                <View style={styles.statBox}>
                  <Text style={styles.statValue}>{user?.joinedEvents?.length || 0}</Text>
                  <Text style={styles.statLabel} numberOfLines={1}>Joined</Text>
                </View>
              </View>
            </View>
          </View>
        </Animated.View>

        {/* Manage Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Manage</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="user"
              title="Update Profile"
              onPress={handleViewProfile}
              iconColor="#3b82f6"
              delay={100}
            />
            <MenuItem
              icon="spotify"
              title="Connect Spotify"
              onPress={handleConnectSpotify}
              iconColor="#1db954"
              delay={150}
            />
            <MenuItem
              icon="inbox"
              title="Received Invitations"
              onPress={handleReceivedInvitations}
              iconColor="#f59e0b"
              delay={200}
            />
          </View>
        </View>

        {/* Settings Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <View style={styles.menuContainer}>
            <MenuItem
              icon="shield-alt"
              title="App Permissions"
              onPress={handleAppPermissions}
              iconColor="#8b5cf6"
              delay={250}
            />
            <MenuItem
              icon="sign-out-alt"
              title="Logout"
              onPress={handleLogout}
              isLoading={isLoggingOut}
              iconColor="#ef4444"
              delay={300}
            />
          </View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

