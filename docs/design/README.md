# eql Design Documentation

This folder contains all UX and visual design documentation for the eql microlearning platform.

## Files

### Primary Specification
- **[ux-design-specification.md](ux-design-specification.md)** - Complete UX design specification with final design direction

### Final Design
- **[eql-final-design.html](eql-final-design.html)** - **FINAL APPROVED DESIGN** - Sunset Coral theme with complete specifications

### Design Tools
- **[design-variation-prompt.md](design-variation-prompt.md)** - Reusable prompt template for generating new design variations

### Exploration Archive
All exploratory design variations are in the `variations/` folder for reference.

## Design System Summary

**Final Direction:** Sunset Coral with Concentric Bookmark

**Key Specifications:**
- **Color Palette:** Coral-to-peach gradient (#e85d4c → #f4978e)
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

1. **View the final design**: Open [eql-final-design.html](eql-final-design.html) in a browser
2. **Reference the spec**: See [ux-design-specification.md](ux-design-specification.md) for complete token definitions
3. **Generate variations**: Use [design-variation-prompt.md](design-variation-prompt.md) with any AI assistant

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

- **v2.0** (2025-12-04): Final design direction selected (Sunset Coral)
- **v1.0** (2025-11-12): Initial design exploration and UX spec created
