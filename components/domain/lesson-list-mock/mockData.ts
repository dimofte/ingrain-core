// Status types for the lesson list
// These types will be replaced by imports from @/types once data layer is connected
export type SectionStatus = 'complete' | 'current' | 'locked';
export type TopicStatus = 'completed' | 'active' | 'locked';
export type LessonStatus = 'complete' | 'current' | 'locked';

export interface Lesson {
  id: string;
  label: string;
  status: LessonStatus;
}

export interface Topic {
  id: string;
  title: string;
  description: string;
  status: TopicStatus;
  lessons: Lesson[];
}

export interface Section {
  id: string;
  number: string;
  title: string;
  description: string;
  status: SectionStatus;
  topics: Topic[];
}

export interface CourseData {
  title: string;
  progressPercent: number;
  progressBlocks: ('complete' | 'current' | 'locked')[];
  sections: Section[];
}

// Mock data matching the design.html exactly
export const mockCourseData: CourseData = {
  title: 'Active Listening',
  progressPercent: 50,
  progressBlocks: ['complete', 'complete', 'current', 'locked', 'locked', 'locked'],
  sections: [
    {
      id: 'section-1',
      number: '01',
      title: 'The "Why" & Mindset',
      description: 'Motivation and internal barriers to entry',
      status: 'complete',
      topics: [
        {
          id: 'topic-1',
          title: 'The Charisma Hack',
          description: 'Being a "great conversationalist" is 90% listening.',
          status: 'completed',
          lessons: [
            { id: 'lesson-1-1', label: 'The Charisma Hack', status: 'complete' },
            { id: 'lesson-1-2', label: 'Quick Quiz', status: 'complete' },
          ],
        },
        {
          id: 'topic-2',
          title: 'The Trust Deposit',
          description: 'Listening as the currency of relationships.',
          status: 'completed',
          lessons: [
            { id: 'lesson-2-1', label: 'The Trust Deposit', status: 'complete' },
            { id: 'lesson-2-2', label: 'Scenario Practice', status: 'complete' },
            { id: 'lesson-2-3', label: 'Reflection', status: 'complete' },
          ],
        },
      ],
    },
    {
      id: 'section-2',
      number: '02',
      title: 'The Body Speaks',
      description: 'Physical signals that create safety for the speaker',
      status: 'current',
      topics: [
        {
          id: 'topic-3',
          title: 'The Smartphone Stoop',
          description: 'Phone placement etiquette to signal value.',
          status: 'completed',
          lessons: [
            { id: 'lesson-3-1', label: 'The Smartphone Stoop', status: 'complete' },
            { id: 'lesson-3-2', label: 'Quick Quiz', status: 'complete' },
            { id: 'lesson-3-3', label: 'Reflection', status: 'complete' },
          ],
        },
        {
          id: 'topic-4',
          title: 'The Triangle Trick',
          description: 'Break eye contact naturally without looking bored.',
          status: 'active',
          lessons: [
            { id: 'lesson-4-1', label: 'The Triangle Trick', status: 'complete' },
            { id: 'lesson-4-2', label: 'Quick Quiz', status: 'complete' },
            { id: 'lesson-4-3', label: 'Scenario Practice', status: 'current' },
            { id: 'lesson-4-4', label: 'Reflection', status: 'locked' },
          ],
        },
        {
          id: 'topic-5',
          title: 'Open vs. Closed Posture',
          description: 'Uncrossing arms to signal receptivity.',
          status: 'locked',
          lessons: [
            { id: 'lesson-5-1', label: 'Open vs. Closed Posture', status: 'locked' },
            { id: 'lesson-5-2', label: 'Quick Quiz', status: 'locked' },
            { id: 'lesson-5-3', label: 'Reflection', status: 'locked' },
          ],
        },
        {
          id: 'topic-6',
          title: 'Mirroring',
          description: 'Building rapport through subtle imitation.',
          status: 'locked',
          lessons: [
            { id: 'lesson-6-1', label: 'Mirroring', status: 'locked' },
            { id: 'lesson-6-2', label: 'Practice', status: 'locked' },
          ],
        },
      ],
    },
    {
      id: 'section-3',
      number: '03',
      title: 'Verbal Mechanics',
      description: 'Simple words that keep the flow moving',
      status: 'locked',
      topics: [
        {
          id: 'topic-7',
          title: 'Minimal Encouragers',
          description: "Short verbal sounds that prove you're listening.",
          status: 'locked',
          lessons: [
            { id: 'lesson-7-1', label: 'Minimal Encouragers', status: 'locked' },
            { id: 'lesson-7-2', label: 'Quick Quiz', status: 'locked' },
            { id: 'lesson-7-3', label: 'Practice', status: 'locked' },
            { id: 'lesson-7-4', label: 'Reflection', status: 'locked' },
          ],
        },
      ],
    },
  ],
};
