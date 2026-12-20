import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { buildOAuthStartUrl, startOAuthFlow } from './oauth';
import { handleAuthCallback } from './callback';

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));
jest.mock('expo-linking', () => ({
  createURL: jest.fn((path: string) => `eql://${path}`),
  // The real module needs Expo's native env under Jest; query parsing is all oauth.ts uses.
  parse: (url: string) => ({ queryParams: Object.fromEntries(new URL(url).searchParams) }),
}));
jest.mock('./callback', () => ({ handleAuthCallback: jest.fn() }));

const openAuthSession = WebBrowser.openAuthSessionAsync as jest.Mock;
const handleCallback = handleAuthCallback as jest.Mock;
const API_URL = process.env.EXPO_PUBLIC_API_URL;

beforeEach(() => {
  openAuthSession.mockReset();
  handleCallback.mockReset();
});

describe('buildOAuthStartUrl', () => {
  it('targets the API start route with an encoded app callback', () => {
    expect(buildOAuthStartUrl('google', 'eql://auth/callback?provider=google')).toBe(
      `${API_URL}/v1/auth/oauth/start?provider=google&redirect=eql%3A%2F%2Fauth%2Fcallback%3Fprovider%3Dgoogle`
    );
  });
});

describe('startOAuthFlow (native)', () => {
  it('opens the start URL and finishes sign-in from the returned ott', async () => {
    const callback = 'eql://auth/callback?provider=google';
    openAuthSession.mockResolvedValue({
      type: 'success',
      url: `${callback}&ott=ott-1&provider=google`,
    });
    handleCallback.mockResolvedValue({ type: 'redirect', destination: { pathname: '/(tabs)' } });

    await expect(startOAuthFlow({ provider: 'google' })).resolves.toEqual({ success: true });

    expect(Linking.createURL).toHaveBeenCalledWith('auth/callback');
    expect(openAuthSession).toHaveBeenCalledWith(buildOAuthStartUrl('google', callback), callback);
    expect(handleCallback).toHaveBeenCalledWith({
      ott: 'ott-1',
      provider: 'google',
      error: undefined,
      error_description: undefined,
    });
  });

  it('passes a server error from the callback URL through', async () => {
    openAuthSession.mockResolvedValue({
      type: 'success',
      url: 'eql://auth/callback?provider=google&error=no_session',
    });
    handleCallback.mockResolvedValue({ type: 'error', message: 'no_session' });

    await expect(startOAuthFlow({ provider: 'google' })).resolves.toEqual({
      success: false,
      error: 'no_session',
    });
  });

  it('reports a cancelled auth session', async () => {
    openAuthSession.mockResolvedValue({ type: 'cancel' });
    await expect(startOAuthFlow({ provider: 'google' })).resolves.toEqual({
      success: false,
      error: 'OAuth flow was cancelled',
    });
    expect(handleCallback).not.toHaveBeenCalled();
  });
});

describe('startOAuthFlow (web)', () => {
  const originalOS = Platform.OS;
  const originalWindow = global.window;
  const assign = jest.fn();

  beforeEach(() => {
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    Object.defineProperty(global, 'window', {
      value: { location: { origin: 'http://127.0.0.1:8081', assign } },
      configurable: true,
    });
  });

  afterEach(() => {
    Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    Object.defineProperty(global, 'window', { value: originalWindow, configurable: true });
  });

  it('navigates the page to the API start route (no fetch)', async () => {
    await expect(startOAuthFlow({ provider: 'google' })).resolves.toEqual({ success: true });

    expect(assign).toHaveBeenCalledWith(
      buildOAuthStartUrl('google', 'http://127.0.0.1:8081/auth/callback?provider=google')
    );
    expect(openAuthSession).not.toHaveBeenCalled();
  });
});
