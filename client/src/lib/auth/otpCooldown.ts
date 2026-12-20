import AsyncStorage from '@react-native-async-storage/async-storage';
import { otpCooldownKey } from '@/lib/storageKeys';

/**
 * Escalating resend cooldown.
 *
 * This is a UX layer, NOT a security control — a scripted attacker ignores it entirely.
 * It exists to stop accidental hammering and to show the user a countdown instead of an
 * opaque GoTrue error. The real floor is GoTrue's `max_frequency` + Turnstile.
 */

/** Wait required before send N+1, indexed by attempts already made. */
export const COOLDOWN_LADDER_MS = [60_000, 300_000, 900_000] as const;

/** After this many sends, the address is blocked for HARD_STOP_MS. */
export const MAX_ATTEMPTS = COOLDOWN_LADDER_MS.length + 1;

/** Hard-stop duration, and the staleness window after which the ladder resets. */
export const HARD_STOP_MS = 3_600_000;

export interface CooldownState {
  /** Sends already made in the current window. */
  attempts: number;
  /** Epoch ms of the most recent send. */
  lastSentAt: number;
}

export interface CooldownDecision {
  allowed: boolean;
  /** Milliseconds remaining until allowed; 0 when allowed. */
  waitMs: number;
  /** True when the ladder is exhausted rather than merely cooling down. */
  hardStopped: boolean;
}

const ALLOWED: CooldownDecision = { allowed: true, waitMs: 0, hardStopped: false };

const isStale = (state: CooldownState, now: number): boolean =>
  now - state.lastSentAt >= HARD_STOP_MS;

export const evaluateCooldown = (state: CooldownState | null, now: number): CooldownDecision => {
  if (!state || state.attempts <= 0 || isStale(state, now)) return ALLOWED;

  if (state.attempts >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      waitMs: state.lastSentAt + HARD_STOP_MS - now,
      hardStopped: true,
    };
  }

  const required = COOLDOWN_LADDER_MS[state.attempts - 1];
  const elapsed = now - state.lastSentAt;
  if (elapsed >= required) return ALLOWED;

  return { allowed: false, waitMs: required - elapsed, hardStopped: false };
};

export const recordSend = (state: CooldownState | null, now: number): CooldownState => {
  if (!state || isStale(state, now)) return { attempts: 1, lastSentAt: now };
  return { attempts: state.attempts + 1, lastSentAt: now };
};

export const readCooldown = async (email: string): Promise<CooldownState | null> => {
  try {
    const raw = await AsyncStorage.getItem(otpCooldownKey(email));
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      typeof (parsed as CooldownState).attempts === 'number' &&
      typeof (parsed as CooldownState).lastSentAt === 'number'
    ) {
      return parsed as CooldownState;
    }
    return null;
  } catch {
    return null;
  }
};

export const writeCooldown = async (email: string, state: CooldownState): Promise<void> => {
  try {
    await AsyncStorage.setItem(otpCooldownKey(email), JSON.stringify(state));
  } catch {
    // Cooldown is best-effort UX; never block a send on storage failure.
  }
};

export const clearCooldown = async (email: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(otpCooldownKey(email));
  } catch {
    // ignore
  }
};
