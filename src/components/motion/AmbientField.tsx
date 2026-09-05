import { useEffect, useRef } from "react";
import { getPerfTier, particleBudget, prefersReducedMotion } from "@/lib/motion";

interface Orb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hue: number;
  a: number;
}

/**
 * Global ambient layer: drifting light orbs with real inertia that react to
 * cursor proximity (desktop) or device tilt (mobile/tablet), plus a slow
 * "heartbeat" pulse of light every ~10s. Fully GPU-friendly canvas, disabled
 * for reduced-motion and low-power devices.
 */
export default function AmbientField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const count = particleBudget();
    if (!count) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, getPerfTier() === "high" ? 2 : 1.5);
    let w = 0;
    let h = 0;

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const orbs: Orb[] = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.14,
      vy: (Math.random() - 0.5) * 0.14,
      r: 24 + Math.random() * 90,
      hue: Math.random() > 0.7 ? 45 : 145, // gold accents amongst the green
      a: 0.05 + Math.random() * 0.08,
    }));

    const pointer = { x: -9999, y: -9999 };
    const tilt = { x: 0, y: 0 };

    const onMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
    };
    const onLeave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };
    const onTilt = (e: DeviceOrientationEvent) => {
      tilt.x = ((e.gamma ?? 0) / 45) * 0.06;
      tilt.y = ((e.beta ?? 0) / 90) * 0.06;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);
    window.addEventListener("deviceorientation", onTilt);

    let raf = 0;
    let running = true;
    const start = performance.now();

    const frame = (now: number) => {
      if (!running) return;
      const t = (now - start) / 1000;
      // Heartbeat pulse every ~10s, a soft global brightening.
      const beat = Math.max(0, Math.sin((t / 10) * Math.PI * 2)) ** 8;

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";

      for (const o of orbs) {
        o.vx += tilt.x * 0.02;
        o.vy += tilt.y * 0.02;

        // Cursor proximity gently parts the field.
        const dx = o.x - pointer.x;
        const dy = o.y - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 200 * 200) {
          const f = (1 - Math.sqrt(d2) / 200) * 0.04;
          o.vx += dx * f * 0.02;
          o.vy += dy * f * 0.02;
        }

        o.vx *= 0.992;
        o.vy *= 0.992;
        o.x += o.vx;
        o.y += o.vy;

        if (o.x < -o.r) o.x = w + o.r;
        if (o.x > w + o.r) o.x = -o.r;
        if (o.y < -o.r) o.y = h + o.r;
        if (o.y > h + o.r) o.y = -o.r;

        const alpha = o.a * (1 + beat * 0.9);
        const g = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        g.addColorStop(0, `hsla(${o.hue}, 90%, 60%, ${alpha})`);
        g.addColorStop(1, `hsla(${o.hue}, 90%, 60%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalCompositeOperation = "source-over";
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onVisibility = () => {
      if (document.hidden) {
        running = false;
        cancelAnimationFrame(raf);
      } else if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("deviceorientation", onTilt);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 opacity-70 motion-reduce:hidden"
    />
  );
}
