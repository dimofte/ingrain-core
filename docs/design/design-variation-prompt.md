
Create an interactive HTML design mockup for the eql microlearning platform dashboard. Generate a single self-contained HTML file with embedded CSS.

## About eql

**Purpose:** eql is a microlearning platform designed to bridge the knowing-doing gap in communication skills. It helps users transform communication concepts into behavioral change through atomic lessons and real-world practice tracking.

**Target Users:** Adults who understand communication principles but struggle to apply them consistently in real life.

**Tone & Aesthetic:**
- Elegant, clean, effective UX
- Modern and accessible (large text, generous spacing)
- Warm and supportive (not childish, not corporate)
- Text-focused with elegant decoration
- Professional yet approachable

**Platform:** React Native (Expo) + Tamagui, targeting iOS/Android native apps (web PWA is temporary)

**Design Philosophy:** iOS Human Interface Guidelines - clarity, deference (content over chrome), depth

## Dashboard Layout Requirements

### Primary Element: Lesson Card
- Large gradient card with rounded corners
- Label: "CONTINUE LEARNING" (uppercase, wide letter-spacing)
- Lesson title (large, bold - make it prominent!)
- Metadata: duration + exercise count (e.g., "15 min • 12 exercises")
- One-tap action to continue/start lesson

### Secondary Element: Practice Section
- Header: "Today's Practice" (bold, prominent)
- 1-2 practice items max, each showing:
  - Practice description (readable size, medium weight)
  - Weekly count (e.g., "PRACTICED 3× THIS WEEK")
  - Two action buttons: "✓ Done" (filled) and "↻ Replace" (outlined)
- "+ Add Practice" button (dashed border) when < 2 practices


## Color Palette Guidelines

- Avoid: neon, overly bright, corporate blues, childish pastels
- Ensure WCAG AA contrast (4.5:1 minimum for text)
- Gradient should transition smoothly
- We only do light mode for now, but take into consideration that a dark mode will be added in the future

## Phone Mockup Structure

```html
<div class="phone-mockup">
    <div class="phone-notch"></div>
    <div class="phone-content">
        <div class="lesson-card">
            <!-- Decorative shapes as ::before, ::after pseudo-elements -->
            <div class="lesson-label">CONTINUE LEARNING</div>
            <div class="lesson-title">Active Listening</div>
            <div class="lesson-meta">15 min • 12 exercises</div>
        </div>

        <div class="practice-section">
            <!-- Decorative shape as ::before pseudo-element -->
            <div class="practice-header">Today's Practice</div>
            <div class="practice-item">
                <div class="practice-text">Notice when someone expresses a feeling without naming it</div>
                <div class="practice-count">PRACTICED 3× THIS WEEK</div>
                <div class="actions">
                    <button class="btn btn-done">✓ Done</button>
                    <button class="btn btn-replace">↻ Replace</button>
                </div>
            </div>
            <button class="add-practice">+ Add Practice</button>
        </div>
    </div>
</div>
```

## Technical Requirements

1. **Phone mockup dimensions:**
   - aspect-ratio: 9/19.5 (modern phone)
   - border-radius: 32px
   - Include notch (150px wide, 30px tall, centered at top)

3. **Responsive:**
   - Mockup should be contained in a wrapper with max-width
   - Mobile-friendly (<768px breakpoint)

4. **Documentation section:**
   - Include a specs panel showing typography, colors, spacing
   - Display color swatches with hex codes
   - List design decisions and rationale

## Output Format

Generate a complete, self-contained HTML file with:
1. Clean, semantic HTML5
2. Embedded CSS in `<style>` tag
3. No JavaScript required (pure CSS)
4. Professional header section with title and description
5. Design specs panel
6. One or more phone mockup variations
7. Footer with design rationale
