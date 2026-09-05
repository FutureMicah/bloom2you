import { forwardRef, useCallback, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { haptic, springs } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface Ripple {
  id: number;
  x: number;
  y: number;
}

type PressableProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onAnimationStart" | "onAnimationEnd" | "onAnimationIteration" | "onDrag" | "onDragStart" | "onDragEnd"
> & {
  /** Renders a crystalline ripple from the touch point. */
  ripple?: boolean;
};

/**
 * Multi-stage button response: press compresses, emits an expanding
 * crystalline ripple, then rebounds with elastic overshoot plus a haptic tick.
 */
const Pressable = forwardRef<HTMLButtonElement, PressableProps>(
  ({ className, children, ripple = true, onPointerDown, ...props }, ref) => {
    const reduce = useReducedMotion();
    const [ripples, setRipples] = useState<Ripple[]>([]);
    const idRef = useRef(0);

    const handleDown = useCallback(
      (e: React.PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(e);
        haptic(8);
        if (!ripple || reduce) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const id = idRef.current++;
        setRipples((r) => [...r, { id, x: e.clientX - rect.left, y: e.clientY - rect.top }]);
        window.setTimeout(() => setRipples((r) => r.filter((p) => p.id !== id)), 650);
      },
      [onPointerDown, ripple, reduce],
    );

    return (
      <motion.button
        ref={ref}
        {...(props as React.ComponentProps<typeof motion.button>)}
        onPointerDown={handleDown}
        whileTap={reduce ? undefined : { scale: 0.955, y: 1 }}
        whileHover={reduce ? undefined : { scale: 1.02 }}
        transition={springs.rebound as never}
        className={cn("relative overflow-hidden will-change-transform", className)}
      >
        {children}
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden
            className="pointer-events-none absolute rounded-full bg-primary/35 animate-crystal-ripple"
            style={{ left: r.x, top: r.y, width: 12, height: 12, marginLeft: -6, marginTop: -6 }}
          />
        ))}
      </motion.button>
    );
  },
);
Pressable.displayName = "Pressable";

export default Pressable;
