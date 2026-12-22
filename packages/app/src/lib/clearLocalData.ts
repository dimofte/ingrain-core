import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REACT_QUERY_CACHE_KEY, SEEN_QUESTS_KEY } from './storageKeys';

/**
 * Clears the learner's data on this device: the persisted query cache and the seen quests.
 * For a host app to call on sign-out. Settings are stored per user id, so they stay;
 * `useSettingsStore.reset(userId)` removes those of one user.
 */
export const clearAllLocalData = async (): Promise<void> => {
  await AsyncStorage.removeItem(REACT_QUERY_CACHE_KEY);
  if (Platform.OS === 'web') {
    window.localStorage?.removeItem(REACT_QUERY_CACHE_KEY);
    window.localStorage?.removeItem(SEEN_QUESTS_KEY);
  } else {
    await AsyncStorage.removeItem(SEEN_QUESTS_KEY);
  }
};
