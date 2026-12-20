# Lesson Domain Components

Components for rendering interactive lesson screens with exercises, progress tracking, and mistake repetition.

## Folder Structure

```
lesson/
├── screens/                    # Exercise screen components
│   ├── InformationScreen.tsx   # Static info with tap-to-reveal paragraphs
│   ├── MCQScreen.tsx           # Single-choice multiple choice
│   ├── MultiSelectScreen.tsx   # Multi-select multiple choice
│   ├── ordering/               # Drag-to-order card stack
│   │   ├── OrderingScreen.tsx  # Screen composition + feedback
│   │   ├── SortableCardList.tsx # Drag gesture + row animation
│   │   ├── OrderingCard.tsx    # Card and drop-slot visuals
│   │   ├── orderingLogic.ts    # Shuffle + evaluation (pure)
│   │   └── index.ts
│   ├── matching/               # Match pairs: interleaved grid, reflow on solve
│   │   ├── MatchingScreen.tsx  # Screen composition + interaction state
│   │   ├── MatchingGrid.tsx    # Rows, measurement, reflow glide
│   │   ├── MatchCard.tsx       # Card visuals: rail + four states
│   │   ├── matchingLogic.ts    # Deal, rows, verdict (pure)
│   │   └── index.ts
│   ├── ExerciseOption.tsx      # Shared option button component
│   └── index.ts
│
├── sheets/                     # Bottom sheet overlays
│   ├── FeedbackSheet.tsx       # Success/error feedback after answer
│   ├── ExitConfirmationSheet.tsx # "Quit lesson?" confirmation
│   └── index.ts
│
├── retry/                      # Retry queue logic
│   ├── RetryIndicator.tsx      # "Let's try again" / "Recap" labels
│   ├── screenRenderers.tsx     # Render functions for screens/retry/review
│   └── index.ts
│
├── LessonPlayer.tsx            # Main orchestrator component
├── useLessonPlayer.ts          # State management hook
├── LessonProgressHeader.tsx    # Progress dots + close button
├── index.ts                    # Public exports
└── README.md
```

## Key Concepts

### Same-Lesson Retry (US1)
When a user answers incorrectly, the exercise is added to a retry queue. After completing all screens, the user must answer all failed exercises correctly before the lesson ends.

### Cross-Lesson Review (US2)
Past mistakes from other lessons are injected at ~1/3 and ~2/3 progress points. These show "Recap past mistake" indicator and update mastery status on correct answer.

### Screen Types
- `info` - Static information, no right/wrong
- `multiple_choice_single` - Pick one correct answer
- `multiple_choice_multi` - Pick all correct answers
- `ordering` - Drag steps into the correct order; ✓ for cards in their slot, ✗
  for the ones whose feedback fired, neutral for the rest, and one authored note
  per flipped seam in on-screen order (never the correct order)
- `matching` - Match pairs from two columns

## Usage

```tsx
import { LessonPlayer } from '@/components/domain/lesson';

// Normal lesson mode - mistakes are recorded
<LessonPlayer lessonId="abc123" />

// Review mode - consequence-free practice
<LessonPlayer lessonId="abc123" isReviewMode />
```

## Architecture Notes

- **No direct API calls** - Components receive data via props/hooks
- **useLessonPlayer** - All state and business logic extracted to custom hook
- **screenRenderers** - Render functions separated to keep LessonPlayer slim
- **Type-safe** - All screen content types defined in `@/types/screen-content`

## Adding New Screen Types

1. Add type to `@/types/screen-content.ts`
2. Create component in `screens/` folder
3. Add case to `screenRenderers.tsx` (renderScreen, renderRetryScreen, renderReviewExercise)
4. Export from `screens/index.ts`
