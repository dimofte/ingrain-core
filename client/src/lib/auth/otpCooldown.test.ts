import { evaluateCooldown, recordSend, COOLDOWN_LADDER_MS, HARD_STOP_MS } from './otpCooldown';

const NOW = 1_700_000_000_000;

describe('evaluateCooldown', () => {
  it('allows the first send when there is no prior state', () => {
    expect(evaluateCooldown(null, NOW)).toEqual({
      allowed: true,
      waitMs: 0,
      hardStopped: false,
    });
  });

  it('blocks a second send within 60s and reports the remaining wait', () => {
    const state = { attempts: 1, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 20_000)).toEqual({
      allowed: false,
      waitMs: 40_000,
      hardStopped: false,
    });
  });

  it('allows the second send once 60s has elapsed', () => {
    const state = { attempts: 1, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 60_000).allowed).toBe(true);
  });

  it('requires 5 minutes before the third send', () => {
    const state = { attempts: 2, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 60_000).allowed).toBe(false);
    expect(evaluateCooldown(state, NOW + 300_000).allowed).toBe(true);
  });

  it('requires 15 minutes before the fourth send', () => {
    const state = { attempts: 3, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + 300_000).allowed).toBe(false);
    expect(evaluateCooldown(state, NOW + 900_000).allowed).toBe(true);
  });

  it('hard stops after the fourth send for one hour', () => {
    const state = { attempts: 4, lastSentAt: NOW };
    const blocked = evaluateCooldown(state, NOW + 900_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.hardStopped).toBe(true);
  });

  it('resets to a clean slate once the hard stop window passes', () => {
    const state = { attempts: 4, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + HARD_STOP_MS)).toEqual({
      allowed: true,
      waitMs: 0,
      hardStopped: false,
    });
  });

  it('treats stale state from a previous session as a clean slate', () => {
    const state = { attempts: 2, lastSentAt: NOW };
    expect(evaluateCooldown(state, NOW + HARD_STOP_MS + 1).allowed).toBe(true);
  });

  it('exposes a three-rung ladder', () => {
    expect(COOLDOWN_LADDER_MS).toEqual([60_000, 300_000, 900_000]);
  });
});

describe('recordSend', () => {
  it('starts the ladder at one attempt', () => {
    expect(recordSend(null, NOW)).toEqual({ attempts: 1, lastSentAt: NOW });
  });

  it('increments an existing ladder', () => {
    expect(recordSend({ attempts: 2, lastSentAt: NOW - 1000 }, NOW)).toEqual({
      attempts: 3,
      lastSentAt: NOW,
    });
  });

  it('restarts the ladder when the prior state is stale', () => {
    const stale = { attempts: 3, lastSentAt: NOW - HARD_STOP_MS - 1 };
    expect(recordSend(stale, NOW)).toEqual({ attempts: 1, lastSentAt: NOW });
  });
});
