# Markdown rendering for lesson content — Design

**Date:** 2026-06-15
**Status:** Design (approved) — implementation plan to follow as `2026-06-15-markdown-lesson-content.md`

## Problem

Seeded lesson content already contains markdown (`**bold**`, `*italic*`, and — going
forward — bulleted/numbered lists and blockquotes), but every lesson screen renders the
raw string through a Tamagui `<Text>`, so markup shows as literal characters
(`**criticism**` instead of **criticism**). We want all lesson text to render markdown:
info screens, question stems, answer/option labels, and feedback.

## Current state (as mapped)

- All lesson text renders via Tamagui `<Text>` in six components:
  - `src/components/domain/lesson/screens/InformationScreen.tsx` (info paragraphs)
  - `.../screens/MCQScreen.tsx`, `.../MultiSelectScreen.tsx` (question, options, feedback)
  - `.../screens/OrderingScreen.tsx` (question, phrases)
  - `.../screens/MatchingScreen.tsx` (question, pairs)
  - `.../screens/ExerciseOption.tsx` (option label text)
  - `.../sheets/FeedbackSheet.tsx` (feedback body container)
- Content types live in `src/types/screen-content.ts`; parsed by `src/types/screen.ts`
  (`parseScreen`). Content is stored as JSONB and rendered **as-is** — no i18n, no
  markdown processing.
- Markdown actually present in seeds today is **inline only** (`**bold**`, `*italic*`);
  lists and blockquotes are expected in future content.
- No markdown library is installed. `react-native-svg@15.12.1` IS already present
  (via `@tamagui/lucide-icons`).
- Stack: Expo SDK 54, React 19.1, React Native 0.81.4, react-native-web 0.21, Tamagui 1.138.

## Decision

Use **`react-native-marked`** (v8.x; published 2026-05, peer `react-native >=0.76`,
`react >=16.8.6`, `react-native-svg >=12.3` — all satisfied). It is actively maintained
and built on the `marked` lexer, giving correct parsing of lists/nesting/blockquotes/inline
that is impractical to hand-roll.

Rejected:
- `react-native-markdown-display` — effectively unmaintained (last publish 2023-12,
  peer caps at ancient RN); risky on RN 0.81 / React 19.
- Hand-rolled parser — fine for inline-only, but lists + blockquotes make it a real
  stateful parser and a maintenance liability.
- `react-markdown` — web-only; would break any native target.

### Scope of markdown per field (locked)

| Field | Variant |
|------|---------|
| Info paragraphs (`InfoScreenContent.paragraphs[]`) | **block** |
| `correctFeedback`, per-option `feedback` (MCQ/MultiSelect) | **block** |
| Question stems (all exercise types) | inline |
| Option labels (`ExerciseOption`) | inline |
| Ordering phrases | inline |
| Matching pair cells (`leftText` / `rightText`) | inline |

## Design

### 1. `<Markdown>` component — `src/components/ui/Markdown.tsx`

```tsx
<Markdown variant="block" | "inline" {...baseTextStyle}>{source}</Markdown>
```

- `variant="inline"` (default): renders emphasis runs inside a single `<Text>`, **no block
  margins** — a drop-in for today's `<Text>` that stays on one line inside flex rows. A
  stray list still renders, just without block spacing.
- `variant="block"`: renders paragraphs / lists / blockquotes as stacked Tamagui nodes
  with vertical spacing.
- **Base text style**: accepts the same style props call sites pass to `<Text>` today
  (`fontSize`, `lineHeight`, `color`, `fontFamily`, `fontWeight`, `textAlign`). These are
  the *base* style; `**bold**` bumps weight, `*italic*` sets `fontStyle: 'italic'`,
  inheriting everything else so rendered markdown matches surrounding text exactly.
- **Engine**: the `useMarkdown` hook from `react-native-marked` — **not** its `<Markdown>`
  component (which renders a `FlatList` and would nest a virtualized list inside the
  existing `ScrollView`s). The hook returns an array of elements we drop into current
  containers.

### 2. Theming via a custom `Renderer`

A `createTamaguiRenderer(baseTextStyle)` subclass of marked's `Renderer`, overriding only:

- `text` — base `<Text>` with the supplied base style
- `strong` — weight `700`
- `em` — `fontStyle: 'italic'`
- `paragraph` — block: `<Text>`/wrapper with bottom space token; inline: plain `<Text>`,
  no margin
- `list` / `listItem` — bullet (ul) or number (ol) gutter as a small row; nested lists
  indent
- `blockquote` — left border in `$border` + `$textSecondary` text (mirrors the info accent)
- defaults: `link` → accent color; `codespan` → mono

All returns use Tamagui components and existing theme tokens (`$textPrimary`, `$body`,
space tokens) — no foreign StyleSheet. Inline vs block is selected by which `paragraph`
override is installed.

### 3. Call-site integration (~8 swaps)

- **InformationScreen**: the per-paragraph **reveal stays the unit** (one `paragraphs[]`
  element = one reveal step, per the locked data shape — a whole list is authored as one
  multi-line element). The left-border highlight + fade animation move from the `<Text>`
  onto a wrapping `<YStack>`, with `<Markdown variant="block">{paragraph}</Markdown>`
  inside.
- **MCQScreen / MultiSelectScreen / OrderingScreen / MatchingScreen / ExerciseOption**:
  question stems, option labels, phrases, and matching cells → `<Markdown variant="inline">`
  keeping current style props.
- **Feedback**: `correctFeedback`, per-option `feedback`, and the FeedbackSheet body →
  `<Markdown variant="block">` with the success/error color passed as base color.

### 4. Testing (TDD, `node --test` with a glob)

Unit tests on the renderer/parse layer:
- inline: bold, italic, mixed/nested emphasis, inline-variant collapses to a single `<Text>`
- block: `ul`, `ol`, nested list, blockquote, paragraph spacing
Assertions via a light walk over the returned element tree (weights / `fontStyle` /
structure) — no real DOM required. Plus a smoke test that each screen component renders
markdown content without throwing.

## Out of scope

- Changing the content data contract (`paragraphs[]` stays `string[]`; each element is a
  self-contained markdown block).
- i18n / translation of lesson content.
- Markdown in UI chrome strings (buttons, headers) — those stay plain i18n strings.
- Images, tables, task lists, raw HTML in markdown.

## Open assumptions

- The content pipeline emits a full list/blockquote as a **single** `paragraphs[]`
  element (confirmed by product owner). The renderer handles each element as an
  independent markdown block, so this also degrades gracefully if an element holds a
  single paragraph.
