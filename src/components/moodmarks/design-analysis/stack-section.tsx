import { createContext, useContext, useEffect, useId, useState } from "react";
import { useStore } from "@nanostores/react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ExternalLink } from "lucide-react";
import { navPopoverContentClassName } from "@/components/bottom-nav/base/nav-popover";
import { getTechIconUrl } from "@/lib/analysis/tech-source";
import type { DetectedTech } from "@/lib/analysis/types";
import { cn } from "@/lib/utils";
import { $groupStack } from "@/stores/analysis";
import { AnalysisSection } from "./shared";

/** The card's width and its gap below the badge. */
const CARD_WIDTH = 320;
const CARD_GAP = 6;

type Anchor = { top: number; left: number };

/** Below the badge, inside the list's box. */
const anchorBelow = (badge: HTMLElement): Anchor => {
  const containerWidth = badge.offsetParent?.clientWidth ?? CARD_WIDTH;
  return {
    top: badge.offsetTop + badge.offsetHeight + CARD_GAP,
    left: Math.max(0, Math.min(badge.offsetLeft, containerWidth - CARD_WIDTH)),
  };
};

/**
 * Changes only when a card opens or closes. The shared layout parts measure
 * on that alone, so resizing the panel moves badges instantly instead of
 * springing them after it.
 */
const MorphKeyContext = createContext("closed");

const MORPH = { type: "spring", bounce: 0.15, duration: 0.4 } as const;

/**
 * True when a logo's visible pixels are mostly dark, so it would vanish on
 * the black tile. jsDelivr allows CORS, so the canvas stays readable.
 */
const isDarkLogo = (image: HTMLImageElement) => {
  const size = 24;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return false;
  try {
    context.drawImage(image, 0, 0, size, size);
    const { data } = context.getImageData(0, 0, size, size);
    let weight = 0;
    let light = 0;
    for (let index = 0; index < data.length; index += 4) {
      const alpha = (data[index + 3] ?? 0) / 255;
      if (alpha < 0.1) continue;
      const luminance =
        (0.2126 * (data[index] ?? 0) +
          0.7152 * (data[index + 1] ?? 0) +
          0.0722 * (data[index + 2] ?? 0)) /
        255;
      weight += alpha;
      light += luminance * alpha;
    }
    return weight > 0 && light / weight < 0.25;
  } catch {
    return false;
  }
};

/**
 * The tech's icon on a black tile. Mostly dark logos (Next.js, Vercel) are
 * inverted so they stay visible. Without an icon, or when it fails to load
 * (offline), its first letter.
 */
const TechIcon = ({
  tech,
  className,
}: {
  tech: DetectedTech;
  className?: string;
}) => {
  const [failed, setFailed] = useState(false);
  const [dark, setDark] = useState(false);
  const src = getTechIconUrl(tech.icon);

  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden bg-black p-0.5 text-[0.6rem] font-semibold text-white/80 ring-1 ring-white/10",
        className,
      )}
    >
      {src && !failed ? (
        <img
          src={src}
          alt=""
          crossOrigin="anonymous"
          loading="lazy"
          decoding="async"
          onLoad={(event) => setDark(isDarkLogo(event.currentTarget))}
          onError={() => setFailed(true)}
          className={cn("size-full object-contain", dark && "invert")}
        />
      ) : (
        tech.name.charAt(0).toUpperCase()
      )}
    </span>
  );
};

const confidenceBadge = (confidence: number) => {
  if (confidence >= 100)
    return {
      label: "Confident",
      className: "bg-emerald-500/15 text-emerald-300 ring-emerald-400/25",
    };
  if (confidence >= 75)
    return {
      label: `Likely · ${confidence}%`,
      className: "bg-amber-500/15 text-amber-300 ring-amber-400/25",
    };
  return {
    label: `Possible · ${confidence}%`,
    className: "bg-orange-500/15 text-orange-300 ring-orange-400/25",
  };
};

/** Shared layout ids: the badge's tile, icon and name morph into the card. */
const morphIds = (scope: string, tech: DetectedTech) => ({
  surface: `${scope}-${tech.name}-surface`,
  icon: `${scope}-${tech.name}-icon`,
  name: `${scope}-${tech.name}-name`,
});

