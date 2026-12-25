import { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** Copies text and confirms it with a toast. */
export const copyText = async (text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`Copied ${label}`);
    return true;
  } catch (cause) {
    console.error("Could not copy.", cause);
    toast.error("Could not copy.");
    return false;
  }
};

const COPIED_MS = 1500;

/** Copies, then reports `copied` for a moment so the icon can confirm it. */
export const useCopyFeedback = () => {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const copy = async (text: string, label: string) => {
    if (!(await copyText(text, label))) return;
    clearTimeout(timer.current);
    setCopied(true);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  };

  return { copied, copy };
};

/** A copy icon that swaps to a check while `copied`. */
export const CopyStateIcon = ({
  copied,
  className,
}: {
  copied: boolean;
  className?: string;
}) => (
  <AnimatePresence initial={false} mode="popLayout">
    <motion.span
      key={copied ? "check" : "copy"}
      aria-hidden
      initial={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, scale: 0.5, filter: "blur(2px)" }}
      transition={{ type: "spring", bounce: 0.3, duration: 0.3 }}
      className="flex"
    >
      {copied ? (
        <Check className={className} strokeWidth={2.5} />
      ) : (
        <Copy className={className} />
      )}
    </motion.span>
  </AnimatePresence>
);

export const formatShare = (share: number) =>
  share >= 0.1 ? `${Math.round(share * 100)}%` : `${(share * 100).toFixed(1)}%`;

/** Dark text on light colours, light text on dark ones (by OKLCH lightness). */
export const readableTextClass = (lightness: number) =>
  lightness > 0.62 ? "text-black/75" : "text-white/85";

type AnalysisSectionProps = {
  title: string;
  count?: number;
  description?: string;
  children: ReactNode;
  className?: string;
};

export const AnalysisSection = ({
  title,
  count,
  description,
  children,
  className,
}: AnalysisSectionProps) => (
  <section className={cn("flex flex-col gap-3", className)}>
    <header className="flex items-baseline gap-2">
      <h3 className="text-base leading-none font-semibold">
        {title}
        <span className="text-primary">.</span>
      </h3>
      {count !== undefined && (
        <span className="text-xs text-muted-foreground tabular-nums">
          {count}
        </span>
      )}
      {description && (
        <span className="ml-auto text-xs text-muted-foreground">
          {description}
        </span>
      )}
    </header>
    {children}
  </section>
);

export const SubHeading = ({ children }: { children: ReactNode }) => (
  <h4 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
    {children}
  </h4>
);
