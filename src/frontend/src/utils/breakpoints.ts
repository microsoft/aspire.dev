/**
 * The site's four viewport tiers. CSS uses the same edges with range syntax,
 * e.g. `@media (width < 50rem)`; the 50rem and 72rem edges match Starlight's.
 *
 *   mobile  < 50rem  (800px)
 *   tablet  50rem – < 72rem
 *   desktop 72rem – < 100rem (1152px)
 *   wide    ≥ 100rem (1600px), where the table of contents gets its own column
 */
const EDGE_REM = { tablet: 50, desktop: 72, wide: 100 } as const;

export const MEDIA = {
  mobile: `(width < ${EDGE_REM.tablet}rem)`,
  tablet: `(width >= ${EDGE_REM.tablet}rem)`,
  desktop: `(width >= ${EDGE_REM.desktop}rem)`,
  wide: `(width >= ${EDGE_REM.wide}rem)`,
} as const;

/** Where each tier starts, in CSS pixels (1rem = 16px). */
export const BREAKPOINT_PX = {
  tablet: EDGE_REM.tablet * 16,
  desktop: EDGE_REM.desktop * 16,
  wide: EDGE_REM.wide * 16,
} as const;

export const matchesMedia = (query: string): boolean => window.matchMedia(query).matches;
