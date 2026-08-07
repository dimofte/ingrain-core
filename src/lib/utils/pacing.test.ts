import {
  applyPacingToStructure,
  exemptTopicIds,
  isAnchorPending,
  isAtHardLimit,
  pacingForLesson,
  summarizeToday,
} from './pacing';
import type { SectionWithTopics } from '@/types/section';
import type { LessonStatus, LessonWithStatus } from '@/types/lesson';

/**
 * Fixture course, shaped so the exempt opening arc (first topic) and the topics
 * past it are both exercised:
 *
 *   S1 ─ T1.1 (exempt)  primer p11, drill d11
 *      └ T1.2           primer p12
 *   S2 ─ T2.1           primer p21
 *      └ T2.2           primer p22, drill d22
 *   S3 ─ T3.1           primer p31
 *      └ T3.2           primer p32
 */
function lesson(
  id: string,
  type: 'theory' | 'practice',
  status: LessonStatus = 'locked'
): LessonWithStatus {
  return {
    id,
    topic_id: '',
    name: id,
    lesson_type: type,
    order: 1,
    status,
    label: null,
    icon: null,
    pacing: 'none',
  };
}

function topic(id: string, lessons: LessonWithStatus[]): SectionWithTopics['topics'][number] {
  return {
    id,
    section_id: '',
    name: id,
    description: null,
    order: 1,
    created_at: '',
    status: 'locked',
    lessons: lessons.map((l) => ({ ...l, topic_id: id })),
  };
}

function buildCourse(): SectionWithTopics[] {
  const section = (id: string, topics: SectionWithTopics['topics']): SectionWithTopics => ({
    id,
    course_id: '',
    name: id,
    description: null,
    section_order: 1,
    created_at: '',
    status: 'locked',
    topics,
  });

  return [
    section('s1', [
      topic('t11', [lesson('p11', 'theory'), lesson('d11', 'practice')]),
      topic('t12', [lesson('p12', 'theory')]),
    ]),
    section('s2', [
      topic('t21', [lesson('p21', 'theory')]),
      topic('t22', [lesson('p22', 'theory'), lesson('d22', 'practice')]),
    ]),
    section('s3', [
      topic('t31', [lesson('p31', 'theory')]),
      topic('t32', [lesson('p32', 'theory')]),
    ]),
  ];
}

const COURSE = buildCourse();
const EXEMPT = exemptTopicIds(COURSE);

/** Pacing for a primer in `topicId` given the lessons completed today. */
function pacingIn(topicId: string, completedToday: string[]) {
  return pacingForLesson(
    { lesson_type: 'theory' },
    topicId,
    summarizeToday(completedToday, COURSE),
    EXEMPT
  );
}

describe('exemptTopicIds', () => {
  it('covers exactly the opening arc — the course’s first topic', () => {
    expect([...EXEMPT]).toEqual(['t11']);
  });

  it('never exceeds the course when it has fewer topics than that', () => {
    const empty: SectionWithTopics[] = [{ ...COURSE[0], topics: [] }];
    expect([...exemptTopicIds(empty)]).toEqual([]);
  });
});

describe('summarizeToday', () => {
  it('counts only non-exempt primers', () => {
    // p11 is exempt, d22 is a drill.
    expect(summarizeToday(['p11', 'p12', 'p21', 'd22', 'p22'], COURSE)).toEqual({
      primerCount: 3,
      topicIds: new Set(['t12', 't21', 't22']),
    });
  });

  it('ignores unknown lesson ids', () => {
    expect(summarizeToday(['nope'], COURSE).primerCount).toBe(0);
  });

  it('never double-counts a duplicated id', () => {
    expect(summarizeToday(['p22', 'p22'], COURSE).primerCount).toBe(1);
  });
});

describe('pacingForLesson', () => {
  it('is none on a fresh day', () => {
    expect(pacingIn('t22', [])).toBe('none');
  });

  it('soft-limits a primer in a second topic after one primer today', () => {
    expect(pacingIn('t31', ['p22'])).toBe('soft');
  });

  it('never limits a primer in a topic already opened today', () => {
    expect(pacingIn('t22', ['p22'])).toBe('none');
  });

  it('hard-limits a third topic once two are open', () => {
    expect(pacingIn('t32', ['p22', 'p31'])).toBe('hard');
  });

  it('still allows more primers in an already-open topic at the hard limit', () => {
    expect(pacingIn('t31', ['p22', 'p31'])).toBe('none');
  });

  it('never limits drills', () => {
    expect(
      pacingForLesson(
        { lesson_type: 'practice' },
        't32',
        summarizeToday(['p22', 'p31'], COURSE),
        EXEMPT
      )
    ).toBe('none');
  });

  it('never limits the opening arc, however much of it is done in a day', () => {
    expect(pacingIn('t11', ['p11'])).toBe('none');
  });

  it('leaves the day unspent after the opening arc, so the next topic is free', () => {
    // Exempt primers don't count, so the first topic past the arc is still unlimited.
    expect(pacingIn('t12', ['p11'])).toBe('none');
  });

  it('soft-limits the topic after the first one spent past the arc', () => {
    // A day that starts at the beginning: the arc is free, t12 counts, t21 is soft.
    expect(pacingIn('t21', ['p11', 'p12'])).toBe('soft');
  });

  it('hard-limits the topic after two are spent past the arc', () => {
    expect(pacingIn('t22', ['p11', 'p12', 'p21'])).toBe('hard');
  });
});

