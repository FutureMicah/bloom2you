import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Props {
  value: number;
  format?: (n: number) => string;
  duration?: number;
  className?: string;
  /** Flash green/red and emit a particle trail on change. */
  signalDirection?: boolean;
}

/**
 * Precision mechanical counter: digits roll to their new value, increases emit
 * an upward golden trail and decreases a soft downward dust.
 */
export default function RollingNumber({
  value,
  format,
  duration = 900,
  className,
  signalDirection = true,
}: Props) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const [dir, setDir] = useState<0 | 1 | -1>(0);
  const fromRef = useRef(value);
  const rafRef = useRef<number>();

  useEffect(() => {
    if (reduce) {
      setDisplay(value);
      return;
    }
    const from = fromRef.current;
    if (from === value) return;
    if (signalDirection) {
      setDir(value > from ? 1 : -1);
      window.setTimeout(() => setDir(0), 1200);
    }
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 4);
      setDisplay(from + (value - from) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else fromRef.current = value;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      fromRef.current = value;
    };
  }, [value, duration, reduce, signalDirection]);

  const text = format ? format(display) : display.toFixed(2);

  return (
    <span
      className={cn(
        "num-tabular relative inline-flex transition-colors duration-500",
        dir === 1 && "text-success",
        dir === -1 && "text-danger",
        className,
      )}
    >
      {text.split("").map((ch, i) => (
        <span
          key={`${i}-${ch}`}
          className={/\d/.test(ch) && !reduce ? "inline-block animate-digit-roll" : "inline-block"}
          style={{ animationDelay: `${i * 18}ms` }}
        >
          {ch}
        </span>
      ))}
      {dir !== 0 && !reduce && (
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute -right-3 top-1/2 h-1.5 w-1.5 rounded-full",
            dir === 1 ? "bg-premium animate-spark-up" : "bg-danger animate-spark-down",
          )}
        />
      )}
    </span>
  );
}
