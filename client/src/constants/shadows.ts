/**
 * Shared elevation presets (spread onto Tamagui components).
 */

/**
 * Subtle elevation for round icon buttons / discs (header back & close buttons,
 * daily-practice action discs, lesson step chips) so they read as tappable.
 * Mirrors the design mockup's `box-shadow: 0 2px 5px rgba(51,38,29,0.12)`.
 *
 * Colour comes from the `$shadowSubtle` theme value (opacity baked in), so it
 * adapts per light/dark theme.
 *
 * IMPORTANT: do NOT add Tamagui's `elevation` prop alongside these — on web it
 * overrides the explicit `shadow*` props with a near-invisible ~1% black shadow.
 */
export const SUBTLE_ICON_SHADOW = {
  shadowColor: '$shadowSubtle',
  shadowOffset: { width: 0, height: 2 },
  shadowRadius: 5,
} as const;

/**
 * Shared `pressStyle` for round icon buttons: shrink slightly and drop the
 * shadow while pressed, so the button reads as pushed down. Spread it into a
 * button's `pressStyle`; merge a `backgroundColor` after it if the button also
 * darkens on press, e.g. `pressStyle={{ ...ICON_BUTTON_PRESS_STYLE, backgroundColor: '$successDark' }}`.
 *
 * The shadow must be spelled out in full here (colour + offset + radius +
 * opacity), not just `shadowOpacity: 0` — Tamagui compiles `pressStyle` to a
 * `:active` rule and only emits a `box-shadow` override when it has the complete
 * shadow spec. A fully-transparent zero shadow hides {@link SUBTLE_ICON_SHADOW}.
 */
export const ICON_BUTTON_PRESS_STYLE = {
  scale: 0.92,
  shadowColor: 'transparent',
  shadowOffset: { width: 0, height: 0 },
  shadowOpacity: 0,
  shadowRadius: 0,
} as const;