describe('isAnchorPending', () => {
  /** COURSE with `completedIds` marked complete. */
  function withCompleted(...completedIds: string[]): SectionWithTopics[] {
    const done = new Set(completedIds);
    return COURSE.map((s) => ({
      ...s,
      topics: s.topics.map((t) => ({
        ...t,
        lessons: t.lessons.map((l) => ({
          ...l,
          status: (done.has(l.id) ? 'complete' : 'locked') as LessonStatus,
        })),
      })),
    }));
  }

  it('is true while the primer’s anchor is unfinished', () => {
    // t22 = primer p22 + anchor d22; only the primer is done.
    expect(isAnchorPending(withCompleted('p22'), ['p22'])).toBe(true);
  });

  it('flips to false once that anchor is complete', () => {
    expect(isAnchorPending(withCompleted('p22', 'd22'), ['p22'])).toBe(false);
  });

  it('is false when the primer has no anchor after it', () => {
    // t21 holds a single primer.
    expect(isAnchorPending(withCompleted('p21'), ['p21'])).toBe(false);
  });

  it('ignores an anchor after an exempt primer — the arc never waits', () => {
    // t11 = p11 + d11, but t11 is the exempt opening arc.
    expect(isAnchorPending(withCompleted('p11'), ['p11'])).toBe(false);
  });

  it('is false on a day with no primer at all', () => {
    expect(isAnchorPending(withCompleted('d22'), ['d22'])).toBe(false);
  });

  it('follows the last primer of the day, not the first', () => {
    // p12 (no anchor) then p22 (anchor still open) → the later one decides.
    expect(isAnchorPending(withCompleted('p12', 'p22'), ['p12', 'p22'])).toBe(true);
  });
});

describe('isAtHardLimit', () => {
  it('flips once two distinct topics are open', () => {
    expect(isAtHardLimit(summarizeToday(['p22'], COURSE))).toBe(false);
    expect(isAtHardLimit(summarizeToday(['p22', 'p31'], COURSE))).toBe(true);
  });

  it('stays false when both primers are in one topic', () => {
    const oneTopic: SectionWithTopics[] = [
      COURSE[0],
      COURSE[1],
      {
        ...COURSE[2],
        topics: [topic('t31', [lesson('p31', 'theory'), lesson('p31b', 'theory')])],
      },
    ];
    expect(isAtHardLimit(summarizeToday(['p31', 'p31b'], oneTopic))).toBe(false);
  });
});

describe('applyPacingToStructure', () => {
  /** COURSE with `currentId` marked current and every earlier primer complete. */
  function withCurrent(currentId: string): SectionWithTopics[] {
    return COURSE.map((s) => ({
      ...s,
      topics: s.topics.map((t) => ({
        ...t,
        lessons: t.lessons.map((l) => ({
          ...l,
          status: (l.id === currentId ? 'current' : 'locked') as LessonStatus,
        })),
      })),
    }));
  }

  function pacingOf(sections: SectionWithTopics[], lessonId: string) {
    return sections
      .flatMap((s) => s.topics)
      .flatMap((t) => t.lessons)
      .find((l) => l.id === lessonId)?.pacing;
  }

  it('marks only the current lesson', () => {
    const result = applyPacingToStructure(withCurrent('p31'), ['p22']);
    expect(pacingOf(result, 'p31')).toBe('soft');
    expect(pacingOf(result, 'p32')).toBe('none');
  });

  it('marks the hard limit', () => {
    const result = applyPacingToStructure(withCurrent('p32'), ['p22', 'p31']);
    expect(pacingOf(result, 'p32')).toBe('hard');
  });

  it('returns the same array reference when nothing is limited', () => {
    const input = withCurrent('p31');
    expect(applyPacingToStructure(input, [])).toBe(input);
    // Only exempt primers today → nothing counts, nothing changes.
    expect(applyPacingToStructure(input, ['p11'])).toBe(input);
  });

  it('leaves a current drill alone even at the hard limit', () => {
    const result = applyPacingToStructure(withCurrent('d22'), ['p22', 'p31']);
    expect(pacingOf(result, 'd22')).toBe('none');
  });
});
