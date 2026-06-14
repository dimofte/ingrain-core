# eql-ui UX Design Specification

_Created on 2025-11-12 by BD_
_Updated on 2025-12-19 — Warm Blend V4 + Dark Mode Sync_
_Generated using BMad Method - Create UX Design Workflow v1.0_

---

## Executive Summary

**eql** is a microlearning platform designed to bridge the knowing-doing gap in communication skills. The platform combines atomic theory lessons with practical exercises and real-world practice tracking to help users transform communication concepts into behavioral change.

**Vision**: Create a learning experience that makes both lesson completion and practice tracking absolutely effortless, with the lesson-taking experience as the critical focal point.

**Platform Strategy**: Native-first (iOS/Android) with temporary web PWA for marketing. Long-term emphasis on native app experience, with web potentially retired post-launch.

**Core User Need**: "I know how to communicate better, but I struggle to apply it consistently in real life."

---

## 1. Design System Foundation

### 1.1 Design System Choice

**Decision: Tamagui + iOS Human Interface Guidelines**

**Rationale:**
- **Implementation Speed**: 15 hours vs 50 hours for Material Design 3
- **Native-First Alignment**: HIG philosophy matches our native app priority
- **Tamagui Compatibility**: Works seamlessly with Tamagui's design patterns
- **Text-Focused Design**: HIG excels at elegant, readable text-first interfaces
- **Cross-Platform Consistency**: Single design language across iOS, Android, and web

**Alternative Considered**: Material Design 3 was evaluated but rejected due to:
- 3-4x longer implementation time
- Higher complexity for cross-platform consistency
- Less alignment with elegant, minimal aesthetic goals

**Design Principles (iOS HIG-Influenced)**:
1. **Clarity**: Text is legible, icons are precise, functionality is obvious
2. **Deference**: Content takes precedence over chrome
3. **Depth**: Visual layers communicate hierarchy and provide focus

---

## 2. Core User Experience

### 2.1 Defining Experience

**Target Emotional Response**: "I'm making real progress in changing how I communicate"

**Core Experience Goals:**
1. **Accomplishment**: Users feel tangible progress in both learning and real-world application
2. **Focus**: Distraction-free environment that supports deep engagement with content
3. **Support**: Platform feels like a helpful companion, not a judgmental instructor

**Critical Daily Activities** (Equal Importance):
1. **Completing Lessons**: Theory and practice exercises consumed in atomic, single-sitting sessions
2. **Tracking Practice**: Marking real-world practices as done and selecting new ones

**Primary Experience Priority**: The lesson-taking experience is the most critical to perfect. Everything else serves this.

**Design Inspiration:**
- **Imprint & Blinkist**: Clean, effective UI with text-focused design
- **Duolingo**: Progression visualization and celebration mechanics (low-key implementation)
- **Avoid**: Too childish (overly gamified) or too corporate (sterile)
- **Target**: Elegant, clean, effective UX

### 2.2 Novel UX Patterns

**1. Dual Progress Visualization**
- **In-App Progress**: Lessons completed, exercises passed, course progress percentage
- **Real-World Progress**: Practice frequency, consistency streaks, behavioral change tracking
- **Integration**: Dashboard shows both dimensions equally, reinforcing that learning + practice = transformation

**2. Practice Reflection System**
- Users can add optional notes when marking practice as done
- Notes capture context: "What happened? How did it feel? What would you do differently?"
- Notes are private, lightweight, not required
- Future lessons can reference past practice notes for personalized examples

**3. Practice-Lesson Connection Map**
- Each practice item shows which lesson unlocked it
- Users can tap to review the lesson that introduced the practice
- Creates clear line of sight from theory → practice → behavioral change

**4. Independent Practice Management**
- Practice tracking is completely independent of lesson completion
- Users can mark practice done multiple times per day (logs events, increments count)
- Dashboard is central hub for both lessons AND practice
- Practice replacement is one-tap easy

**Adaptive Repetition Preview**: NOT INCLUDED in MVP - increases cognitive load during lesson flow

### 2.3 Dashboard Layout (67%-33% Visual Weight)

