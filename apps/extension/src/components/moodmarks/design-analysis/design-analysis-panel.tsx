import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import { motion } from "motion/react";
import { useStore } from "@nanostores/react";
import { toast } from "sonner";
import { ChevronDown, Download, RotateCw, ScanSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { runEditViewAnalysis } from "@/lib/analysis/edit-view-runner";
import {
  EXPORT_FORMATS,
  exportAnalysis,
  type ExportFormat,
} from "@/lib/analysis/export";
import { isAnalysisStale } from "@/lib/analysis/storage";
import type { AnalysisSource, DesignAnalysis } from "@/lib/analysis/types";
import { cn } from "@/lib/utils";
import { $analyses } from "@/stores/analysis";
import type { Bookmark } from "@/types";
import {
  GradientsSection,
  PaletteSection,
  TokensSection,
  TypographySection,
} from "./design-sections";
import { CopyStateIcon, useCopyFeedback } from "./shared";
import { StackSection } from "./stack-section";

const SOURCE_LABELS: Record<AnalysisSource, string> = {
  tab: "the open tab",
  preview: "the live preview",
  "background-tab": "a background tab",
};

const relativeTime = new Intl.RelativeTimeFormat(undefined, {
  numeric: "auto",
});

const TIME_STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60 * 1000],
  ["month", 30 * 24 * 60 * 60 * 1000],
  ["week", 7 * 24 * 60 * 60 * 1000],
  ["day", 24 * 60 * 60 * 1000],
  ["hour", 60 * 60 * 1000],
  ["minute", 60 * 1000],
];

const formatAge = (timestamp: number) => {
  const elapsed = timestamp - Date.now();
  for (const [unit, size] of TIME_STEPS) {
    if (Math.abs(elapsed) >= size)
      return relativeTime.format(Math.round(elapsed / size), unit);
  }
  return "just now";
};

type RunState =
  | { status: "idle" }
  | { status: "running" }
  | { status: "error"; message: string };

const FILE_EXTENSIONS: Record<ExportFormat, string> = {
  css: "css",
  tailwind: "css",
  json: "json",
};

const fileSlug = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "").replace(/\W+/g, "-");
  } catch {
    return "design";
  }
};

/** Previews each export format before it's copied or downloaded. */
const ExportPreview = ({ analysis }: { analysis: DesignAnalysis }) => {
  const [format, setFormat] = useState<ExportFormat>("css");
  const { copied, copy } = useCopyFeedback();
  const code = exportAnalysis(analysis, format);
  const label =
    EXPORT_FORMATS.find((item) => item.value === format)?.label ?? format;

  const handleDownload = () => {
    const blob = new Blob([code], {
      type: format === "json" ? "application/json" : "text/css",
    });
    const href = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = href;
    link.download = `${fileSlug(analysis.pageUrl)}-${format}.${FILE_EXTENSIONS[format]}`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  };

  return (
    <div className="flex flex-col gap-3">
      <div role="tablist" className="flex gap-4 border-b border-border">
        {EXPORT_FORMATS.map(({ value, label: tabLabel }) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={format === value}
            onClick={() => setFormat(value)}
            className={cn(
              "relative pb-2 text-sm font-medium transition-colors outline-none focus-visible:text-foreground",
              format === value
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tabLabel}
            {format === value && (
              <motion.span
                layoutId="export-tab-underline"
                transition={{ type: "spring", bounce: 0.15, duration: 0.35 }}
                className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-foreground"
              />
            )}
          </button>
        ))}
      </div>
      <div className="relative">
        <ScrollArea className="h-72 rounded-lg border border-border bg-foreground/5">
          <pre className="p-3 pr-24 font-mono text-[0.7rem] leading-relaxed break-all whitespace-pre-wrap">
            {code}
          </pre>
        </ScrollArea>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => void copy(code, label)}
          className="absolute top-2 right-4"
        >
          <CopyStateIcon copied={copied} className="size-3.5" />
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <div className="flex justify-end">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleDownload}
        >
          <Download data-icon="inline-start" />
          Download
        </Button>
      </div>
    </div>
  );
};

const ExportMenu = ({ analysis }: { analysis: DesignAnalysis | null }) => {
  // Portaled into the edit dialog: outside it, the dialog's scroll lock
  // swallows the wheel.
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const handleTriggerRef = useCallback((node: HTMLButtonElement | null) => {
    if (node) setContainer(node.closest<HTMLElement>("[role=dialog]"));
  }, []);

  return (
    <Popover modal={false}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={!analysis}
          title="Preview and export the design as code"
          ref={handleTriggerRef}
        >
          <Download data-icon="inline-start" />
          Export
          <ChevronDown data-icon="inline-end" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        collisionPadding={12}
        container={container}
        className="w-[min(34rem,calc(100vw-2rem))] p-3"
      >
        {analysis && <ExportPreview analysis={analysis} />}
      </PopoverContent>
    </Popover>
  );
};

