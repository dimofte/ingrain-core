import { handleAuthCallback } from './callback';
import { authClient } from './authClient';
import { establishSession } from './session';

jest.mock('./authClient', () => ({
  authClient: { oneTimeToken: { verify: jest.fn() } },
  captureSessionToken: jest.requireActual('./authClient').captureSessionToken,
}));
jest.mock('./session', () => ({ establishSession: jest.fn() }));

const verify = authClient.oneTimeToken.verify as unknown as jest.Mock;
const establish = establishSession as jest.Mock;

beforeEach(() => {
  verify.mockReset();
  establish.mockReset();
});

describe('handleAuthCallback', () => {
  it('returns the error param without calling the API', async () => {
    await expect(handleAuthCallback({ provider: 'google', error: 'no_session' })).resolves.toEqual({
      type: 'error',
      message: 'no_session',
    });
    expect(verify).not.toHaveBeenCalled();
  });

  it('appends error_description', async () => {
    await expect(
      handleAuthCallback({ error: 'access_denied', error_description: 'User cancelled' })
    ).resolves.toEqual({ type: 'error', message: 'access_denied: User cancelled' });
  });

  it('requires an ott', async () => {
    await expect(handleAuthCallback({ provider: 'google' })).resolves.toEqual({
      type: 'error',
      message: 'Missing authorization code',
    });
  });

  it('rejects an unknown provider', async () => {
    await expect(handleAuthCallback({ ott: 't', provider: 'github' })).resolves.toEqual({
      type: 'error',
      message: 'Unsupported OAuth provider',
    });
    expect(verify).not.toHaveBeenCalled();
  });

  it('exchanges the ott and establishes the session', async () => {
    verify.mockResolvedValue({ data: { session: { token: 'body-token' } }, error: null });

    await expect(handleAuthCallback({ ott: 'ott-1', provider: 'Google' })).resolves.toEqual({
      type: 'redirect',
      destination: { pathname: '/(tabs)' },
    });
    expect(verify).toHaveBeenCalledWith({ token: 'ott-1' }, expect.anything());
    expect(establish).toHaveBeenCalledWith('body-token');
  });

  it('prefers the set-auth-token header over the body token', async () => {
    verify.mockImplementation(async (_body, options) => {
      options.onSuccess({
        response: new Response(null, { headers: { 'set-auth-token': 'header-token' } }),
      });
      return { data: { session: { token: 'body-token' } }, error: null };
    });

    await handleAuthCallback({ ott: 'ott-h', provider: 'google' });
    expect(establish).toHaveBeenCalledWith('header-token');
  });

  it('exchanges an ott once when two callers deliver it at the same time', async () => {
    let resolveVerify: (value: unknown) => void = () => {};
    verify.mockReturnValue(
      new Promise((resolve) => {
        resolveVerify = resolve;
      })
    );

    const first = handleAuthCallback({ ott: 'ott-twice', provider: 'google' });
    const second = handleAuthCallback({ ott: 'ott-twice', provider: 'google' });
    resolveVerify({ data: { session: { token: 't' } }, error: null });

    const expected = { type: 'redirect', destination: { pathname: '/(tabs)' } };
    await expect(first).resolves.toEqual(expected);
    await expect(second).resolves.toEqual(expected);
    expect(verify).toHaveBeenCalledTimes(1);
    expect(establish).toHaveBeenCalledTimes(1);
  });

  it('reports a rejected ott', async () => {
    verify.mockResolvedValue({ data: null, error: { status: 400, message: 'Invalid token' } });

    await expect(handleAuthCallback({ ott: 'used', provider: 'google' })).resolves.toEqual({
      type: 'error',
      message: 'Invalid token',
    });
    expect(establish).not.toHaveBeenCalled();
  });

  it('reports a session that cannot be loaded', async () => {
    verify.mockResolvedValue({ data: { session: { token: 't' } }, error: null });
    establish.mockRejectedValue(new Error('Failed to load the session.'));

    await expect(handleAuthCallback({ ott: 'ott-1', provider: 'google' })).resolves.toEqual({
      type: 'error',
      message: 'Failed to load the session.',
    });
  });
});
