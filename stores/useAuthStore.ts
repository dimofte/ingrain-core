import { create } from 'zustand';
import type { Session, User } from '@supabase/supabase-js';

interface AuthState {
    session: Session | null;
    user: User | null;
    isLoading: boolean;
    isAuthenticated: boolean;

    // Actions
    setSession: (session: Session | null) => void;
    setUser: (user: User | null) => void;
    setLoading: (loading: boolean) => void;
    clear: () => void;
}

/**
 * Auth Store - No Immer (flat state, simple updates)
 * Per architecture docs: useAuthStore skips Immer middleware
 */
export const useAuthStore = create<AuthState>((set) => ({
    session: null,
    user: null,
    isLoading: true,
    isAuthenticated: false,

    setSession: (session) =>
        set({
            session,
            isAuthenticated: !!session,
        }),

    setUser: (user) => set({ user }),

    setLoading: (isLoading) => set({ isLoading }),

    clear: () =>
        set({
            session: null,
            user: null,
            isAuthenticated: false,
        }),
}));
