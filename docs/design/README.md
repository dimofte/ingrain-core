# eql Design Documentation

This folder contains all UX and visual design documentation for the eql microlearning platform.

## Files

### Primary Specification
- **[ux-design-specification.md](ux-design-specification.md)** - Complete UX design specification with final design direction

### Final Design
- **[design.html](design.html)** - **FINAL APPROVED DESIGN (Light)** - Warm Blend (V4) theme with complete specifications
- **[design-dark.html](design-dark.html)** - **FINAL APPROVED DESIGN (Dark)** - Warm Blend (V4) adapted for dark mode

### Feature Mockups
- **[pacing-design.html](pacing-design.html)** — **IN REVIEW** — Pacing limits (max primers per day): two new step-chip states (soft / hard), the explanation line under the step strip, three dashboard-hero alternatives, and the adapted lesson-complete sheet.

### Exploration Archive
All exploratory design variations are in the `variations/` folder for reference.

## Design System Summary

**Final Direction:** Warm Blend (V4) with Concentric Bookmark

**Key Specifications:**
- **Color Palette:** design hybrid (#d46349 → #ee8a73), with warm cream surfaces
- **Typography:**
  - Display: Newsreader serif (24px lesson titles, 19px headers)
  - Body: Inter sans-serif (15px body, 13px buttons)
- **Decorative Elements:**
  - Concentric bookmark shapes (34×58px outer, 22×46px inner)
  - Corner fold accent
  - Notebook line on practice items
- **Layout:** 67%-33% visual weight (lessons/practice)
- **Spacing:** 4px base unit, 24px card padding, 16-20px content padding
- **Border Radius:** 18px cards, 12px items, 8px buttons
- **Accessibility:** WCAG AA compliant (4.5:1+ contrast ratios)

## Using the Design System

1. **View the final design**: Open [design.html](design.html) or [gpt-dark-mode.html](gpt-dark-mode.html) in a browser
2. **Reference the spec**: See [ux-design-specification.md](ux-design-specification.md) for complete token definitions
3. **Generate variations**: Use [design-prompt.md](design-prompt.md) with any AI assistant

## Viewing Interactive Mockups

Open any HTML file in a web browser to view interactive mockups with full design specifications.

## Future Design Docs

All future design-related documentation should be placed in this folder following the naming convention:
- Specifications: `{feature}-design-specification.md`
- Mockups: `{feature}-mockup.html`
- Wireframes: `{feature}-wireframe.{format}`
- Assets: Place in `design/assets/` subfolder
- Explorations: Place in `variations/` subfolder

## Version History

- **v3.2** (2025-12-19): Warm Blend dark mode mock + spec sync
- **v3.1** (2025-12-18): Warm Blend (V4) palette finalized
- **v2.0** (2025-12-04): Final design direction selected (Sunset Coral)
- **v1.0** (2025-11-12): Initial design exploration and UX spec created
