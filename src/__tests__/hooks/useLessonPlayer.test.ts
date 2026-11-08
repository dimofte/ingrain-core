/**
 * Unit tests for useLessonPlayer hook.
 *
 * Tests the core business logic for:
 * - Screen navigation and progress tracking
 * - Same-lesson retry queue management
 * - Cross-lesson review handling
 * - State reset on focus
 */

import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useLessonPlayer } from '@/components/domain/lesson/useLessonPlayer';

// Mock dependencies
jest.mock('expo-router', () => ({
  useRouter: () => ({
    replace: jest.fn(),
  }),
  // useFocusEffect needs to behave like useEffect - call callback in effect, not during render
  useFocusEffect: jest.fn((callback: () => void) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('react').useEffect(() => {
      callback();
    }, [callback]);
  }),
}));

// The data layer still imports the Supabase client until it moves to the API; under Jest
// there is no Supabase URL, so constructing the real client at import time would throw.
jest.mock('@/lib/supabase', () => ({ supabase: {} }));

jest.mock('@/stores/useAuthStore', () => ({
  useAuthStore: (selector: (state: { user?: { id: string } }) => unknown) =>
    selector({ user: { id: 'test-user-id' } }),
}));

jest.mock('@/hooks/useLessonScreens', () => ({
  useLessonScreensWithReviews: jest.fn(),
}));

jest.mock('@/hooks/useExerciseMistakes', () => ({
  useRecordMistake: () => ({ mutate: jest.fn() }),
  useMarkMastered: () => ({ mutate: jest.fn() }),
  useUpdateMistakeAttempt: () => ({ mutate: jest.fn() }),
}));

jest.mock('@/hooks/useLessonProgress', () => ({
  useCompleteLesson: () => ({ mutate: jest.fn() }),
  getLocalDateString: () => '2026-01-01',
}));

// Daily pacing only drives the completion sheet's action set; stub it out so this
// suite doesn't pull in the Supabase client.
jest.mock('@/hooks/usePacing', () => ({
  usePacedCourseStructure: () => ({ data: undefined }),
}));

// Import after mocks (required for Jest mock hoisting)
// eslint-disable-next-line import/first
import {
  useLessonScreensWithReviews,
  type LessonScreensWithReviewsResult,
} from '@/hooks/useLessonScreens';

const mockUseLessonScreensWithReviews = useLessonScreensWithReviews as jest.MockedFunction<
  typeof useLessonScreensWithReviews
>;

// Helper to create mock return values
const createMockResult = (
  overrides: Partial<LessonScreensWithReviewsResult>
): LessonScreensWithReviewsResult => ({
  screens: [],
  eligibleMistakes: [],
  isLoading: false,
  isError: false,
  error: null,
  ...overrides,
});

// Test data
const mockScreens = [
  {
    isReview: false,
    screen: {
      id: 'screen-1',
      screen_type: 'multiple_choice_single',
      content: { question: 'Q1', options: [], correctFeedback: 'Good!' },
      order: 1,
    },
    reviewExercise: null,
  },
  {
    isReview: false,
    screen: {
      id: 'screen-2',
      screen_type: 'info',
      content: { title: 'Info', paragraphs: ['Para 1'] },
      order: 2,
    },
    reviewExercise: null,
  },
  {
    isReview: false,
    screen: {
      id: 'screen-3',
      screen_type: 'multiple_choice_single',
      content: { question: 'Q3', options: [], correctFeedback: 'Great!' },
      order: 3,
    },
    reviewExercise: null,
  },
];

