import { useEffect, useRef } from 'react';
import { YStack } from 'tamagui';
import { features } from '@/lib/config/features';

interface TurnstileWidgetProps {
  /** Called with a token on success, or null when the challenge expires or errors. */
  onToken: (token: string | null) => void;
  /**
   * Called with Turnstile's error code when the challenge fails (e.g. '600010'), or with a
   * local code when the widget itself could not start. Worth surfacing to the user: without
   * it every failure looks identical and the only way to tell them apart is the console.
   */
  onError?: (code: string) => void;
  testID?: string;
}

interface TurnstileApi {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': (code: string) => void;
      theme: 'dark' | 'light' | 'auto';
      retry: 'auto' | 'never';
      'refresh-expired': 'auto' | 'manual' | 'never';
    }
  ) => string;
  remove: (id: string) => void;
}

const SCRIPT_ID = 'cf-turnstile-script';
const ONLOAD_CALLBACK = 'onEqlTurnstileReady';
const SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit' +
  `&onload=${ONLOAD_CALLBACK}`;

const getTurnstile = (): TurnstileApi | undefined =>
  (window as unknown as { turnstile?: TurnstileApi }).turnstile;

/**
 * Shared across every mount: the script is a singleton, so concurrent widgets must not each
 * append their own copy.
 */
let apiReady: Promise<void> | undefined;

/**
 * Resolves once `window.turnstile` is actually usable.
 *
 * It deliberately does NOT key off the script tag's `load` event. That event fires before
 * Cloudflare has finished installing `window.turnstile`, so a `load`-based wait can wake up
 * to an undefined API — and the old code then returned silently, leaving no widget, no
 * token and no error. `?onload=` is Cloudflare's documented signal for explicit rendering
 * and fires at the right moment.
 */
const loadScript = (): Promise<void> => {
  if (apiReady) return apiReady;

  apiReady = new Promise<void>((resolve, reject) => {
    if (getTurnstile()) {
      resolve();
      return;
    }

    // Cloudflare looks this global up by name at ready-time, so assigning it before the
    // script is appended (or re-assigning it for an already-present tag) both work.
    (window as unknown as Record<string, () => void>)[ONLOAD_CALLBACK] = () => resolve();

    if (document.getElementById(SCRIPT_ID)) return;

    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onerror = () => {
      // Clear the cache so a later mount can retry rather than inheriting the rejection.
      apiReady = undefined;
      reject(new Error('Failed to load Turnstile'));
    };
    document.head.appendChild(script);
  });

  return apiReady;
};

/**
 * Cloudflare Turnstile challenge.
 *
 * Turnstile needs a real DOM node. Rather than putting a raw <div> in JSX (forbidden by the
 * cross-platform rule), it mounts into a Tamagui YStack via ref — react-native-web renders
 * that as a div, so the third-party script gets its node without a DOM element appearing in
 * app markup.
 *
 * With no sitekey configured this renders nothing and immediately emits 'dev-bypass'. See
 * `features.turnstileSiteKey` for why that is safe locally and dangerous in production.
 */
export function TurnstileWidget({
  onToken,
  onError,
  testID = 'turnstile-widget',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  useEffect(() => {
    if (!features.turnstileSiteKey) {
      onTokenRef.current('dev-bypass');
      return;
    }

    let widgetId: string | undefined;
    let cancelled = false;

    const fail = (code: string) => {
      if (cancelled) return;
      onTokenRef.current(null);
      onErrorRef.current?.(code);
    };

    loadScript()
      .then(() => {
        if (cancelled || !containerRef.current) return;
        const turnstile = getTurnstile();
        if (!turnstile) {
          // Unreachable via ?onload=, which fires only once the API exists. Reported rather
          // than ignored so this can never regress back to a silent no-op.
          fail('api-unavailable');
          return;
        }
        widgetId = turnstile.render(containerRef.current, {
          sitekey: features.turnstileSiteKey,
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': (code) => fail(code),
          theme: 'light',
          // Recovery is Turnstile's job, not ours: it retries transient failures and swaps
          // in a fresh token when one expires. Calling reset() ourselves on top of this
          // would race its retry loop and can hammer Cloudflare on a permanent error.
          retry: 'auto',
          'refresh-expired': 'auto',
        });
      })
      .catch(() => fail('script-load-failed'));

    return () => {
      cancelled = true;
      const turnstile = getTurnstile();
      if (widgetId && turnstile) turnstile.remove(widgetId);
    };
  }, []);

  if (!features.turnstileSiteKey) return null;

  return (
    <YStack ref={containerRef as never} alignItems="center" testID={testID} data-testid={testID} />
  );
}
