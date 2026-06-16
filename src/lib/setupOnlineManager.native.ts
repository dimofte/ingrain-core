import { onlineManager } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';

/**
 * Native online-manager setup.
 *
 * React Native has no browser online/offline events, so we feed connectivity
 * state from NetInfo into TanStack Query's `onlineManager`. This is what lets a
 * completion mutation that was paused while offline resume automatically when the
 * device reconnects (Offline-First Architecture, Constitution Principle III).
 */
export function setupOnlineManager(): void {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => {
      setOnline(state.isConnected ?? false);
    })
  );
}