describe('useLessonPlayer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('initial state', () => {
    it('returns loading state while screens are fetching', () => {
      mockUseLessonScreensWithReviews.mockReturnValue(
        createMockResult({ screens: [] as never, isLoading: true })
      );

      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      expect(result.current.isLoading).toBe(true);
    });

    it('returns error state when fetch fails', () => {
      const testError = new Error('Fetch failed');
      mockUseLessonScreensWithReviews.mockReturnValue(
        createMockResult({ screens: [] as never, isError: true, error: testError })
      );

      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      expect(result.current.isError).toBe(true);
      expect(result.current.error).toBe(testError);
    });

    it('initializes with correct default values when screens load', async () => {
      mockUseLessonScreensWithReviews.mockReturnValue(
        createMockResult({ screens: mockScreens as never })
      );

      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      expect(result.current.displayIndex).toBe(0);
      expect(result.current.totalScreens).toBe(3);
      expect(result.current.isRetryPhase).toBe(false);
      expect(result.current.showExitSheet).toBe(false);
      expect(result.current.currentScreenInfo).toBe(mockScreens[0]);
    });
  });

  describe('screen navigation', () => {
    beforeEach(() => {
      mockUseLessonScreensWithReviews.mockReturnValue(
        createMockResult({ screens: mockScreens as never })
      );
    });

    it('advances to next screen on correct answer', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      act(() => {
        result.current.handleScreenComplete('correct');
      });

      expect(result.current.displayIndex).toBe(1);
      expect(result.current.currentScreenInfo).toBe(mockScreens[1]);
    });

    it('records result for each screen', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      act(() => {
        result.current.handleScreenComplete('correct');
      });

      expect(result.current.screenResults[0]).toBe('correct');
      expect(result.current.screenResults[1]).toBeNull();
    });
  });

  describe('retry queue', () => {
    beforeEach(() => {
      mockUseLessonScreensWithReviews.mockReturnValue(
        createMockResult({ screens: mockScreens as never })
      );
    });

    it('adds incorrect answer to retry queue', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      act(() => {
        result.current.handleScreenComplete('incorrect', 'wrong-answer');
      });

      // Should have moved to next screen
      expect(result.current.displayIndex).toBe(1);
      // Total screens should now include the retry
      expect(result.current.totalScreens).toBe(4);
    });

    it('enters retry phase after all screens when there are failures', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      // Complete all screens, with first one incorrect
      act(() => {
        result.current.handleScreenComplete('incorrect');
      });
      act(() => {
        result.current.handleScreenComplete('info');
      });
      act(() => {
        result.current.handleScreenComplete('correct');
      });

      // Should now be in retry phase
      expect(result.current.isRetryPhase).toBe(true);
      expect(result.current.currentRetryItem).not.toBeNull();
      expect(result.current.displayIndex).toBe(3); // 3 screens + retry index 0
    });

    it('increments retryAttempt on incorrect answer during retry phase', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      // Complete all screens with first incorrect
      act(() => {
        result.current.handleScreenComplete('incorrect');
      });
      act(() => {
        result.current.handleScreenComplete('info');
      });
      act(() => {
        result.current.handleScreenComplete('correct');
      });

      // Now in retry phase
      expect(result.current.isRetryPhase).toBe(true);
      const initialAttempt = result.current.retryAttempt;

      // Answer incorrectly in retry
      act(() => {
        result.current.handleScreenComplete('incorrect');
      });

      expect(result.current.retryAttempt).toBe(initialAttempt + 1);
      // Should still be on same retry item
      expect(result.current.displayIndex).toBe(3);
    });
  });

  describe('exit sheet', () => {
    beforeEach(() => {
      mockUseLessonScreensWithReviews.mockReturnValue(
        createMockResult({ screens: mockScreens as never })
      );
    });

    it('shows exit sheet when handleClose is called', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      act(() => {
        result.current.handleClose();
      });

      expect(result.current.showExitSheet).toBe(true);
    });

    it('hides exit sheet when handleContinueLearning is called', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1' })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      act(() => {
        result.current.handleClose();
      });
      expect(result.current.showExitSheet).toBe(true);

      act(() => {
        result.current.handleContinueLearning();
      });
      expect(result.current.showExitSheet).toBe(false);
    });
  });

  describe('review mode', () => {
    beforeEach(() => {
      mockUseLessonScreensWithReviews.mockReturnValue(
        createMockResult({ screens: mockScreens as never })
      );
    });

    it('does not add to retry queue when in review mode', async () => {
      const { result } = renderHook(() =>
        useLessonPlayer({ lessonId: 'lesson-1', courseId: 'course-1', isReviewMode: true })
      );

      await waitFor(() => {
        expect(result.current.screenResults.length).toBe(3);
      });

      act(() => {
        result.current.handleScreenComplete('incorrect');
      });

      // Should NOT have added to retry queue
      expect(result.current.totalScreens).toBe(3); // Still just 3, no retry added
    });
  });
});
