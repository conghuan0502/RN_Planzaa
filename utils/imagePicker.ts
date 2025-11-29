import { launchImageLibrary, launchCamera, ImagePickerResponse, Asset, ImageLibraryOptions, CameraOptions } from 'react-native-image-picker';
import { Platform } from 'react-native';

export const pickImage = async (options: Partial<ImageLibraryOptions> = {}): Promise<Asset | null> => {
  const defaultOptions: ImageLibraryOptions = {
    mediaType: 'photo',
  };

  const finalOptions = { ...defaultOptions, ...options };

  try {
    const result: ImagePickerResponse = await launchImageLibrary(finalOptions);
    console.log('ImagePicker result - Assets count:', result.assets?.length || 0, 'Did cancel:', result.didCancel);

    if (result.didCancel) {
      return null;
    }

    if (result.errorCode) {
      // Try fallback with even simpler options
      console.log('Trying fallback with minimal options...');
      const fallbackResult = await launchImageLibrary({ mediaType: 'photo' });

      if (fallbackResult.didCancel) {
        return null;
      }

      if (fallbackResult.errorCode) {
        throw new Error(fallbackResult.errorMessage || fallbackResult.errorCode);
      }

      if (fallbackResult.assets && fallbackResult.assets.length > 0) {
        return fallbackResult.assets[0];
      }

      return null;
    }

    if (result.assets && result.assets.length > 0) {
      return result.assets[0];
    }

    return null;
  } catch (error: any) {
    console.error('ImagePicker error details:', error);
    throw new Error(`Failed to pick image: ${error.message}`);
  }
};

export const pickMultipleImages = async (options: Partial<ImageLibraryOptions> = {}): Promise<Asset[]> => {
  const defaultOptions: ImageLibraryOptions = {
    mediaType: 'photo',
    selectionLimit: 10,
  };

  const finalOptions = { ...defaultOptions, ...options };

  try {
    const result: ImagePickerResponse = await launchImageLibrary(finalOptions);
    console.log('📸 ImagePicker result - Assets count:', result.assets?.length || 0, 'Did cancel:', result.didCancel);

    if (result.didCancel) {
      return [];
    }

    if (result.errorCode) {
      throw new Error(result.errorMessage || result.errorCode);
    }

    if (result.assets && result.assets.length > 0) {
      console.log('📸 Picked', result.assets.length, 'images');
      return result.assets;
    }

    return [];
  } catch (error: any) {
    console.error('ImagePicker error details:', error);
    throw new Error(`Failed to pick images: ${error.message}`);
  }
};

export const takePhoto = async (options: Partial<CameraOptions> = {}): Promise<Asset | null> => {
  const defaultOptions: CameraOptions = {
    mediaType: 'photo',
  };

  const finalOptions = { ...defaultOptions, ...options };

  try {
    const result: ImagePickerResponse = await launchCamera(finalOptions);
    
    if (result.didCancel) {
      return null;
    }
    
    if (result.errorCode) {
      throw new Error(result.errorMessage || result.errorCode);
    }
    
    if (result.assets && result.assets.length > 0) {
      return result.assets[0];
    }
    
    return null;
  } catch (error: any) {
    throw new Error(`Failed to take photo: ${error.message}`);
  }
};
