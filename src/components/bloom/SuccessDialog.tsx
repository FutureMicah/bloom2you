import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Check } from "lucide-react";
import { motion } from "framer-motion";

interface Props {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  cta?: string;
}

export default function SuccessDialog({ open, onClose, title = "Successful", description = "Your action completed successfully.", cta = "Done" }: Props) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-sm rounded-3xl border-0 p-0 overflow-hidden bg-card">
        <div className="px-8 pt-10 pb-6 flex flex-col items-center text-center">
          <motion.div
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
            className="relative h-24 w-24 grid place-items-center"
          >
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-success/40">
              <path
                fill="currentColor"
                d="M50 4c6 0 9 5 14 6s10-2 15 1 5 9 9 12 10 4 12 9-2 10-1 15-6 9-6 14 5 9 6 14-7 9-12 10-9-2-14-1-9 6-14 6-9-7-14-6-10 5-15 1-5-9-9-12-10-4-12-9 2-10 1-15-6-9-6-14 7-9 12-10 9 2 14 1 9-6 14-6z"
              />
            </svg>
            <Check className="relative h-10 w-10 text-success-foreground" strokeWidth={3} />
          </motion.div>
          <h3 className="mt-6 text-2xl font-extrabold tracking-tight">{title}</h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-[260px]">{description}</p>
        </div>
        <div className="px-6 pb-6">
          <button
            onClick={onClose}
            className="w-full py-3.5 rounded-2xl bg-foreground text-background font-bold text-sm hover:opacity-90 transition-opacity"
          >
            {cta}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}