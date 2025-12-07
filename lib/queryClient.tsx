import React from 'react';
import { QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            staleTime: Infinity, // Offline-first: cache data indefinitely by default
            gcTime: 1000 * 60 * 60 * 24, // 24 hours garbage collection
            retry: 2,
        },
    },
});

export const resetContentCache = async () => {
    await queryClient.invalidateQueries({
        predicate: (query) =>
            query.queryKey[0] === 'lessons' || query.queryKey[0] === 'courses',
    });
    if (__DEV__) {
        console.log('Content cache invalidated');
    }
};

const persister = createAsyncStoragePersister({
    storage: AsyncStorage,
    throttleTime: 3000,
});

interface Props {
    children: React.ReactNode;
}

export const AppQueryProvider = ({ children }: Props) => {
    return (
        <PersistQueryClientProvider
            client={queryClient}
            persistOptions={{ persister }}
            onSuccess={() => {
                if (__DEV__) {
                    console.log('Query cache restored successfully');
                }
            }}
        >
            {children}
        </PersistQueryClientProvider>
    );
};
