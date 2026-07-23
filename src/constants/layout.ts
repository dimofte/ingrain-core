/**
 * Shared layout breakpoints and sizing.
 */

/**
 * Width (px) of the 13" iPad Pro in portrait. Used as the breakpoint below which
 * normally-full-width surfaces (bottom sheets, etc.) span the whole screen; above
 * it they cap to a centered panel. Screens with width ≤ this value render at 100%;
 * screens wider than it cap to {@link SHEET_MAX_WIDTH}.
 */
export const SHEET_FULL_WIDTH_BREAKPOINT = 1032;

/** Max width (px) of a bottom sheet on screens wider than the breakpoint. */
export const SHEET_MAX_WIDTH = 720;

/**
 * Max width (px) of the primary content column. Every page centers its content
 * and caps it at this width on wide viewports (phone screens stay full-width).
 * Headers cap to the same width so they stay aligned with the content beneath.
 */
export const CONTENT_MAX_WIDTH = 768;
