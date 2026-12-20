import { establishSession } from './session';
import { authClient } from './authClient';
import { clearAuthStorage, getAuthToken, getStoredUser, setAuthToken } from '@/lib/authStorage';
import { useAuthStore } from '@/stores/useAuthStore';

jest.mock('./authClient', () => ({
  authClient: { getSession: jest.fn() },
}));

const getSession = authClient.getSession as unknown as jest.Mock;
const USER = { id: 'user-2', email: 'b@example.com', name: '' };

beforeEach(async () => {
  getSession.mockReset();
  await clearAuthStorage();
  useAuthStore.setState({ token: null, user: null, isLoading: false, isAuthenticated: false });
});

describe('establishSession', () => {
  it('uses the fresh sign-in token, not a stale one left in storage', async () => {
    await setAuthToken('stale');
    getSession.mockResolvedValue({
      data: { session: { token: 'fresh' }, user: USER },
      error: null,
    });

    await expect(establishSession('fresh')).resolves.toEqual({ ...USER, name: null });

    expect(getSession).toHaveBeenCalledWith({
      fetchOptions: { auth: { type: 'Bearer', token: 'fresh' } },
    });
    expect(await getAuthToken()).toBe('fresh');
    expect(await getStoredUser()).toEqual({ ...USER, name: null });
    expect(useAuthStore.getState()).toMatchObject({ token: 'fresh', isAuthenticated: true });
  });

  it('throws without a token and leaves storage alone', async () => {
    await setAuthToken('stale');
    await expect(establishSession(undefined)).rejects.toThrow('No session token');
    expect(getSession).not.toHaveBeenCalled();
  });

  it('throws when the session cannot be loaded', async () => {
    getSession.mockResolvedValue({ data: null, error: null });
    await expect(establishSession('fresh')).rejects.toThrow('Failed to load the session.');
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
  });
});
