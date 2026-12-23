import { configureApp, appOptions } from '@/configureApp';
import { apiFetch } from '@/lib/api/http';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { LOCAL_USER, useUserStore } from '@/stores/useUserStore';

const respond = (status: number) =>
  ({
    ok: status < 400,
    status,
    statusText: '',
    headers: new Headers(),
    text: async () => '{}',
    json: async () => ({}),
  }) as Response;

const course = { id: 'c1', title: 'Course' };

beforeEach(() => configureApp({ course }));

describe('configureApp', () => {
  it('starts with the local profile: a user at once, and no request headers of its own', async () => {
    expect(useUserStore.getState()).toMatchObject({ user: LOCAL_USER, isLoading: false });
    expect(useSettingsStore.getState().currentUserId).toBe(LOCAL_USER.id);

    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(respond(200));
    await apiFetch('/v1/me');
    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({ Accept: 'application/json' });
    fetchMock.mockRestore();
  });

  it('needs a course', () => {
    expect(appOptions().course).toBe(course);
    expect(() => configureApp({ course: { id: '', title: 'Course' } })).toThrow('course');
  });

  it('hands sign-in to the host identity', async () => {
    const onUnauthorized = jest.fn();
    const identity = {
      Gate: () => null,
      AccountCard: () => null,
      getHeaders: async () => ({ Authorization: 'Bearer t' }),
      onUnauthorized,
    };
    configureApp({ course, identity });
    expect(appOptions().identity).toBe(identity);
    expect(useUserStore.getState()).toMatchObject({ user: null, isLoading: true });

    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(respond(401));
    await expect(apiFetch('/v1/me')).rejects.toMatchObject({ status: 401 });
    expect(fetchMock.mock.calls[0][1]?.headers).toMatchObject({ Authorization: 'Bearer t' });
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
    fetchMock.mockRestore();

    useUserStore.getState().setUser({ id: 'u1' });
    expect(useSettingsStore.getState().currentUserId).toBe('u1');
    useUserStore.getState().setUser(LOCAL_USER);
  });
});
