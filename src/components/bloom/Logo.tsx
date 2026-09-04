import { motion } from "framer-motion";
import logoAsset from "@/assets/bloom-logo.png.asset.json";

export default function Logo({ size = 36, showWordmark = true }: { size?: number; showWordmark?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <motion.div
        initial={{ scale: 0.9, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        whileHover={{ scale: 1.06, rotate: 3 }}
        transition={{ type: "spring", stiffness: 220, damping: 15 }}
        className="relative grid place-items-center rounded-2xl shadow-glow overflow-hidden"
        style={{ width: size, height: size }}
      >
        <span aria-hidden className="absolute inset-0 rounded-2xl bg-primary/25 blur-lg animate-glow-pulse" />
        <img
          src={logoAsset.url}
          alt="Bloom logo"
          width={size}
          height={size}
          loading="eager"
          decoding="async"
          className="relative h-full w-full object-cover rounded-2xl"
        />
      </motion.div>
      {showWordmark && (
        <div className="leading-none">
          <div className="font-display text-xl font-extrabold tracking-tight text-foreground">Bloom</div>
          <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Wealth · Trade · Grow</div>
        </div>
      )}
    </div>
  );
}
