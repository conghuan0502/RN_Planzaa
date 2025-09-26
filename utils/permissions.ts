import { PermissionsAndroid, Platform, Linking } from 'react-native';
import type { Permission } from 'react-native';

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
  const status = await PermissionsAndroid.request(permission);
  console.log('Media permission request result:', status);
  return status === PermissionsAndroid.RESULTS.GRANTED;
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
  const status = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
  return status === PermissionsAndroid.RESULTS.GRANTED;
}

export async function openAppSettings(): Promise<void> {
  try {
    await Linking.openSettings();
  } catch {
    // no-op
  }
}

export interface PermissionSummary {
  cameraGranted: boolean;
  mediaGranted: boolean;
}

export async function getPermissionSummary(): Promise<PermissionSummary> {
  const [cameraGranted, mediaGranted] = await Promise.all([
    checkCameraPermission(),
    checkMediaPermission(),
  ]);
  return { cameraGranted, mediaGranted };
}


