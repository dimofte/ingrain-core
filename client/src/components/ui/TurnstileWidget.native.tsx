interface TurnstileWidgetProps {
  onToken: (token: string | null) => void;
  onError?: (code: string) => void;
  testID?: string;
}

/**
 * Turnstile has no native implementation yet — it needs react-native-webview, which the
 * project does not depend on, and there is no EAS build to test it against.
 *
 * This throws rather than returning null on purpose. Returning null would ship a native
 * build whose auth screens silently send tokenless requests that GoTrue rejects with an
 * error the user cannot act on. Failing at render makes the gap impossible to miss.
 *
 * Until this is implemented, native builds must offer Google sign-in only.
 */
export function TurnstileWidget(_props: TurnstileWidgetProps): never {
  throw new Error(
    'TurnstileWidget is not implemented on native. Email auth is web-only until a ' +
      'react-native-webview implementation exists. Use Google sign-in on native.'
  );
}
