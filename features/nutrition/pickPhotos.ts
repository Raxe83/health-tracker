import * as ImagePicker from 'expo-image-picker';

import type { PhotoInput } from './aiMeal';

export type PickResult = { photos: PhotoInput[] } | { error: string } | null;

/** Foto aufnehmen oder aus der Galerie wählen (dort mehrere). Null heißt abgebrochen. */
export async function pickPhotos(source: 'camera' | 'library', limit = 4): Promise<PickResult> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return { error: 'Ohne Zugriff kann die App kein Foto verwenden.' };
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ['images'], quality: 0.6, base64: true, allowsMultipleSelection: source === 'library', selectionLimit: limit,
  };
  const result =
    source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled) return null;
  const photos = result.assets
    .filter((a) => a.base64)
    .map((a) => ({ base64: a.base64 as string, mimeType: a.mimeType ?? 'image/jpeg' }));
  return photos.length > 0 ? { photos } : null;
}
