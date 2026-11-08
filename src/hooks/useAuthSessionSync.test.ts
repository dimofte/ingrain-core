import { renderHook, waitFor } from '@testing-library/react-native';
import { useAuthSessionSync } from './useAuthSessionSync';
import { authClient } from '@/lib/auth/authClient';
import {
  clearAuthStorage,
  getAuthToken,
  getStoredUser,
  setAuthToken,
  setStoredUser,
} from '@/lib/authStorage';
import { useAuthStore, type AuthUser } from '@/stores/useAuthStore';
import { useSettingsStore } from '@/stores/useSettingsStore';

jest.mock('@/lib/auth/authClient', () => ({
  authClient: { getSession: jest.fn() },
  captureSessionToken: () => ({ onSuccess: () => {}, token: null }),
}));
// The real logout pulls in the query client and the data layer; this hook only registers it.
jest.mock('@/lib/auth/logout', () => ({ logout: jest.fn() }));

const getSession = authClient.getSession as unknown as jest.Mock;

const USER: AuthUser = { id: 'user-1', email: 'a@example.com', name: 'Ann' };

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeEach(async () => {
  getSession.mockReset();
  await clearAuthStorage();
  useAuthStore.setState({ token: null, user: null, isLoading: true, isAuthenticated: false });
});

describe('useAuthSessionSync', () => {
  it('restores the stored session before get-session settles', async () => {
    await setAuthToken('tok');
    await setStoredUser(USER);
    const pending = deferred<unknown>();
    getSession.mockReturnValue(pending.promise);

    renderHook(() => useAuthSessionSync());

    await waitFor(() => expect(useAuthStore.getState().isLoading).toBe(false));
    expect(useAuthStore.getState()).toMatchObject({
      isAuthenticated: true,
      token: 'tok',
      user: USER,
    });
    expect(useSettingsStore.getState().currentUserId).toBe(USER.id);
    expect(getSession).toHaveBeenCalledTimes(1);

    pending.resolve({
      data: { session: { token: 'tok' }, user: { ...USER, name: 'Ann B', image: null } },
      error: null,
    });
    await waitFor(() => expect(useAuthStore.getState().user?.name).toBe('Ann B'));
    expect(await getStoredUser()).toEqual({ ...USER, name: 'Ann B' });
  });

  it('signs out locally when get-session answers 401', async () => {
    await setAuthToken('tok');
    await setStoredUser(USER);
    getSession.mockResolvedValue({ data: null, error: { status: 401, message: 'Unauthorized' } });

    renderHook(() => useAuthSessionSync());

    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(false));
    expect(useAuthStore.getState()).toMatchObject({ token: null, user: null, isLoading: false });
    await waitFor(async () => expect(await getAuthToken()).toBeNull());
    expect(await getStoredUser()).toBeNull();
  });

  it('signs out locally when get-session finds no session', async () => {
    await setAuthToken('tok');
    await setStoredUser(USER);
    getSession.mockResolvedValue({ data: null, error: null });

    renderHook(() => useAuthSessionSync());

    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(false));
    await waitFor(async () => expect(await getAuthToken()).toBeNull());
  });

  it('stays signed in when get-session fails on the network', async () => {
    await setAuthToken('tok');
    await setStoredUser(USER);
    getSession.mockRejectedValue(new TypeError('Network request failed'));

    renderHook(() => useAuthSessionSync());

    await waitFor(() => expect(getSession).toHaveBeenCalled());
    // Let the rejection propagate through the hook.
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(useAuthStore.getState()).toMatchObject({
      isAuthenticated: true,
      isLoading: false,
      user: USER,
    });
    expect(await getAuthToken()).toBe('tok');
    expect(await getStoredUser()).toEqual(USER);
  });

  it('stays signed in when get-session answers a server error', async () => {
    await setAuthToken('tok');
    await setStoredUser(USER);
    getSession.mockResolvedValue({ data: null, error: { status: 503, message: 'down' } });

    renderHook(() => useAuthSessionSync());

    await waitFor(() => expect(getSession).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
    expect(await getAuthToken()).toBe('tok');
  });

  it('is signed out without a request when no token is stored', async () => {
    renderHook(() => useAuthSessionSync());

    await waitFor(() => expect(useAuthStore.getState().isLoading).toBe(false));
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(getSession).not.toHaveBeenCalled();
  });

  it('waits for get-session when a token has no stored user', async () => {
    await setAuthToken('tok');
    const pending = deferred<unknown>();
    getSession.mockReturnValue(pending.promise);

    renderHook(() => useAuthSessionSync());

    await waitFor(() => expect(getSession).toHaveBeenCalled());
    expect(useAuthStore.getState().isLoading).toBe(true);

    pending.resolve({ data: { session: { token: 'tok' }, user: USER }, error: null });

    await waitFor(() => expect(useAuthStore.getState().isLoading).toBe(false));
    expect(useAuthStore.getState()).toMatchObject({ isAuthenticated: true, user: USER });
    expect(await getStoredUser()).toEqual(USER);
  });

  it('does not re-authenticate when the user logged out while get-session was in flight', async () => {
    await setAuthToken('tok');
    await setStoredUser(USER);
    const pending = deferred<unknown>();
    getSession.mockReturnValue(pending.promise);

    renderHook(() => useAuthSessionSync());
    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(true));

    // Logout path: storage and store cleared before the response arrives.
    await clearAuthStorage();
    useAuthStore.getState().clear();
    pending.resolve({ data: { session: { token: 'tok' }, user: USER }, error: null });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(await getAuthToken()).toBeNull();
    expect(await getStoredUser()).toBeNull();
  });

  it('does not sign out a newer session when the old token gets a late 401', async () => {
    await setAuthToken('old');
    await setStoredUser(USER);
    const pending = deferred<unknown>();
    getSession.mockReturnValue(pending.promise);

    renderHook(() => useAuthSessionSync());
    await waitFor(() => expect(useAuthStore.getState().isAuthenticated).toBe(true));

    // A new sign-in replaced the token while the check for 'old' was in flight.
    await setAuthToken('new');
    pending.resolve({ data: null, error: { status: 401, message: 'Unauthorized' } });
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(await getAuthToken()).toBe('new');
    expect(useAuthStore.getState().isAuthenticated).toBe(true);
  });
});
