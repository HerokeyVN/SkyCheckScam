// Shared motion design tokens - one source of truth for durations, easing and
// springs, mirroring the CSS variables in styles/tokens.css (--dur-*, --ease-out).
// Motion stays calm: small distances (4-12px), minimal overshoot, no decorative loops.
export const easeOut = [0.22, 0.61, 0.21, 1] as const

export const duration = {
  instant: 0.11,
  fast: 0.16,
  normal: 0.21,
  slow: 0.29
} as const

// Snappy, controlled springs for indicators, the drawer-adjacent surfaces and sheets.
export const spring = { type: 'spring', stiffness: 420, damping: 36, mass: 0.9 } as const
export const springSoft = { type: 'spring', stiffness: 300, damping: 31, mass: 0.9 } as const

export const staggerStep = 0.028
export const staggerCap = 8

/** Entrance props for a small block: fade + 8px rise, optionally staggered by index. */
export function entrance(index = 0) {
  return {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: 0.24,
      ease: easeOut,
      delay: Math.min(index, staggerCap) * staggerStep
    }
  }
}
