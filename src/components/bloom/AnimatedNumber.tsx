import RollingNumber from "@/components/motion/RollingNumber";

interface Props {
  value: number;
  /** Rendered string for a given animated value. */
  format?: (n: number) => string;
  duration?: number;
  className?: string;
}

/**
 * Smoothly counts/rolls to a new numeric value (balances, prices, KPIs).
 * Backed by the mechanical-counter RollingNumber so every existing usage
 * inherits digit rolls and direction cues.
 */
export default function AnimatedNumber({ value, format, duration = 700, className }: Props) {
  return <RollingNumber value={value} format={format} duration={duration} className={className} />;
}
