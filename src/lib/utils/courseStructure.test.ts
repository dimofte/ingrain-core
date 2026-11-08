import {
  advanceCourseStructureForCompletion,
  computeCourseStructureStatuses,
} from '@/lib/utils/courseStructure';
import type { SectionWithTopics } from '@/types/section';

/**
 * Build a course structure fixture:
 *   Section 1 (s1)
 *     Topic 1 (t1): lesson l1, l2
 *     Topic 2 (t2): lesson l3
 *   Section 2 (s2)
 *     Topic 3 (t3): lesson l4
 *
 * Input statuses are intentionally arbitrary — advanceCourseStructureForCompletion
 * recomputes them from the next-lesson position, so only the hierarchy/order matters.
 */
function buildStructure(): SectionWithTopics[] {
  const lesson = (id: string, topicId: string, order: number) => ({
    id,
    topic_id: topicId,
    name: id,
    lesson_type: 'theory' as const,
    order,
    status: 'locked' as const,
    label: null,
    icon: null,
    pacing: 'none' as const,
  });

  return [
    {
      id: 's1',
      course_id: 'c1',
      name: 'Section 1',
      description: null,
      section_order: 1,
      created_at: null,
      status: 'current',
      topics: [
        {
          id: 't1',
          section_id: 's1',
          name: 'Topic 1',
          description: null,
          order: 1,
          created_at: null,
          status: 'active',
          lessons: [lesson('l1', 't1', 1), lesson('l2', 't1', 2)],
        },
        {
          id: 't2',
          section_id: 's1',
          name: 'Topic 2',
          description: null,
          order: 2,
          created_at: null,
          status: 'locked',
          lessons: [lesson('l3', 't2', 1)],
        },
      ],
    },
    {
      id: 's2',
      course_id: 'c1',
      name: 'Section 2',
      description: null,
      section_order: 2,
      created_at: null,
      status: 'locked',
      topics: [
        {
          id: 't3',
          section_id: 's2',
          name: 'Topic 3',
          description: null,
          order: 1,
          created_at: null,
          status: 'locked',
          lessons: [lesson('l4', 't3', 1)],
        },
      ],
    },
  ];
}

/** Flatten to a { id -> status } map for easy assertions. */
function lessonStatuses(sections: SectionWithTopics[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of sections) {
    for (const t of s.topics) {
      for (const l of t.lessons) {
        out[l.id] = l.status;
      }
    }
  }
  return out;
}

function topicStatuses(sections: SectionWithTopics[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of sections) {
    for (const t of s.topics) {
      out[t.id] = t.status;
    }
  }
  return out;
}

function sectionStatuses(sections: SectionWithTopics[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of sections) {
    out[s.id] = s.status;
  }
  return out;
}

