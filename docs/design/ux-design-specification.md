# eql-ui UX Design Specification

_Created on 2025-11-12 by BD_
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
- Large, prominent gradient card
- "Continue Learning →" label
- Lesson title and metadata (duration, exercise count)
- One-tap to resume/start next lesson

**Secondary Element (33% visual weight, but substantial presence): Practice Section**
- "Today's Practice" header
- 1-2 active practice items (maximum capacity)
- Each practice shows: description, weekly count, two action icons
- Action 1: Done (✓) - logs practice event, increments count
- Action 2: Replace (↻) - opens modal with suggestions + "Browse All"
- "+ Add Practice" button (visible when < 2 active practices)

**Footer Stats:**
- Streak indicator with fire emoji
- Overall course progress percentage

**Empty State:**
- Practice section shows: "Complete a lesson to add your first practice"
- "+ Add Practice" button is disabled with explanatory text

---

## 3. Visual Foundation

### 3.1 Color System

**Design Approach**: 6 distinct color themes were developed to explore different emotional tones while maintaining iOS HIG principles of clarity, elegance, and text-focused design.

**Interactive Exploration**: View all themes with live dashboard mockups at [ux-color-themes.html](ux-color-themes.html)

**Theme Options:**

**1. Calm Focus (Purple/Lavender)**
- Primary: #6366f1 → #8b5cf6 gradient
- Background: #f8f7ff
- Tone: Focused, contemplative, reduces cognitive load
- Best for: Deep learning sessions, evening use

**2. Energetic Growth (Green/Teal)**
- Primary: #10b981 → #06b6d4 gradient
- Background: #f0fdf4
- Tone: Growth, progress, positive change
- Best for: Morning motivation, achievement focus

**3. Warm Confidence (Orange/Coral)**
- Primary: #f59e0b → #f97316 gradient
- Background: #fffbeb
- Tone: Confidence, warmth, energizing
- Best for: Communication skills context, professional warmth

**4. Professional Blue**
- Primary: #3b82f6 → #2563eb gradient
- Background: #eff6ff
- Tone: Trust, stability, timeless
- Best for: Universal appeal, corporate contexts

**5. Elegant Monochrome**
- Primary: #1d1d1f → #3d3d3f gradient
- Background: #f5f5f7
- Tone: Sophisticated, content-first, maximum readability
- Best for: Distraction-free focus, premium feel

**6. Soft Rose (Pink/Rose)**
- Primary: #ec4899 → #f43f5e gradient
- Background: #fdf2f8
- Tone: Empathy, emotional intelligence, approachable
- Best for: Communication/relationship skills, warmth

**Color System Architecture:**
- **Semantic Naming**: All colors use semantic tokens (primary, success, warning, etc.)
- **Gradient Cards**: Lesson cards use subtle gradients for visual hierarchy
- **Background Tints**: Practice sections use 5% tinted backgrounds matching primary color
- **Action Colors**: Done buttons use primary color, Replace uses tinted background
- **Accessibility**: All color combinations meet WCAG AA contrast requirements (4.5:1 for text)

**Interactive Visualizations:**

- Color Theme Explorer: [ux-color-themes.html](ux-color-themes.html)

---

## 4. Design Direction

### 4.1 Chosen Design Approach

{{design_direction_decision}}

**Interactive Mockups:**

- Design Direction Showcase: [ux-design-directions.html](ux-design-directions.html)
- Final Design Candidate: [ux-design-final-candidate.html](ux-design-final-candidate.html)

---

## 5. User Journey Flows

### 5.1 Critical User Paths

{{user_journey_flows}}

---

## 6. Component Library

### 6.1 Component Strategy

{{component_library_strategy}}

---

## 7. UX Pattern Decisions

### 7.1 Consistency Rules

{{ux_pattern_decisions}}

---

## 8. Responsive Design & Accessibility

### 8.1 Responsive Strategy

{{responsive_accessibility_strategy}}

---

## 9. Implementation Guidance

### 9.1 Completion Summary

{{completion_summary}}

---

## Appendix

### Related Documents

- Product Requirements: `docs/PRD.md`
- Product Brief: `docs/product-brief-eql-2025-11-07.md`
- Brainstorming: (not yet created)

### Core Interactive Deliverables

This UX Design Specification was created through visual collaboration:

- **Color Theme Visualizer**: [ux-color-themes.html](ux-color-themes.html)
  - Interactive HTML showing all color theme options explored
  - Live UI component examples in each theme
  - Side-by-side comparison and semantic color usage

- **Design Direction Mockups**: [ux-design-directions.html](ux-design-directions.html)
  - Interactive HTML with 6 complete design approaches
  - Full-screen mockups of key screens
  - Design philosophy and rationale for each direction

- **Experimental Variations**: [ux-design-experimental.html](ux-design-experimental.html)
  - Warm Earth + Organic Shapes explorations
  - Bold typography combined with decorative circles
  - Earth-toned color palette variations

- **Final Design Candidate**: [ux-design-final-candidate.html](ux-design-final-candidate.html)
  - Chosen direction: Warm Earth + Bold Typography + Organic Shapes
  - Complete dashboard specifications
  - Implementation-ready design system

### Optional Enhancement Deliverables

_This section will be populated if additional UX artifacts are generated through follow-up workflows._

<!-- Additional deliverables added here by other workflows -->

### Next Steps & Follow-Up Workflows

This UX Design Specification can serve as input to:

- **Wireframe Generation Workflow** - Create detailed wireframes from user flows
- **Figma Design Workflow** - Generate Figma files via MCP integration
- **Interactive Prototype Workflow** - Build clickable HTML prototypes
- **Component Showcase Workflow** - Create interactive component library
- **AI Frontend Prompt Workflow** - Generate prompts for v0, Lovable, Bolt, etc.
- **Solution Architecture Workflow** - Define technical architecture with UX context

### Version History

| Date     | Version | Changes                         | Author        |
| -------- | ------- | ------------------------------- | ------------- |
| 2025-11-12 | 1.0     | Initial UX Design Specification | BD |

---

_This UX Design Specification was created through collaborative design facilitation, not template generation. All decisions were made with user input and are documented with rationale._
