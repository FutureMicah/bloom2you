import { cn } from "@/lib/utils";

/** Growing crystalline lattice used for pending/loading states. */
export default function CrystalLoader({ className, label }: { className?: string; label?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-3", className)} role="status" aria-live="polite">
      <div className="relative h-12 w-12">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute inset-0 rotate-45 rounded-lg border border-primary/60 animate-crystal-grow"
            style={{ animationDelay: `${i * 0.28}s`, transform: `rotate(${45 + i * 15}deg)` }}
          />
        ))}
        <span className="absolute inset-3 rounded-md bg-primary/25 blur-sm animate-glow-pulse" />
      </div>
      {label && <p className="text-xs text-muted-foreground animate-fade-in">{label}</p>}
    </div>
  );
}
