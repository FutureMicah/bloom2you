import { motion } from "framer-motion";

export default function BrandLoader({ label = "Loading Bloom" }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background">
      <div className="flex flex-col items-center gap-5">
        <motion.div
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 180, damping: 14 }}
          className="relative grid h-20 w-20 place-items-center rounded-[1.5rem] bg-gradient-hero text-primary-foreground shadow-glow"
        >
          <motion.span
            aria-hidden
            className="absolute inset-0 rounded-[1.5rem] bg-gradient-hero opacity-40 blur-xl"
            animate={{ opacity: [0.25, 0.6, 0.25], scale: [1, 1.12, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
          <svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M12 3c-2 4-6 5-6 10a6 6 0 0 0 12 0c0-5-4-6-6-10z" />
          </svg>
        </motion.div>
        <div className="h-1 w-40 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full w-1/3 rounded-full bg-gradient-hero"
            animate={{ x: ["-120%", "320%"] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <p className="text-xs uppercase tracking-[0.28em] text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}
