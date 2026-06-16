/**
 * Default (web) online-manager setup.
 *
 * On web, TanStack Query's `onlineManager` already listens to the browser's
 * `online`/`offline` events, so paused mutations resume on reconnect without any
 * extra wiring. Native platforms override this via `setupOnlineManager.native.ts`
 * (which wires `@react-native-community/netinfo`). Keeping NetInfo out of the web
 * bundle avoids pulling a native module into web builds.
 */
export function setupOnlineManager(): void {
  // no-op on web
}
