// Status types for the lesson list mock
export type SectionStatus = 'complete' | 'current' | 'locked';
export type LessonStatus = 'completed' | 'active' | 'locked';
export type SubLessonStatus = 'complete' | 'current' | 'locked';

export interface SubLesson {
  id: string;
  label: string;
  status: SubLessonStatus;
}

export interface Lesson {
  id: string;
  title: string;
  description: string;
  status: LessonStatus;
  subLessons: SubLesson[];
}

export interface Section {
  id: string;
  number: string;
  title: string;
  description: string;
  status: SectionStatus;
  lessons: Lesson[];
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
      lessons: [
        {
          id: 'lesson-1',
          title: 'The Charisma Hack',
          description: 'Being a "great conversationalist" is 90% listening.',
          status: 'completed',
          subLessons: [
            { id: 'sub-1-1', label: 'The Charisma Hack', status: 'complete' },
            { id: 'sub-1-2', label: 'Quick Quiz', status: 'complete' },
          ],
        },
        {
          id: 'lesson-2',
          title: 'The Trust Deposit',
          description: 'Listening as the currency of relationships.',
          status: 'completed',
          subLessons: [
            { id: 'sub-2-1', label: 'The Trust Deposit', status: 'complete' },
            { id: 'sub-2-2', label: 'Scenario Practice', status: 'complete' },
            { id: 'sub-2-3', label: 'Reflection', status: 'complete' },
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
      lessons: [
        {
          id: 'lesson-3',
          title: 'The Smartphone Stoop',
          description: 'Phone placement etiquette to signal value.',
          status: 'completed',
          subLessons: [
            { id: 'sub-3-1', label: 'The Smartphone Stoop', status: 'complete' },
            { id: 'sub-3-2', label: 'Quick Quiz', status: 'complete' },
            { id: 'sub-3-3', label: 'Reflection', status: 'complete' },
          ],
        },
        {
          id: 'lesson-4',
          title: 'The Triangle Trick',
          description: 'Break eye contact naturally without looking bored.',
          status: 'active',
          subLessons: [
            { id: 'sub-4-1', label: 'The Triangle Trick', status: 'complete' },
            { id: 'sub-4-2', label: 'Quick Quiz', status: 'complete' },
            { id: 'sub-4-3', label: 'Scenario Practice', status: 'current' },
            { id: 'sub-4-4', label: 'Reflection', status: 'locked' },
          ],
        },
        {
          id: 'lesson-5',
          title: 'Open vs. Closed Posture',
          description: 'Uncrossing arms to signal receptivity.',
          status: 'locked',
          subLessons: [
            { id: 'sub-5-1', label: 'Open vs. Closed Posture', status: 'locked' },
            { id: 'sub-5-2', label: 'Quick Quiz', status: 'locked' },
            { id: 'sub-5-3', label: 'Reflection', status: 'locked' },
          ],
        },
        {
          id: 'lesson-6',
          title: 'Mirroring',
          description: 'Building rapport through subtle imitation.',
          status: 'locked',
          subLessons: [
            { id: 'sub-6-1', label: 'Mirroring', status: 'locked' },
            { id: 'sub-6-2', label: 'Practice', status: 'locked' },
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
      lessons: [
        {
          id: 'lesson-7',
          title: 'Minimal Encouragers',
          description: "Short verbal sounds that prove you're listening.",
          status: 'locked',
          subLessons: [
            { id: 'sub-7-1', label: 'Minimal Encouragers', status: 'locked' },
            { id: 'sub-7-2', label: 'Quick Quiz', status: 'locked' },
            { id: 'sub-7-3', label: 'Practice', status: 'locked' },
            { id: 'sub-7-4', label: 'Reflection', status: 'locked' },
          ],
        },
      ],
    },
  ],
};