const AnalysisSkeleton = () => (
  <div aria-hidden className="flex animate-pulse flex-col gap-6">
    <div className="flex flex-wrap gap-1.5">
      {[64, 88, 72, 96, 60, 80].map((width) => (
        <span
          key={width}
          className="h-7 rounded-full bg-foreground/10"
          style={{ width }}
        />
      ))}
    </div>
    <div className="grid grid-cols-4 gap-1.5">
      {Array.from({ length: 8 }, (_, index) => (
        <span key={index} className="h-16 rounded-lg bg-foreground/10" />
      ))}
    </div>
    <div className="flex flex-col gap-1.5">
      {[0, 1, 2].map((index) => (
        <span key={index} className="h-14 rounded-lg bg-foreground/10" />
      ))}
    </div>
  </div>
);

const AnalysisMessage = ({
  title,
  children,
  action,
}: {
  title: string;
  children: string;
  action?: { label: string; onClick: () => void };
}) => (
  <div className="flex flex-col items-center gap-3 py-16 text-center">
    <ScanSearch className="size-8 text-muted-foreground" />
    <div className="flex flex-col gap-1">
      <p className="font-medium">{title}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{children}</p>
    </div>
    {action && (
      <Button type="button" variant="secondary" onClick={action.onClick}>
        {action.label}
      </Button>
    )}
  </div>
);

type DesignAnalysisPanelProps = {
  bookmark: Bookmark;
  /** Its tab is showing: only then may it start an analysis by itself. */
  active: boolean;
};

/**
 * The bookmark's saved design analysis. Opening it runs a new one when the
 * saved one is missing, older than 30 days, or for another URL.
 */
export const DesignAnalysisPanel = ({
  bookmark,
  active,
}: DesignAnalysisPanelProps) => {
  const analyses = useStore($analyses);
  const analysis = analyses?.[bookmark.id] ?? null;
  const isStale = analyses !== null && isAnalysisStale(analysis, bookmark.url);
  const [runState, setRunState] = useState<RunState>({ status: "idle" });
  const isRunning = runState.status === "running";
  const autoRunStartedRef = useRef(false);

  const handleRefresh = async () => {
    if (isRunning) return;
    setRunState({ status: "running" });
    const response = await runEditViewAnalysis(bookmark.id, bookmark.url);
    if (response.ok) {
      setRunState({ status: "idle" });
      return;
    }
    setRunState({ status: "error", message: response.error });
    // With an older analysis still on screen, the error is only a toast.
    if (analysis)
      toast.error(`Could not refresh the analysis. ${response.error}`);
  };

  const startAutoRun = useEffectEvent(() => {
    autoRunStartedRef.current = true;
    void handleRefresh();
  });

  // Waits for the saved analyses to load and the tab to show, then runs
  // once if the saved analysis is missing or stale.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- starts a stale analysis once the tab becomes active
  useEffect(() => {
    if (active && isStale && !autoRunStartedRef.current) startAutoRun();
  }, [active, isStale]);

  const status = isRunning
    ? analysis
      ? "Updating…"
      : "Analysing…"
    : analysis
      ? `Analysed ${formatAge(analysis.analyzedAt)}`
      : "Not analysed yet";

  return (
    <div className="flex min-h-0 flex-1 flex-col" data-vaul-no-drag>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-8">
        <div className="sticky top-0 z-10 -mx-4 mb-2 flex items-center gap-2 bg-(--panel)/70 px-4 py-2.5 backdrop-blur-md">
          <span
            className="min-w-0 flex-1 truncate text-xs text-muted-foreground"
            aria-live="polite"
            title={
              analysis
                ? `Read from ${SOURCE_LABELS[analysis.source]} on ${new Date(analysis.analyzedAt).toLocaleString()}: ${analysis.pageUrl}`
                : undefined
            }
          >
            {status}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Analyse again"
            title="Analyse again"
            disabled={isRunning}
            onClick={() => void handleRefresh()}
          >
            <RotateCw className={cn(isRunning && "animate-spin")} />
          </Button>
          <ExportMenu analysis={analysis} />
        </div>
        {analysis ? (
          <div className="flex flex-col gap-8">
            <StackSection stack={analysis.stack} />
            <PaletteSection palette={analysis.palette} />
            <TypographySection
              fonts={analysis.fonts}
              typeScale={analysis.typeScale}
            />
            <GradientsSection gradients={analysis.gradients} />
            <TokensSection tokens={analysis.tokens} />
          </div>
        ) : runState.status === "error" ? (
          <AnalysisMessage
            title="Couldn't analyse this site"
            action={{ label: "Try again", onClick: () => void handleRefresh() }}
          >
            {runState.message}
          </AnalysisMessage>
        ) : isRunning || analyses === null || isStale ? (
          <AnalysisSkeleton />
        ) : null}
      </div>
    </div>
  );
};
