import { create } from 'zustand';

/** The signed-in user, as returned by the API's Better Auth session. */
export interface AuthUser {
  id: string;
  email: string;
  name: string | null;
}

interface AuthState {
  /** Bearer token for the API. */
  token: string | null;
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;

  // Actions
  setAuth: (token: string, user: AuthUser) => void;
  setLoading: (loading: boolean) => void;
  clear: () => void;
}

/**
 * Auth Store - No Immer (flat state, simple updates)
 * Per architecture docs: useAuthStore skips Immer middleware
 */
export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  user: null,
  isLoading: true,
  isAuthenticated: false,

  setAuth: (token, user) => set({ token, user, isAuthenticated: true }),

  setLoading: (isLoading) => set({ isLoading }),

  clear: () =>
    set({
      token: null,
      user: null,
      isAuthenticated: false,
    }),
}));