const TechCard = ({
  tech,
  scope,
  anchor,
}: {
  tech: DetectedTech;
  scope: string;
  anchor: Anchor;
}) => {
  const ids = morphIds(scope, tech);
  const morphKey = useContext(MorphKeyContext);
  const confidence = confidenceBadge(tech.confidence);

  return (
    <motion.div
      layoutId={ids.surface}
      layoutDependency={morphKey}
      transition={MORPH}
      role="dialog"
      aria-label={tech.name}
      tabIndex={-1}
      ref={(node) => node?.focus({ preventScroll: true })}
      className={cn(
        navPopoverContentClassName,
        "absolute z-20 flex w-full max-w-80 flex-col gap-2.5 p-3 text-xs outline-none",
      )}
      data-tech-popover=""
      style={{ borderRadius: 12, top: anchor.top, left: anchor.left }}
    >
      <div className="flex items-start gap-2.5">
        <motion.span
          layoutId={ids.icon}
          layoutDependency={morphKey}
          transition={MORPH}
        >
          <TechIcon tech={tech} className="size-9 rounded-md p-1 text-sm" />
        </motion.span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <motion.span
            layoutId={ids.name}
            layoutDependency={morphKey}
            transition={MORPH}
            className="w-fit truncate text-sm font-medium text-[#EDEBDD]"
          >
            {tech.name}
            {tech.version && (
              <span className="ml-1.5 font-normal text-[#D1CFC0]/60">
                {tech.version}
              </span>
            )}
          </motion.span>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-wrap items-center gap-1.5"
          >
            {tech.categories.length > 0 && (
              <span className="text-[#D1CFC0]/60">
                {tech.categories.join(" · ")}
              </span>
            )}
            <span
              className={cn(
                "rounded-full px-1.5 py-px text-[0.62rem] font-medium tabular-nums ring-1 ring-inset",
                confidence.className,
              )}
            >
              {confidence.label}
            </span>
          </motion.div>
        </div>
        {tech.website && (
          <motion.a
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            href={tech.website}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${tech.name} website`}
            title="Website"
            className="flex size-7 shrink-0 items-center justify-center rounded-md text-[#D1CFC0]/70 transition-colors hover:bg-white/10 hover:text-[#EDEBDD]"
          >
            <ExternalLink className="size-3.5" />
          </motion.a>
        )}
      </div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: 0.08 } }}
        exit={{ opacity: 0, transition: { duration: 0.08 } }}
        className="flex flex-col gap-2.5"
      >
        {tech.description && (
          <p className="leading-relaxed text-[#D1CFC0]/85">
            {tech.description}
          </p>
        )}
        <div className="flex flex-col gap-1">
          <span className="text-[0.65rem] font-medium tracking-wide text-[#D1CFC0]/50 uppercase">
            Detected via
          </span>
          <ul className="flex flex-col gap-0.5 font-mono text-[0.68rem] text-[#D1CFC0]/75">
            {tech.evidence.map((item) => (
              <li key={item} className="truncate" title={item}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
    </motion.div>
  );
};

const TechBadge = ({
  tech,
  scope,
  open,
  onToggle,
}: {
  tech: DetectedTech;
  scope: string;
  open: boolean;
  onToggle: (badge: HTMLElement) => void;
}) => {
  const ids = morphIds(scope, tech);
  const morphKey = useContext(MorphKeyContext);

  // The badge's parts stay mounted with the card's shared ids, like
  // SmoothUI's job listing: the card takes over as lead when it opens
  // (Motion hides the badge parts), and on close the badge becomes lead
  // again and morphs from the card's last box.
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={`${tech.name}${tech.version ? ` ${tech.version}` : ""}${tech.categories.length > 0 ? `, ${tech.categories.join(", ")}` : ""}`}
      data-tech-badge=""
      onClick={(event) => onToggle(event.currentTarget)}
      className="group/badge relative flex h-7 max-w-full items-center gap-1.5 py-1 pr-2.5 pl-1 text-xs font-medium outline-none"
    >
      <motion.span
        layoutId={ids.surface}
        layoutDependency={morphKey}
        transition={MORPH}
        aria-hidden
        className="absolute inset-0 border border-border bg-foreground/5 transition-colors group-hover/badge:bg-foreground/10 group-focus-visible/badge:ring-2 group-focus-visible/badge:ring-ring/40"
        style={{ borderRadius: 999 }}
      />
      <motion.span
        layoutId={ids.icon}
        layoutDependency={morphKey}
        transition={MORPH}
        className="relative"
      >
        <TechIcon tech={tech} className="size-5 rounded-full p-[3px]" />
      </motion.span>
      <motion.span
        layoutId={ids.name}
        layoutDependency={morphKey}
        transition={MORPH}
        className="relative truncate"
      >
        {tech.name}
      </motion.span>
      {tech.version && (
        <span
          className={cn(
            "relative font-normal text-muted-foreground transition-opacity",
            open && "opacity-0",
          )}
        >
          {tech.version}
        </span>
      )}
    </button>
  );
};

type StackGroup = { label: string | null; techs: DetectedTech[] };

/** Category groups in the stack's order (by category priority). */
const groupByCategory = (stack: DetectedTech[]): StackGroup[] => {
  const groups = new Map<string, DetectedTech[]>();
  for (const tech of stack) {
    const categories = tech.categories.length > 0 ? tech.categories : ["Other"];
    for (const category of categories) {
      const techs = groups.get(category) ?? [];
      techs.push(tech);
      groups.set(category, techs);
    }
  }
  return [...groups].map(([label, techs]) => ({ label, techs }));
};

/**
 * Two columns, each group placed in the shorter one (by badge count), so
 * columns stay even without rows lining up like a grid.
 */
const splitColumns = (groups: StackGroup[]): StackGroup[][] => {
  const columns: StackGroup[][] = [[], []];
  const heights = [0, 0];
  for (const group of groups) {
    const index = (heights[0] ?? 0) <= (heights[1] ?? 0) ? 0 : 1;
    columns[index]?.push(group);
    // In a half-width column most badges take a row each; a heading and
    // the gap below it weigh about one and a half.
    heights[index] = (heights[index] ?? 0) + 1.5 + group.techs.length;
  }
  return columns;
};

export const StackSection = ({ stack }: { stack: DetectedTech[] }) => {
  const scope = useId();
  const grouped = useStore($groupStack);
  // A tech in several groups has a badge in each: the scope tells them apart.
  const [open, setOpen] = useState<{
    name: string;
    scope: string;
    anchor: Anchor;
  } | null>(null);
  const openTech = stack.find((tech) => tech.name === open?.name);
  const isOpen = open !== null;
  const columns: StackGroup[][] = grouped
    ? splitColumns(groupByCategory(stack))
    : [[{ label: null, techs: stack }]];

  // Like a popover: any press outside the card and its badges closes it,
  // and that press still reaches what it hit. Escape closes only the card:
  // caught on window in capture, before the edit dialog's own document
  // listener would close the whole dialog. Window and document listeners
  // have no React equivalent, hence the effect.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- closes the open popover on outside pointer down on the document or Escape on the window
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target?.closest("[data-tech-popover],[data-tech-badge]")) return;
      setOpen(null);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      setOpen(null);
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    window.addEventListener("keydown", handleKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown, true);
      window.removeEventListener("keydown", handleKeyDown, true);
    };
  }, [isOpen]);

  const handleToggle = (
    name: string,
    badgeScope: string,
    badge: HTMLElement,
  ) => {
    const anchor = anchorBelow(badge);
    setOpen((current) =>
      current?.name === name && current.scope === badgeScope
        ? null
        : { name, scope: badgeScope, anchor },
    );
  };

  return (
    <AnalysisSection title="Stack" count={stack.length}>
      {stack.length > 0 ? (
        <MorphKeyContext value={open ? `${open.scope}-${open.name}` : "closed"}>
          <LayoutGroup id={scope}>
            <div
              className={cn("relative", grouped && "grid grid-cols-2 gap-x-4")}
            >
              {columns.map((groups, columnIndex) => (
                <div key={columnIndex} className="flex min-w-0 flex-col gap-4">
                  {groups.map(({ label, techs }) => {
                    const groupScope = `${scope}-${label ?? "all"}`;
                    return (
                      <div key={groupScope} className="flex flex-col gap-1.5">
                        {label && (
                          <h4 className="text-xs font-medium text-muted-foreground">
                            {label}
                          </h4>
                        )}
                        <ul className="flex flex-wrap gap-1.5">
                          {techs.map((tech) => (
                            <li key={tech.name} className="min-w-0">
                              <TechBadge
                                tech={tech}
                                scope={groupScope}
                                open={
                                  tech.name === open?.name &&
                                  groupScope === open.scope
                                }
                                onToggle={(badge) =>
                                  handleToggle(tech.name, groupScope, badge)
                                }
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              ))}
              <AnimatePresence>
                {openTech && open && (
                  <TechCard
                    key={`${open.scope}-${openTech.name}`}
                    tech={openTech}
                    scope={open.scope}
                    anchor={open.anchor}
                  />
                )}
              </AnimatePresence>
            </div>
          </LayoutGroup>
        </MorphKeyContext>
      ) : (
        <p className="text-sm text-muted-foreground">
          No known technologies found on this page.
        </p>
      )}
    </AnalysisSection>
  );
};
