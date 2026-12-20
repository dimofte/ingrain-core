/**
 * Unit tests for the useCaptcha hook.
 *
 * The behaviour under test is what made the 2026-08-07 Turnstile outage hard to diagnose:
 * a failed challenge produced a generic "verification failed" and threw away Cloudflare's
 * error code, so the only place the real cause (600010) appeared was the browser console.
 */

import { renderHook, act } from '@testing-library/react-native';
import { useCaptcha } from '@/hooks/useCaptcha';
import '@/lib/i18n';

describe('useCaptcha', () => {
  it('starts with no token and a generic failure message', () => {
    const { result } = renderHook(() => useCaptcha());

    expect(result.current.token).toBeNull();
    expect(result.current.errorMessage()).toBe(
      'Verification failed. Reload the page and try again.'
    );
  });

  it('stores the token the widget reports', () => {
    const { result } = renderHook(() => useCaptcha());

    act(() => result.current.onToken('token-abc'));

    expect(result.current.token).toBe('token-abc');
  });

  it("puts Cloudflare's error code in the message so a failure is reportable", () => {
    const { result } = renderHook(() => useCaptcha());

    act(() => result.current.onError('600010'));

    expect(result.current.errorMessage()).toBe(
      'Verification failed (error 600010). Reload the page and try again.'
    );
  });

  it('clears a stale error code once a fresh token arrives', () => {
    const { result } = renderHook(() => useCaptcha());

    act(() => result.current.onError('600010'));
    act(() => result.current.onToken('token-after-retry'));

    expect(result.current.token).toBe('token-after-retry');
    expect(result.current.errorMessage()).toBe(
      'Verification failed. Reload the page and try again.'
    );
  });

  it('keeps reporting the code when the challenge expires without a replacement', () => {
    const { result } = renderHook(() => useCaptcha());

    act(() => result.current.onError('600010'));
    // Turnstile signals expiry with a null token; that must not be mistaken for a success
    // and clear the code.
    act(() => result.current.onToken(null));

    expect(result.current.token).toBeNull();
    expect(result.current.errorMessage()).toBe(
      'Verification failed (error 600010). Reload the page and try again.'
    );
  });
});
