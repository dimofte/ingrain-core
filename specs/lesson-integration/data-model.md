# Data Model: Lesson Integration

## Existing Database Schema (No Changes)

The database schema already supports this feature. No migrations needed.

### Relevant Tables

#### `lessons`
```sql
CREATE TABLE public.lessons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    section_id UUID REFERENCES public.sections(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    duration_minutes SMALLINT,
    lesson_type TEXT CHECK (lesson_type IN ('theory', 'practice')),
    lesson_order SMALLINT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### `screens`
```sql
CREATE TABLE public.screens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id UUID REFERENCES public.lessons(id) ON DELETE CASCADE,
    screen_order SMALLINT NOT NULL,
    screen_type TEXT CHECK (screen_type IN ('info', 'multiple_choice_single', 'multiple_choice_multi', 'ordering', 'matching')),
    content JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(lesson_id, screen_order)
);
```

## TypeScript Types (New/Updated)

### Screen Content Types

Location: `types/screen-content.ts`

```typescript
// Info Screen
export interface InfoScreenContent {
  title?: string;  // Optional - some screens have no title
  paragraphs: string[];
}

// MCQ Single Select
export interface MCQOption {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback?: string;  // Required for incorrect, optional for correct
}

export interface MCQSingleContent {
  question: string;
  options: MCQOption[];
  correctFeedback: string;
}

// MCQ Multi Select
export interface MCQMultiOption {
  id: string;
  text: string;
  isCorrect: boolean;
  feedback: string;  // Required for all options
}

export interface MCQMultiContent {
  question: string;
  options: MCQMultiOption[];
  correctFeedback: string;
}

// Ordering
export interface OrderingPhrase {
  id: string;
  text: string;
  correctOrder: number;
}

export interface OrderingContent {
  question: string;
  phrases: OrderingPhrase[];
}

// Matching
export interface MatchingPair {
  leftId: string;
  leftText: string;
  rightId: string;
  rightText: string;
}

export interface MatchingContent {
  question: string;
  pairs: MatchingPair[];
}

// Discriminated Union
export type ScreenType = 'info' | 'multiple_choice_single' | 'multiple_choice_multi' | 'ordering' | 'matching';

export type ScreenContentMap = {
  info: InfoScreenContent;
  multiple_choice_single: MCQSingleContent;
  multiple_choice_multi: MCQMultiContent;
  ordering: OrderingContent;
  matching: MatchingContent;
};
```

### Screen Entity Type

Location: `types/screen.ts`

```typescript
import type { Tables } from './database';
import type { ScreenType, ScreenContentMap } from './screen-content';

// Base screen from database
export type Screen = Tables<'screens'>;

// Typed screen with content
export interface TypedScreen<T extends ScreenType = ScreenType> {
  id: string;
  lesson_id: string;
  screen_order: number;
  screen_type: T;
  content: ScreenContentMap[T];
  created_at: string;
  updated_at: string;
}

// Helper type for screen arrays
export type LessonScreens = TypedScreen[];
```

### Lesson Player State

Location: `types/lesson-player.ts`

```typescript
export type ScreenResult = 'correct' | 'incorrect' | 'info' | null;

export interface LessonPlayerState {
  currentIndex: number;
  screenResults: ScreenResult[];
  showExitConfirmation: boolean;
}

export interface LessonPlayerActions {
  goToNext: () => void;
  handleScreenComplete: (result: ScreenResult) => void;
  requestExit: () => void;
  cancelExit: () => void;
  confirmExit: () => void;
}
```

## Entity Relationships

```
Course (1) ──< Section (1) ──< Lesson (1) ──< Screen (*)
                                   │
                                   └── lesson_type: 'theory' | 'practice'

Screen
   │
   ├── screen_type: 'info' | 'multiple_choice_single' | 'multiple_choice_multi' | 'ordering' | 'matching'
   │
   └── content: JSONB (structured per screen_type)
```

## Validation Rules

### Screen Content
1. **Info**: `paragraphs` must be non-empty array
2. **MCQ Single**: Exactly one option must have `isCorrect: true`
3. **MCQ Multi**: At least one option must have `isCorrect: true`
4. **Ordering**: `correctOrder` values must be unique consecutive integers starting from 1
5. **Matching**: `pairs` must have at least 2 items; IDs must be unique

### Lesson Structure
1. **Theory lessons**: Should have 18-22 screens following Loop rhythm
2. **Practice lessons**: Should have only exercise screens (no info)

## State Transitions

### Screen Result State
```
null (not started)
    │
    ▼
[User completes screen]
    │
    ├── Info screen ──────────► 'info'
    ├── Correct answer ────────► 'correct'
    └── Incorrect answer ──────► 'incorrect'
```

### Lesson Flow State
```
[Lesson Start]
    │
    ▼
currentIndex = 0
    │
    ├── [User completes screen] ──► screenResults[currentIndex] = result
    │                                currentIndex++
    │
    ├── [User taps X] ────────────► showExitConfirmation = true
    │   │
    │   ├── [Continue learning] ──► showExitConfirmation = false
    │   │
    │   └── [Leave] ──────────────► Navigate to lesson list
    │
    └── [currentIndex >= screens.length] ──► Navigate to lesson list
```
