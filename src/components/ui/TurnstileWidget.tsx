import { useEffect, useRef } from 'react';
import { YStack } from 'tamagui';
import { features } from '@/lib/config/features';

interface TurnstileWidgetProps {
  /** Called with a token on success, or null when the challenge expires or errors. */
  onToken: (token: string | null) => void;
  testID?: string;
}

interface TurnstileApi {
  render: (
    el: HTMLElement,
    opts: {
      sitekey: string;
      callback: (token: string) => void;
      'expired-callback': () => void;
      'error-callback': () => void;
      theme: 'dark' | 'light' | 'auto';
    }
  ) => string;
  remove: (id: string) => void;
}

const SCRIPT_ID = 'cf-turnstile-script';
const SCRIPT_SRC = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

const getTurnstile = (): TurnstileApi | undefined =>
  (window as unknown as { turnstile?: TurnstileApi }).turnstile;

const loadScript = (): Promise<void> =>
  new Promise((resolve, reject) => {
    const existing = document.getElementById(SCRIPT_ID);
    if (existing) {
      if (getTurnstile()) resolve();
      else existing.addEventListener('load', () => resolve());
      return;
    }
    const script = document.createElement('script');
    script.id = SCRIPT_ID;
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Turnstile'));
    document.head.appendChild(script);
  });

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
export function TurnstileWidget({ onToken, testID = 'turnstile-widget' }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLElement | null>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!features.turnstileSiteKey) {
      onTokenRef.current('dev-bypass');
      return;
    }

    let widgetId: string | undefined;
    let cancelled = false;

    loadScript()
      .then(() => {
        const turnstile = getTurnstile();
        if (cancelled || !turnstile || !containerRef.current) return;
        widgetId = turnstile.render(containerRef.current, {
          sitekey: features.turnstileSiteKey,
          callback: (token) => onTokenRef.current(token),
          'expired-callback': () => onTokenRef.current(null),
          'error-callback': () => onTokenRef.current(null),
          theme: 'light',
        });
      })
      .catch(() => {
        if (!cancelled) onTokenRef.current(null);
      });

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
