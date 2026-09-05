/**
 * Shared motion primitives: device capability tiering, spring presets and haptics.
 * Everything here is safe on the server-less client and respects reduced motion.
 */

export type PerfTier = "low" | "medium" | "high";

let cachedTier: PerfTier | null = null;

/** Detects roughly how much animation the current device can afford. */
export function getPerfTier(): PerfTier {
  if (cachedTier) return cachedTier;
  if (typeof window === "undefined") return "medium";

  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduce) return (cachedTier = "low");

  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches;
  const small = window.innerWidth < 768;

  if (cores <= 4 && (mem <= 4 || (coarse && small))) return (cachedTier = "low");
  if (cores >= 8 && mem >= 8 && !small) return (cachedTier = "high");
  return (cachedTier = "medium");
}

/** Particle budget scaled to the device. */
export function particleBudget(): number {
  return { low: 0, medium: 14, high: 30 }[getPerfTier()];
}

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Spring presets tuned to feel physical rather than bouncy-cartoonish. */
export const springs = {
  press: { type: "spring", stiffness: 620, damping: 26, mass: 0.6 },
  rebound: { type: "spring", stiffness: 380, damping: 18, mass: 0.7 },
  sheet: { type: "spring", stiffness: 260, damping: 28, mass: 0.9 },
  glide: { type: "spring", stiffness: 180, damping: 24 },
} as const;

export const easeLux = [0.22, 1, 0.36, 1] as const;

/** Short haptic tick where the platform supports it. */
export function haptic(pattern: number | number[] = 8) {
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate?.(pattern);
  } catch {
    /* unsupported */
  }
}
