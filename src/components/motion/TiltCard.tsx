import { useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  /** Max tilt in degrees. */
  intensity?: number;
  children: React.ReactNode;
}

/**
 * Realistic 3D perspective shift with a light-refraction sheen that tracks the
 * pointer. Touch devices simply get the resting state.
 */
export default function TiltCard({ intensity = 7, className, children, ...rest }: Props) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<React.CSSProperties>({});
  const [glare, setGlare] = useState({ x: 50, y: 50, o: 0 });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setStyle({
      transform: `perspective(1000px) rotateX(${(0.5 - py) * intensity}deg) rotateY(${(px - 0.5) * intensity}deg) translateZ(10px)`,
    });
    setGlare({ x: px * 100, y: py * 100, o: 0.16 });
  };

  const reset = () => {
    setStyle({ transform: "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0)" });
    setGlare((g) => ({ ...g, o: 0 }));
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      style={style}
      className={cn(
        "relative overflow-hidden transition-[transform,box-shadow] duration-300 ease-out will-change-transform",
        className,
      )}
      {...rest}
    >
      {children}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: glare.o,
          background: `radial-gradient(400px circle at ${glare.x}% ${glare.y}%, hsl(var(--primary) / 0.5), transparent 60%)`,
        }}
      />
    </div>
  );
}
