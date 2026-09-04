import { motion } from "framer-motion";
import logoAsset from "@/assets/bloom-logo.png.asset.json";

export default function BrandLoader({ label = "Loading Bloom" }: { label?: string }) {
  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-background">
      <div className="flex flex-col items-center gap-6">
        <div className="relative grid h-28 w-28 place-items-center">
          {/* Pulsing orbit rings */}
          {[0, 0.5, 1].map((d) => (
            <motion.span
              key={d}
              aria-hidden
              className="absolute inset-0 rounded-full border border-primary/40"
              animate={{ scale: [0.8, 1.6], opacity: [0.55, 0] }}
              transition={{ duration: 2.2, repeat: Infinity, delay: d, ease: "easeOut" }}
            />
          ))}
          <motion.span
            aria-hidden
            className="absolute inset-2 rounded-[1.75rem] bg-primary/30 blur-2xl"
            animate={{ opacity: [0.3, 0.75, 0.3], scale: [1, 1.15, 1] }}
            transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.img
            src={logoAsset.url}
            alt="Bloom"
            width={88}
            height={88}
            className="relative h-[88px] w-[88px] rounded-[1.5rem] object-cover shadow-glow"
            initial={{ scale: 0.8, opacity: 0, rotateY: -40 }}
            animate={{ scale: 1, opacity: 1, rotateY: [0, 12, 0, -12, 0] }}
            transition={{ scale: { type: "spring", stiffness: 180, damping: 14 }, rotateY: { duration: 6, repeat: Infinity, ease: "easeInOut" } }}
          />
        </div>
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
