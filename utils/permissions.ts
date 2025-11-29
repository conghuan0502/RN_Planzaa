import { PermissionsAndroid, Platform, Linking } from 'react-native';
import type { Permission } from 'react-native';
import * as Calendar from 'expo-calendar';
import * as Notifications from 'expo-notifications';

function isAndroid(): boolean {
  return Platform.OS === 'android';
}

function isAndroid33Plus(): boolean {
  return isAndroid() && (Platform.Version as number) >= 33;
}

function getMediaPermissionConstant(): Permission {
  return isAndroid33Plus()
    ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
    : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
}

export async function checkMediaPermission(): Promise<boolean> {
  if (!isAndroid()) return true;
  const permission = getMediaPermissionConstant();
  try {
    const result = await PermissionsAndroid.check(permission);
    console.log('Media permission check:', { permission, result });
    return result;
  } catch (error) {
    console.error('Media permission check error:', error);
    return false;
  }
}

export async function requestMediaPermission(): Promise<boolean> {
  if (!isAndroid()) return true;
  const permission = getMediaPermissionConstant();
  console.log('Requesting media permission:', permission);
  
  try {
    const status = await PermissionsAndroid.request(permission);
    console.log('Media permission request result:', status);
    
    if (status === PermissionsAndroid.RESULTS.DENIED) {
      console.log('Media permission denied by user');
      return false;
    }
    
    if (status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      console.log('Media permission permanently denied');
      return false;
    }
    
    return status === PermissionsAndroid.RESULTS.GRANTED;
  } catch (error) {
    console.error('Error requesting media permission:', error);
    return false;
  }
}

export async function checkCameraPermission(): Promise<boolean> {
  if (!isAndroid()) return true;
  try {
    return await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
  } catch {
    return false;
  }
}

export async function requestCameraPermission(): Promise<boolean> {
  if (!isAndroid()) return true;
  
  try {
    const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
    console.log('Camera permission request result:', status);
    
    if (status === PermissionsAndroid.RESULTS.DENIED) {
      console.log('Camera permission denied by user');
      return false;
    }
    
    if (status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      console.log('Camera permission permanently denied');
      return false;
    }
    
    return status === PermissionsAndroid.RESULTS.GRANTED;
  } catch (error) {
    console.error('Error requesting camera permission:', error);
    return false;
  }
}

export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // no-op
  }
}

export async function checkIfPermissionPermanentlyDenied(permission: Permission): Promise<boolean> {
  if (!isAndroid()) return false;
  
  try {
    const hasPermission = await PermissionsAndroid.check(permission);
    if (hasPermission) return false;
    
    // If permission is not granted, try to request it
    const status = await PermissionsAndroid.request(permission);
    return status === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
  } catch (error) {
    console.error('Error checking permission status:', error);
    return false;
  }
}

export async function getPermissionStatus(permission: Permission): Promise<string> {
  if (!isAndroid()) return 'granted';
  
  try {
    const hasPermission = await PermissionsAndroid.check(permission);
    if (hasPermission) return 'granted';
    
    const status = await PermissionsAndroid.request(permission);
    switch (status) {
      case PermissionsAndroid.RESULTS.GRANTED:
        return 'granted';
      case PermissionsAndroid.RESULTS.DENIED:
        return 'denied';
      case PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN:
        return 'permanently_denied';
      default:
        return 'unknown';
    }
  } catch (error) {
    console.error('Error checking permission status:', error);
    return 'error';
  }
}

export async function checkCalendarPermission(): Promise<boolean> {
  try {
    const { status } = await Calendar.getCalendarPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Calendar permission check error:', error);
    return false;
  }
}

export async function requestCalendarPermission(): Promise<boolean> {
  try {
    const { status } = await Calendar.requestCalendarPermissionsAsync();
    console.log('Calendar permission request result:', status);
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting calendar permission:', error);
    return false;
  }
}

export async function checkNotificationPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
  } catch (error) {
    console.error('Notification permission check error:', error);
    return false;
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  try {
    const { status } = await Notifications.requestPermissionsAsync();
    console.log('Notification permission request result:', status);
    return status === 'granted';
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return false;
  }
}

export interface PermissionSummary {
  cameraGranted: boolean;
  mediaGranted: boolean;
  calendarGranted: boolean;
  notificationGranted: boolean;
}

export async function getPermissionSummary(): Promise<PermissionSummary> {
  const [cameraGranted, mediaGranted, calendarGranted, notificationGranted] = await Promise.all([
    checkCameraPermission(),
    checkMediaPermission(),
    checkCalendarPermission(),
    checkNotificationPermission(),
  ]);
  return { cameraGranted, mediaGranted, calendarGranted, notificationGranted };
}


