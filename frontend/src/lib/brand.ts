/**
 * Centralised brand identity for the platform.
 *
 * Why a constants module: the product name, the tagline, the philosophy
 * quotes and the colour palette of the arrows logo all need to land in
 * exactly the same way across the Shell, Login, Signup pages, the
 * Dashboard hero and the index.html <title>. A single source of truth
 * means renaming or retuning happens in one place.
 *
 * The arrow palette is the reference image the design ask was rooted
 * in — multi-coloured arrows pointing up and forward. We re-use that
 * palette across the logo, the hero accents and the archer animation
 * so the whole brand feels cohesive.
 */

export const BRAND_NAME = "Dhananjaya";

/**
 * The arrow palette used by BrandLogo and VidyarthiArcher. Listed in
 * the visual order they appear in the reference image: the big navy
 * lead arrow at the top-right, with the others scattered around it.
 */
export const BRAND_ARROW_COLORS = {
  navy: "#0A3FA8",       // the lead arrow; the royal blue of the field
  green: "#1C7C4C",      // deep green
  orange: "#C2640A",     // burnt orange
  purple: "#6D45B0",     // violet
  teal: "#0E7377",       // teal
  yellow: "#FA9B1B",     // the bullseye
  magenta: "#A5306E",    // magenta
  gray: "#5B6780",       // neutral slate
} as const;
