import AsyncStorage from '@react-native-async-storage/async-storage';
import { StorageAdapter } from '../../shared';

// Mobile storage adapter using AsyncStorage
export const mobileStorage: StorageAdapter = {
  getItem: (key: string) => AsyncStorage.getItem(key),
  setItem: (key: string, value: string) => AsyncStorage.setItem(key, value),
  removeItem: (key: string) => AsyncStorage.removeItem(key),
};
