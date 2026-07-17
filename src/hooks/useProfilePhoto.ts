import { useState } from 'react';
import { Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

/**
 * Local profile-photo state + gallery picker (permission prompt, 1:1 crop).
 * Shared by ProfileSetup / EditProfile screens so the pick flow stays consistent.
 */
export function useProfilePhoto(initialUri?: string | null) {
  const [photo, setPhoto] = useState<string | null>(initialUri ?? null);

  const pickPhoto = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Allow photo access in Settings to set a profile picture.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled) setPhoto(result.assets[0].uri);
    } catch (e) {
      Alert.alert('Could not open photos', e instanceof Error ? e.message : String(e));
    }
  };

  return { photo, setPhoto, pickPhoto };
}
