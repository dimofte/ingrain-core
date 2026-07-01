import { applyRepDelta, applyStatusChange, applyRepeat } from '@/lib/utils/questCache';
import type { UserQuestView } from '@/types/quest';

const base: UserQuestView = {
  questId: 'q1',
  lessonId: 'l1',
  lessonName: 'Lesson One',
  title: 't',
  description: null,
  guidance: null,
  tips: [],
  questType: 'countable',
  targetReps: 3,
  displayOrder: 0,
  status: 'active',
  progressReps: 2,
  timesCompleted: 0,
  unlockedAt: null,
  currentAddedAt: null,
  completedAt: null,
};

describe('applyRepDelta', () => {
  it('+1 reaching target marks complete and bumps timesCompleted', () => {
    const [row] = applyRepDelta([base], 'q1', 1, '2026-06-30T00:00:00Z');
    expect(row.progressReps).toBe(3);
    expect(row.timesCompleted).toBe(1);
    expect(row.completedAt).toBe('2026-06-30T00:00:00Z');
  });
  it('+1 past target keeps timesCompleted', () => {
    const [row] = applyRepDelta(
      [{ ...base, progressReps: 3, timesCompleted: 1, completedAt: 'x' }],
      'q1',
      1,
      'now'
    );
    expect(row.progressReps).toBe(4);
    expect(row.timesCompleted).toBe(1);
  });
  it('-1 crossing below target clears completion', () => {
    const [row] = applyRepDelta(
      [{ ...base, progressReps: 3, timesCompleted: 1, completedAt: 'x' }],
      'q1',
      -1,
      'now'
    );
    expect(row.progressReps).toBe(2);
    expect(row.timesCompleted).toBe(0);
    expect(row.completedAt).toBeNull();
  });
  it('does not go below 0', () => {
    const [row] = applyRepDelta([{ ...base, progressReps: 0 }], 'q1', -1, 'now');
    expect(row.progressReps).toBe(0);
  });
  it('leaves other quests untouched', () => {
    const other = { ...base, questId: 'q2' };
    const [, row2] = applyRepDelta([base, other], 'q1', 1, 'now');
    expect(row2).toBe(other);
  });
});

describe('applyStatusChange', () => {
  it('re-activating a completed quest resets progress', () => {
    const archived = { ...base, status: 'archived' as const, progressReps: 3, completedAt: 'x' };
    const [row] = applyStatusChange([archived], 'q1', 'active', { resetIfCompleted: true });
    expect(row.status).toBe('active');
    expect(row.progressReps).toBe(0);
    expect(row.completedAt).toBeNull();
  });
  it('re-activating a partial quest resumes progress', () => {
    const paused = { ...base, status: 'available' as const, progressReps: 2, completedAt: null };
    const [row] = applyStatusChange([paused], 'q1', 'active', { resetIfCompleted: true });
    expect(row.progressReps).toBe(2);
  });
  it('pause does not reset progress', () => {
    const [row] = applyStatusChange([base], 'q1', 'available');
    expect(row.status).toBe('available');
    expect(row.progressReps).toBe(2);
  });
});

describe('applyRepeat', () => {
  it('resets progress and completion in place', () => {
    const [row] = applyRepeat([{ ...base, progressReps: 3, completedAt: 'x' }], 'q1');
    expect(row.progressReps).toBe(0);
    expect(row.completedAt).toBeNull();
  });
});
