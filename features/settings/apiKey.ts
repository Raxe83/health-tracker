import * as SecureStore from 'expo-secure-store';

const KEY_NAME = 'gemini_api_key';

/** Der API-Key liegt verschlüsselt im Keystore des Handys, nie in der Datenbank oder im Export. */
export const getApiKey = (): Promise<string | null> => SecureStore.getItemAsync(KEY_NAME);

export const saveApiKey = (key: string): Promise<void> => SecureStore.setItemAsync(KEY_NAME, key.replace(/\s+/g, ''));

export const clearApiKey = (): Promise<void> => SecureStore.deleteItemAsync(KEY_NAME);
