import { motion } from "framer-motion";

export default function Logo({ size = 36 }: { size?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 15 }}
        className="relative grid place-items-center rounded-2xl bg-gradient-hero text-white shadow-glow"
        style={{ width: size, height: size }}
      >
        <svg viewBox="0 0 24 24" width={size * 0.55} height={size * 0.55} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3c-2 4-6 5-6 10a6 6 0 0 0 12 0c0-5-4-6-6-10z" />
        </svg>
      </motion.div>
      <div className="leading-none">
        <div className="font-display text-xl font-extrabold tracking-tight text-foreground">Bloom</div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Wealth · Trade · Grow</div>
      </div>
    </div>
  );
}