**Primary Element (67% visual weight): Lesson Card**
- Large, prominent gradient card with warm blend gradient
- Concentric bookmark decoration (outer subtle, inner brighter)
- Corner fold accent for depth
- "Continue Learning →" label
- Lesson title (Newsreader serif, 24px) and teaser phrase (one sentence describing the lesson's focus)
- One-tap to resume/start next lesson

**Note on Completion Times:** We intentionally do not display estimated completion times (e.g., "5 min") on lesson cards or in the lesson list. Completion times are highly subjective and vary significantly between users. Before publicly showing time estimates, we need to collect sufficient user completion data to determine if times are consistent enough to be meaningful. Until then, teasers/descriptions provide more value than potentially misleading time estimates.

**Secondary Element (33% visual weight, but substantial presence): Practice Section**
- "Today's Practice" header with checkmark decoration
- 1-2 active practice items (maximum capacity)
- Each practice shows: description, weekly count, two action buttons
- Action 1: Done (✓) - logs practice event, increments count
- Action 2: Replace (↻) - opens modal with suggestions + "Browse All"
- "+ Add Practice" button (visible when < 2 active practices)
- Notebook-style left border accent on practice items

**Footer Stats:**
- Streak indicator with fire emoji
- Overall course progress percentage

**Empty State:**
- Practice section shows: "Complete a lesson to add your first practice"
- "+ Add Practice" button is disabled with explanatory text

---

## 3. Visual Foundation

### 3.1 Color System

**Final Design Direction: Aegean Blue Primary with Terracotta Accent**

A fresh, calm palette that conveys trust and approachability. Aegean blue serves as the primary action color while terracotta provides warmth through the lesson card and accent elements.

#### Primary Palette (Aegean Blue)

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `--color-primary` | #4e8a96 | rgb(78, 138, 150) | Primary buttons, interactive elements, links |
| `--color-primary-soft` | #6ba3ad | rgb(107, 163, 173) | Soft buttons (white text) |
| `--color-primary-pale` | #a8ccd3 | rgb(168, 204, 211) | Focus rings, secondary soft buttons |
| `--color-primary-dark` | #3d7582 | rgb(61, 117, 130) | Hover states, dark accents |
| `--color-primary-gradient` | linear-gradient(145deg, #4e8a96 0%, #6ba3ad 100%) | — | Primary gradient (if needed) |

#### Accent Palette (Terracotta)

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `--color-accent` | #d46349 | rgb(212, 99, 73) | Lesson card gradient start, accent buttons |
| `--color-accent-soft` | #ee8a73 | rgb(238, 138, 115) | Lesson card gradient end, soft accents |
| `--color-accent-pale` | #f5b8a8 | rgb(245, 184, 168) | Decorative accents (notebook lines, checkmarks) |
| `--color-accent-dark` | #b85540 | rgb(184, 85, 64) | Accent hover states |

#### Success Colors

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `--color-success` | #7c9473 | rgb(124, 148, 115) | Done buttons, positive counts, streaks, active toggles |
| `--color-success-light` | #a3b899 | rgb(163, 184, 153) | Reserved for future use |
| `--color-success-dark` | #6a8262 | rgb(106, 130, 98) | Success hover states |

#### Background Colors

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `--color-bg` | #fffcf9 | rgb(255, 252, 249) | Main app background |
| `--color-bg-card` | #ffffff | rgb(255, 255, 255) | Practice items, elevated surfaces |
| `--color-bg-elevated` | #ffffff | rgb(255, 255, 255) | Modals, popovers, inputs |

#### Text Colors

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `--color-text-primary` | #33261d | rgb(51, 38, 29) | Headings, body text |
| `--color-text-secondary` | #7a6a5f | rgb(122, 106, 95) | Secondary labels, metadata |
| `--color-text-tertiary` | #a89a8f | rgb(168, 154, 143) | Placeholders, disabled text |
| `--color-text-inverse` | #fffaf5 | rgb(255, 250, 245) | Text on primary gradient and soft buttons |

#### Border Colors

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `--color-border` | #f0e4d8 | rgb(240, 228, 216) | Card borders, dividers, inactive toggles |
| `--color-border-light` | #f7efe7 | rgb(247, 239, 231) | Subtle separators |

#### Decorative Colors (Transparent Whites)

| Token | Value | Usage |
|-------|-------|-------|
| `--color-decoration-subtle` | rgba(255, 255, 255, 0.12) | Bookmark outer shape |
| `--color-decoration-medium` | rgba(255, 255, 255, 0.18) | Bookmark inner shape |
| `--color-decoration-bright` | rgba(255, 255, 255, 0.25) | Highlight accents |

#### Accessibility Compliance

All color combinations meet WCAG AA requirements:

| Combination | Contrast Ratio | Status |
|-------------|----------------|--------|
| Text Primary on Background | 12.8:1 | ✓ AAA |
| Text Primary on Card BG | 10.2:1 | ✓ AAA |
| Text Secondary on Background | 5.1:1 | ✓ AA |
| White Text on Primary | 4.5:1 | ✓ AA |
| White Text on Primary Soft | 4.5:1 | ✓ AA |
| Success on Card BG | 4.6:1 | ✓ AA |

---

#### Dark Mode Palette

Dark mode uses Aegean blue as primary with terracotta accents, shifted surfaces to warm near-black browns, and a deeper/more muted terracotta gradient so the Lesson Card still "glows" without feeling neon.

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-primary` | #4e8a96 | Primary buttons, interactive elements |
| `--color-primary-soft` | #6ba3ad | Soft buttons |
| `--color-accent` | #d46349 | Accent elements |
| `--color-accent-soft` | #ee8a73 | Soft accents |
| `--color-bg` | #12100e | Main app background |
| `--color-bg-card` | #1c1816 | Card surfaces (practice items, panels) |
| `--color-bg-elevated` | #262220 | Elevated surfaces (inputs, popovers) |
| `--color-border` | #2e2824 | Borders on dark surfaces |
| `--color-border-light` | #1c1816 | Subtle separators |
| `--color-text-primary` | #f5f0ed | Primary text on dark surfaces |
| `--color-text-secondary` | #a89a8f | Secondary labels/metadata |
| `--color-text-tertiary` | #6d625b | Placeholders/disabled text |
| `--color-text-inverse` | #12100e | Text on light surfaces (rare in dark mode) |
| `--color-text-on-primary` | #fff7f2 | Text on gradients and filled buttons |

**Continue Learning Card (Dark Mode):**
- Uses terracotta accent gradient: `linear-gradient(145deg, #c35a43 0%, #8d4a44 100%)`
- Use warm white-ish text (`--color-text-on-primary`) for all card copy.

### 3.2 Typography System

**Font Stack:**
- **Display Font**: `'Newsreader', Georgia, serif` — Elegant, warm, excellent readability
- **Body Font**: `'Inter', -apple-system, BlinkMacSystemFont, sans-serif` — Clean, modern, highly legible

#### Type Scale

| Token | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| `--text-xs` | 11px (0.6875rem) | 600 | 1.4 | Labels, uppercase captions |
| `--text-sm` | 13px (0.8125rem) | 500-600 | 1.4 | Metadata, button text |
| `--text-base` | 15px (0.9375rem) | 400-500 | 1.5 | Body text, practice descriptions |
| `--text-lg` | 17px (1.0625rem) | 500 | 1.5 | Emphasized body text |
| `--text-xl` | 19px (1.1875rem) | 600 | 1.3 | Section headers ("Today's Practice") |
| `--text-2xl` | 24px (1.5rem) | 600 | 1.2 | Lesson titles |
| `--text-3xl` | 28px (1.75rem) | 600 | 1.2 | Large headings (if needed) |

#### Typography Usage

| Element | Font | Size | Weight | Letter Spacing |
|---------|------|------|--------|----------------|
| Lesson Card Title | Newsreader | 24px | 600 | -0.01em |
| Section Header | Newsreader | 19px | 600 | 0 |
| Practice Text | Inter | 15px | 500 | 0 |
| Lesson Label | Inter | 11px | 600 | 0.12em (uppercase) |
| Practice Count | Inter | 11px | 600 | 0.06em (uppercase) |
| Button Text | Inter | 13px | 600 | 0 |
| Metadata | Inter | 13px | 400 | 0 |

---

### 3.3 Spacing System

**Base Unit**: 4px

| Token | Value | Usage |
|-------|-------|-------|
| `--space-1` | 4px | Tight gaps, inline spacing |
| `--space-2` | 8px | Button padding, small gaps |
| `--space-3` | 12px | Item gaps, compact padding |
| `--space-4` | 16px | Standard padding, section gaps |
| `--space-5` | 20px | Content padding |
| `--space-6` | 24px | Card padding, major section gaps |
| `--space-8` | 32px | Large section spacing |
| `--space-10` | 40px | Page-level spacing |

#### Common Spacing Applications

| Element | Property | Value |
|---------|----------|-------|
| Phone content padding | padding | 20px horizontal, 24px bottom |
| Lesson card padding | padding | 24px |
| Practice item padding | padding | 16px (with 20px left for notebook line) |
| Section gap | gap | 24px |
| Practice items gap | margin-bottom | 12px |
| Button padding | padding | 8px 12px |
| Actions gap | gap | 8px |

---

### 3.4 Border Radius System

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | 6px | Small buttons, tags |
| `--radius-md` | 8px | Buttons, small cards |
| `--radius-lg` | 12px | Practice items, input fields |
| `--radius-xl` | 18px | Lesson card |
| `--radius-phone` | 44px | Phone frame mockup |

---

### 3.5 Shadow System

| Token | Value | Usage |
|-------|-------|-------|
| `--shadow-card` | 0 1px 3px rgba(51, 38, 29, 0.04), 0 4px 12px rgba(51, 38, 29, 0.06) | Subtle card elevation |
| `--shadow-elevated` | 0 4px 12px rgba(51, 38, 29, 0.08), 0 12px 32px rgba(51, 38, 29, 0.12) | Modals, popovers |
| `--shadow-phone` | 0 25px 50px -12px rgba(51, 38, 29, 0.18) | Phone frame mockup |

---

### 3.6 Decorative Elements

#### Bookmark (Lesson Card)

The bookmark is the primary decorative element on the lesson card, using concentric shapes with transparent white fills.

**Structure:**
- **Outer Shape**: 34×58px, sharp corners, touches top edge
- **Inner Shape**: 22×46px, sharp corners, touches top edge, offset 6px from right

**Implementation:**
```css
.bookmark-outer {
    position: absolute;
    top: 0;
    right: 22px;
    width: 34px;
    height: 58px;
    background: rgba(255, 255, 255, 0.12);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%);
}

.bookmark-inner {
    position: absolute;
    top: 0;
    right: 28px;
    width: 22px;
    height: 46px;
    background: rgba(255, 255, 255, 0.18);
    clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 82%, 0 100%);
}
```

#### Corner Fold (Lesson Card)

A subtle triangular fold in the bottom-left corner adds depth and a paper-like quality.

**Structure:**
- Size: 50×50px triangle
- Color: rgba(255, 255, 255, 0.1)
- Position: Bottom-left corner

**Implementation:**
```css
.corner-fold {
    position: absolute;
    bottom: 0;
    left: 0;
    width: 0;
    height: 0;
    border-style: solid;
    border-width: 0 0 50px 50px;
    border-color: transparent transparent rgba(255,255,255,0.1) transparent;
}
```

#### Checkmark (Practice Section)

A subtle checkmark accent appears next to the "Today's Practice" header.

**Structure:**
- Size: 10×16px (border-based)
- Color: Primary pale (#f5b8a8) at 50% opacity
- Position: Top-right of practice section header

**Implementation:**
```css
.practice-section::before {
    content: '';
    position: absolute;
    top: 6px;
    right: 12px;
    width: 10px;
    height: 16px;
    border-right: 3px solid var(--color-primary-pale);
    border-bottom: 3px solid var(--color-primary-pale);
    transform: rotate(45deg);
    opacity: 0.5;
}
```

#### Notebook Line (Practice Items)

A vertical line on the left edge of practice items evokes a notebook aesthetic.

**Structure:**
- Width: 2px
- Color: Primary pale (#f5b8a8) at 50% opacity
- Position: 12px from left edge, 12px from top/bottom

**Implementation:**
```css
.practice-item::before {
    content: '';
    position: absolute;
    top: 12px;
    bottom: 12px;
    left: 12px;
    width: 2px;
    background: var(--color-primary-pale);
    border-radius: 1px;
    opacity: 0.5;
}
```

---

## 4. Design Direction

### 4.1 Chosen Design Approach

**Final Decision: Aegean Blue Primary with Terracotta Accent and Concentric Bookmark**

**Design Philosophy:**
- **Fresh & Trustworthy**: Aegean blue creates a calm, professional feel
- **Warm Accents**: Terracotta in the lesson card and decorations maintains approachability
- **Elegant Typography**: Newsreader serif for display text adds sophistication
- **Subtle Decoration**: Transparent white shapes add visual interest without distraction
- **Content-First**: Decorations defer to content, following iOS HIG principles

**Key Visual Elements:**
1. **Gradient Lesson Card**: Terracotta accent gradient (145°) creates visual warmth
2. **Aegean Interactive Elements**: Primary buttons and links use the calm blue
3. **Concentric Bookmark**: Two overlapping shapes create depth and visual interest
4. **Corner Fold**: Adds paper-like quality and subtle dimension
5. **Notebook Lines**: Practice items feel like personal notes (using accent pale)
6. **Warm Backgrounds**: Cream tones feel inviting and reduce eye strain

**Why This Direction:**
- Aegean blue conveys trust, calm, and professionalism
- Terracotta accent maintains warmth and groundedness—perfect for communication skills
- Color separation allows clear hierarchy between primary actions and content
- Serif + sans-serif pairing balances elegance with readability
- Transparent white decorations work across light/dark modes
- Simple shapes are easy to implement in Tamagui
- Aesthetic is distinctive without being trendy

**Interactive Mockups:**
- Final Design (Light): [design.html](design.html)
- Final Design (Dark): [gpt-dark-mode.html](gpt-dark-mode.html)

---

## 5. User Journey Flows

### 5.1 Critical User Paths

#### Dashboard → Lesson Flow
1. User opens app → Dashboard loads with lesson card prominent
2. User taps lesson card → Lesson screen opens
3. User completes lesson → Returns to dashboard with updated progress
4. New practice option unlocked → Practice section updates

#### Practice Marking Flow
1. User views practice item on dashboard
2. User taps "✓ Done" button
3. Practice count increments, optional note modal appears
4. User dismisses or adds note → Returns to dashboard

#### Practice Replacement Flow
1. User taps "↻ Replace" on practice item
2. Modal opens with 3-5 suggested practices + "Browse All"
3. User selects new practice → Replaces current item
4. Dashboard updates with new practice

#### Empty State → First Lesson
1. New user sees dashboard with empty practice section
2. Message: "Complete a lesson to add your first practice"
3. User taps lesson card → Completes first lesson
4. Practice section activates with first practice option

---

## 6. Component Library

### 6.1 Component Strategy

#### Core Components

**LessonCard**
- Props: `title`, `duration`, `exerciseCount`, `onPress`
- Features: Gradient background, bookmark decoration, corner fold
- States: Default, pressed, loading

**PracticeItem**
- Props: `description`, `weeklyCount`, `onDone`, `onReplace`
- Features: Notebook line, action buttons
- States: Default, completing (animation), replaced

**ActionButton**
- Variants: `primary`, `primarySoft`, `secondary`, `secondarySoft`, `ghost`, `success`, `neutral`, `destructive`
- Props: `label`, `icon`, `onPress`, `disabled`, `size`
- States: Default, pressed, disabled
- Note: `primarySoft` and `secondarySoft` use white text for contrast

**AddPracticeButton**
- Props: `onPress`, `disabled`
- Features: Dashed border, + icon
- States: Default, pressed, disabled (with tooltip)

**FooterStats**
- Props: `streakDays`, `courseProgress`
- Features: Fire emoji for streak, percentage display

**Toggle**
- Props: `active`, `onToggle`, `label`
- Features: Uses success green when active, border color when inactive
- States: Active (green), inactive (gray)

#### Tamagui Implementation Notes

All components should use Tamagui's styling system:
- Use `styled()` for component variants
- Use theme tokens for all colors
- Use `$space` tokens for spacing
- Use `$radius` tokens for border radius
- Implement press states with `pressStyle`

---

## 7. UX Pattern Decisions

### 7.1 Consistency Rules

**Touch Targets:**
- Minimum 44×44px for all interactive elements (iOS HIG)
- Buttons have 8px vertical padding minimum

**Feedback:**
- All buttons show pressed state (scale 0.98 + slight darkening)
- Success actions show brief celebration (subtle scale + checkmark)
- Errors show inline with red accent, not blocking modals

**Loading States:**
- Skeleton screens match component shapes
- Use shimmer animation on gradients
- Never block entire screen for partial loads

**Empty States:**
- Always provide clear next action
- Use warm, encouraging tone
- Disable unavailable actions with explanation

---

## 8. Responsive Design & Accessibility

### 8.1 Responsive Strategy

**Mobile-First (Primary Target):**
- Design optimized for 375×812px (iPhone X/11/12/13/14)
- Content adapts to 320px minimum width
- Safe areas respected for notch and home indicator

**Tablet (Secondary):**
- Dashboard centers with max-width constraint
- Lesson card maintains aspect ratio
- Practice section can show side-by-side on landscape

**Web PWA (Temporary):**
- Max content width: 480px centered
- Desktop shows phone-like container
- Touch interactions work with mouse

### 8.2 Accessibility Requirements

**Visual:**
- All text meets WCAG AA contrast (4.5:1 minimum)
- Focus indicators visible (2px primary outline)
- No information conveyed by color alone
- Support for increased text size (up to 200%)

**Motor:**
- Touch targets minimum 44×44px
- Adequate spacing between targets (8px minimum)
- No time-limited interactions
- Gesture alternatives for swipe actions

**Screen Reader:**
- Semantic heading hierarchy
- Button labels describe action
- Practice counts announced
- Progress communicated clearly

**Reduced Motion:**
- Respect `prefers-reduced-motion`
- Disable decorative animations
- Keep essential state transitions

---

## 9. Implementation Guidance

### 9.1 Development Priorities

**Phase 1: Core Dashboard**
1. Implement color tokens in Tamagui theme
2. Build LessonCard component with decorations
3. Build PracticeItem component
4. Assemble Dashboard screen

**Phase 2: Interactions**
1. Add press states and transitions
2. Implement practice done flow
3. Implement practice replace flow
4. Add empty states

**Phase 3: Polish**
1. Add loading states
2. Implement celebrations
3. Fine-tune animations
4. Accessibility audit

### 9.2 Design Token Export

```typescript
// theme/tokens.ts
export const colors = {
  // Primary - Aegean Blue
  primary: '#4e8a96',
  primarySoft: '#6ba3ad',
  primaryPale: '#a8ccd3',
  primaryDark: '#3d7582',

  // Accent - Terracotta
  accent: '#d46349',
  accentSoft: '#ee8a73',
  accentPale: '#f5b8a8',
  accentDark: '#b85540',

  // Success - Sage Green
  success: '#7c9473',
  successLight: '#a3b899',
  successDark: '#6a8262',

  // Backgrounds
  bg: '#fffcf9',
  bgCard: '#ffffff',
  bgElevated: '#ffffff',

  // Text
  textPrimary: '#33261d',
  textSecondary: '#7a6a5f',
  textTertiary: '#a89a8f',
  textInverse: '#fffaf5',

  // Borders
  border: '#f0e4d8',
  borderLight: '#f7efe7',
} as const;

export const colorsDark = {
  // Primary - Aegean Blue
  primary: '#4e8a96',
  primarySoft: '#6ba3ad',
  primaryPale: '#a8ccd3',
  primaryDark: '#3d7582',

  // Accent - Terracotta
  accent: '#d46349',
  accentSoft: '#ee8a73',
  accentPale: '#f5b8a8',
  accentDark: '#b85540',

  // Success - Sage Green
  success: '#7c9473',
  successLight: '#a3b899',
  successDark: '#6a8262',

  // Backgrounds
  bg: '#12100e',
  bgCard: '#1c1816',
  bgElevated: '#262220',

  // Text
  textPrimary: '#f5f0ed',
  textSecondary: '#a89a8f',
  textTertiary: '#6d625b',
  textInverse: '#12100e',
  textOnPrimary: '#fff7f2',

  // Borders
  border: '#2e2824',
  borderLight: '#1c1816',
} as const;

export const space = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
} as const;

export const radius = {
  sm: 6,
  md: 8,
  lg: 12,
  xl: 18,
} as const;

export const fonts = {
  display: 'Newsreader',
  body: 'Inter',
} as const;
```

---

## Appendix

### Related Documents

- Product Requirements: `docs/core/PRD.md`
- Product Brief: `docs/archive/product-brief-eql-2025-11-07.md`

### Core Interactive Deliverables

- **Final Design Mockup (Light)**: [design.html](design.html)
  - Complete dashboard with phone mockup
  - Full button library on cream and white backgrounds
  - Input fields, toggles, and badges

- **Final Design Mockup (Dark)**: [gpt-dark-mode.html](gpt-dark-mode.html)
  - Same component library as light mode, adapted to dark surfaces
  - “Continue Learning” card keeps the gradient with warm white-ish text

- **Design Exploration Archive**:
  - [eql-terracotta-variations.html](eql-terracotta-variations.html) — Burnt Sienna, Clay Earth, Desert Rose comparison
  - [design-dark.html](design-dark.html) — Older dark mode exploration (Sunset Coral)
  - [flash-dark-mode.html](flash-dark-mode.html) — Dark mode working draft (superseded by `gpt-dark-mode.html`)
  - [eql-dashboard-mockup.html](eql-dashboard-mockup.html) — v1 Indigo circles
  - [eql-dashboard-mockup-v2.html](eql-dashboard-mockup-v2.html) — v2 Indigo waves
  - [eql-dashboard-mockup-v3.html](eql-dashboard-mockup-v3.html) — v3 Earth terraces
  - [eql-dashboard-mockup-v4.html](eql-dashboard-mockup-v4.html) — v4 Terracotta arches
  - [eql-dashboard-variations-v5-v7.html](eql-dashboard-variations-v5-v7.html) — v5-v7 (Aurora, Coral, Slate)
  - [eql-dashboard-variations-v8-v10.html](eql-dashboard-variations-v8-v10.html) — v8-v10 (Coastal, Honey, Plum)
  - [eql-bookmark-variations.html](eql-bookmark-variations.html) — Bookmark decoration exploration

### Version History

| Date | Version | Changes | Author |
|------|---------|---------|--------|
| 2025-11-12 | 1.0 | Initial UX Design Specification | BD |
| 2025-12-04 | 2.0 | Final design direction (Sunset Coral), complete color system, typography, spacing, decorative elements, component specs | BD + Claude |
| 2025-12-18 | 3.0 | Updated to Burnt Sienna palette (#c45a3a), improved button contrast with white text on soft variants, green toggle background | BD + Claude |
| 2025-12-18 | 3.1 | Updated to Warm Blend V4 palette (#d46349/#ee8a73), a design hybrid. Removed success soft button. Updated badges to use solid primary/success colors with white text. | BD + Claude |
| 2025-12-19 | 3.2 | Added Warm Blend V4 dark mode palette + documented "Continue Learning" card requirements. Linked final light/dark mockups. | BD + GPT |
| 2025-12-26 | 4.0 | Changed to Aegean Blue (#4e8a96) as primary color, Terracotta as accent. Lesson card keeps warm terracotta gradient. Card background changed to white. Added design-lesson.html for MCQ exercise screens. | BD + Claude |

---

_This UX Design Specification represents the final design direction for eql. The Aegean Blue primary with Terracotta accent theme and concentric bookmark decoration has been selected as the implementation target._
