import { QueryClient } from '@tanstack/react-query';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            // Lesson content is static, cache indefinitely
            staleTime: Infinity,
            gcTime: 1000 * 60 * 60 * 24, // 24 hours
            retry: 2,
            refetchOnWindowFocus: false,
        },
    },
});

// SSR-safe storage for web
const webStorage = {
    getItem: async (key: string): Promise<string | null> => {
        if (typeof window === 'undefined') return null;
        return localStorage.getItem(key);
    },
    setItem: async (key: string, value: string): Promise<void> => {
        if (typeof window === 'undefined') return;
        localStorage.setItem(key, value);
    },
    removeItem: async (key: string): Promise<void> => {
        if (typeof window === 'undefined') return;
        localStorage.removeItem(key);
    },
};

// Create persister only on client side
const createPersister = (): ReturnType<typeof createAsyncStoragePersister> | null => {
    // Skip during SSR
    if (typeof window === 'undefined') {
        return null;
    }

    const storage = Platform.OS === 'web' ? webStorage : AsyncStorage;

    return createAsyncStoragePersister({
        storage: storage as typeof AsyncStorage,
        key: 'REACT_QUERY_OFFLINE_CACHE',
    });
};

export const asyncStoragePersister = createPersister();
