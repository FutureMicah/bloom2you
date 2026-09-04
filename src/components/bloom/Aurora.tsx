/** Ambient animated background glow used behind app surfaces. */
export default function Aurora() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute -top-40 -left-32 h-[38rem] w-[38rem] rounded-full bg-primary/20 blur-[120px] animate-aurora" />
      <div
        className="absolute top-1/3 -right-40 h-[32rem] w-[32rem] rounded-full bg-premium/15 blur-[130px] animate-aurora"
        style={{ animationDelay: "-6s" }}
      />
      <div
        className="absolute -bottom-48 left-1/4 h-[30rem] w-[30rem] rounded-full bg-success/15 blur-[130px] animate-aurora"
        style={{ animationDelay: "-12s" }}
      />
      <div className="absolute inset-0 opacity-[0.05] bg-grid-fade" />
    </div>
  );
}