describe('advanceCourseStructureForCompletion', () => {
  it('advances to the next lesson within the same topic', () => {
    const result = advanceCourseStructureForCompletion(buildStructure(), 'l1');
    expect(lessonStatuses(result)).toEqual({
      l1: 'complete',
      l2: 'current',
      l3: 'locked',
      l4: 'locked',
    });
    expect(topicStatuses(result)).toEqual({ t1: 'active', t2: 'locked', t3: 'locked' });
    expect(sectionStatuses(result)).toEqual({ s1: 'current', s2: 'locked' });
  });

  it('advances across topics when the last lesson of a topic is completed', () => {
    const result = advanceCourseStructureForCompletion(buildStructure(), 'l2');
    expect(lessonStatuses(result)).toEqual({
      l1: 'complete',
      l2: 'complete',
      l3: 'current',
      l4: 'locked',
    });
    // Topic 1 fully done -> completed; Topic 2 now active.
    expect(topicStatuses(result)).toEqual({ t1: 'completed', t2: 'active', t3: 'locked' });
    expect(sectionStatuses(result)).toEqual({ s1: 'current', s2: 'locked' });
  });

  it('advances across sections when the last lesson of a section is completed', () => {
    const result = advanceCourseStructureForCompletion(buildStructure(), 'l3');
    expect(lessonStatuses(result)).toEqual({
      l1: 'complete',
      l2: 'complete',
      l3: 'complete',
      l4: 'current',
    });
    expect(topicStatuses(result)).toEqual({ t1: 'completed', t2: 'completed', t3: 'active' });
    expect(sectionStatuses(result)).toEqual({ s1: 'complete', s2: 'current' });
  });

  it('marks the whole course complete when the final lesson is completed', () => {
    const result = advanceCourseStructureForCompletion(buildStructure(), 'l4');
    expect(lessonStatuses(result)).toEqual({
      l1: 'complete',
      l2: 'complete',
      l3: 'complete',
      l4: 'complete',
    });
    expect(topicStatuses(result)).toEqual({ t1: 'completed', t2: 'completed', t3: 'completed' });
    expect(sectionStatuses(result)).toEqual({ s1: 'complete', s2: 'complete' });
  });

  it('returns the structure unchanged when the lesson id is not found', () => {
    const input = buildStructure();
    const result = advanceCourseStructureForCompletion(input, 'does-not-exist');
    expect(lessonStatuses(result)).toEqual(lessonStatuses(input));
  });
});

describe('advanceCourseStructureForCompletion replay', () => {
  it('returns the same object when the lesson is already complete (pointer at l4)', () => {
    const advanced = advanceCourseStructureForCompletion(buildStructure(), 'l3');
    expect(lessonStatuses(advanced).l4).toBe('current');
    const replay = advanceCourseStructureForCompletion(advanced, 'l1');
    expect(replay).toBe(advanced);
  });

  it('keeps a completed course complete on replay', () => {
    const done = advanceCourseStructureForCompletion(buildStructure(), 'l4');
    const replay = advanceCourseStructureForCompletion(done, 'l2');
    expect(replay).toBe(done);
    expect(sectionStatuses(replay)).toEqual({ s1: 'complete', s2: 'complete' });
  });
});

describe('lesson display metadata threading', () => {
  const sections = [
    {
      id: 's1',
      course_id: 'c1',
      name: 'S1',
      description: null,
      section_order: 1,
      created_at: null,
    },
  ];
  const topics = [
    { id: 't1', section_id: 's1', name: 'T1', description: null, order: 1, created_at: null },
  ];
  const lessons = [
    {
      id: 'l1',
      topic_id: 't1',
      name: 'Why It Matters',
      lesson_type: 'theory',
      order: 1,
      created_at: null,
      label: 'Why',
      icon: 'BadgeHelp',
    },
    {
      id: 'l2',
      topic_id: 't1',
      name: 'T1',
      lesson_type: 'theory',
      order: 2,
      created_at: null,
      label: null,
      icon: null,
    },
  ];
  const progress = {
    currentLessonId: 'l1',
    currentTopicId: 't1',
    currentSectionId: 's1',
    completedAt: null,
  };

  it('carries label/icon onto the computed lessons', () => {
    const result = computeCourseStructureStatuses(sections, topics, lessons, progress);
    expect(result[0].topics[0].lessons.map((l) => ({ label: l.label, icon: l.icon }))).toEqual([
      { label: 'Why', icon: 'BadgeHelp' },
      { label: null, icon: null },
    ]);
  });

  it('preserves label/icon across an optimistic completion', () => {
    const computed = computeCourseStructureStatuses(sections, topics, lessons, progress);
    const advanced = advanceCourseStructureForCompletion(computed, 'l1');
    expect(advanced[0].topics[0].lessons[0]).toMatchObject({
      label: 'Why',
      icon: 'BadgeHelp',
      status: 'complete',
    });
    expect(advanced[0].topics[0].lessons[1]).toMatchObject({ label: null, status: 'current' });
  });
});
