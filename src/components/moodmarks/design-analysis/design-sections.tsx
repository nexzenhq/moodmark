import { useState } from "react";
import { useStore } from "@nanostores/react";
import {
  Braces,
  ChevronDown,
  ExternalLink,
  Layers,
  Palette,
  Ruler,
  Search,
  Timer,
  Type,
  type LucideIcon,
} from "lucide-react";
import {
  findGoogleFamily,
  fontSearchUrl,
  googleFontsUrl,
} from "@/lib/analysis/font-links";
import { $fontSearchTemplate } from "@/stores/analysis";
import type {
  AnalysisFont,
  AnalysisGradient,
  AnalysisTokens,
  CssVariable,
  PaletteColor,
  TokenKind,
  TypeScaleStep,
} from "@/lib/analysis/types";
import { cn } from "@/lib/utils";
import {
  AnalysisSection,
  copyText,
  CopyStateIcon,
  formatShare,
  useCopyFeedback,
  readableTextClass,
  SubHeading,
} from "./shared";

const formatOklch = ([lightness, chroma, hue]: PaletteColor["oklch"]) =>
  `oklch(${(lightness * 100).toFixed(1)}% ${chroma.toFixed(3)} ${hue.toFixed(1)})`;

const Swatch = ({
  color,
  large = false,
}: {
  color: PaletteColor;
  large?: boolean;
}) => {
  // Brand swatches already sit under a Brand heading.
  const role = color.roles.find((item) => item !== "brand");
  const oklch = formatOklch(color.oklch);
  const { copied, copy } = useCopyFeedback();

  return (
    <button
      type="button"
      title={`${color.hex} · ${oklch} · ${formatShare(color.share)} of the page. Click to copy, Shift-click for OKLCH.`}
      aria-label={`Copy ${color.hex}${role ? `, ${role}` : ""}`}
      onClick={(event) =>
        void copy(
          event.shiftKey ? oklch : color.hex,
          event.shiftKey ? oklch : color.hex,
        )
      }
      className={cn(
        "group/swatch relative flex flex-col justify-end overflow-hidden rounded-lg p-2 text-left ring-1 ring-foreground/10 transition-transform outline-none ring-inset hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring",
        large ? "h-20" : "h-16",
        readableTextClass(color.oklch[0]),
      )}
      style={{ backgroundColor: color.hex }}
    >
      <span
        className={cn(
          "absolute top-1.5 right-1.5 transition-opacity group-hover/swatch:opacity-90 group-focus-visible/swatch:opacity-90",
          copied ? "opacity-100" : "opacity-40",
        )}
      >
        <CopyStateIcon copied={copied} className="size-3" />
      </span>
      {role && (
        <span className="truncate text-[0.55rem] leading-tight font-medium opacity-70">
          {role.charAt(0).toUpperCase() + role.slice(1)}
        </span>
      )}
      <span className="font-mono text-[0.7rem] font-medium">
        {color.hex.toUpperCase()}
      </span>
    </button>
  );
};

export const PaletteSection = ({ palette }: { palette: PaletteColor[] }) => {
  if (palette.length === 0) return null;
  const brand = palette.filter((color) => color.roles.includes("brand"));
  const supporting = palette.filter((color) => !color.roles.includes("brand"));

  return (
    <AnalysisSection title="Palette" count={palette.length}>
      {brand.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <SubHeading>Brand</SubHeading>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-1.5">
            {brand.map((color) => (
              <Swatch key={color.hex} color={color} large />
            ))}
          </div>
        </div>
      )}
      {supporting.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <SubHeading>Supporting</SubHeading>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-1.5">
            {supporting.map((color) => (
              <Swatch key={color.hex} color={color} />
            ))}
          </div>
        </div>
      )}
    </AnalysisSection>
  );
};

/** The font's Google Fonts name: from the analysis, else the bundled list. */
const useGoogleFamily = (font: AnalysisFont) => {
  const [listed, setListed] = useState<{ family: string; name?: string }>();
  if (!font.googleFamily && listed?.family !== font.family) {
    void findGoogleFamily(font.family).then((name) =>
      setListed({ family: font.family, name }),
    );
  }
  return (
    font.googleFamily ??
    (listed?.family === font.family ? listed.name : undefined)
  );
};

const GoogleIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={className}>
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.78.43 3.45 1.18 4.94l3.66-2.84z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
    />
  </svg>
);

/** Its Google Fonts page when it is one, else a web search for it. */
const FontLink = ({
  family,
  googleFamily,
}: {
  family: string;
  googleFamily?: string;
}) => {
  const template = useStore($fontSearchTemplate);
  const href = googleFamily
    ? googleFontsUrl(googleFamily)
    : fontSearchUrl(family, template);
  const label = googleFamily
    ? `Open ${googleFamily} on Google Fonts`
    : `Search the web for ${family}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      title={label}
      className="flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-2 text-muted-foreground transition-colors outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      {googleFamily ? (
        <>
          <GoogleIcon className="size-3.5" />
          <ExternalLink className="size-3.5" />
        </>
      ) : (
        <Search className="size-3.5" />
      )}
    </a>
  );
};

const FontCard = ({ font }: { font: AnalysisFont }) => {
  const googleFamily = useGoogleFamily(font);

  return (
    <div className="flex items-center gap-1 rounded-lg bg-foreground/5 pr-2 transition-colors hover:bg-foreground/10">
      <button
        type="button"
        title={`${font.stack}. Click to copy the stack.`}
        onClick={() => void copyText(font.stack, `${font.family} stack`)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <span
          aria-hidden
          className="w-12 shrink-0 text-center text-3xl leading-none"
          style={{ fontFamily: font.stack }}
        >
          Aa
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-sm font-medium">{font.family}</span>
            <span className="shrink-0 rounded-full bg-foreground/10 px-1.5 py-px text-[0.6rem] text-muted-foreground">
              {font.source === "webfont" ? "Web font" : "System"}
            </span>
            {googleFamily && (
              <span className="shrink-0 rounded-full bg-sky-500/15 px-1.5 py-px text-[0.6rem] font-medium text-sky-400">
                Google font
              </span>
            )}
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {[font.roles.join(", "), font.weights.join(" · ")]
              .filter(Boolean)
              .join("  ·  ")}
          </span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {formatShare(font.share)}
        </span>
      </button>
      <FontLink family={font.family} googleFamily={googleFamily} />
    </div>
  );
};

/** Samples are capped so a 96px hero heading still fits the panel. */
const MAX_SAMPLE_PX = 36;

const WEIGHT_NAMES: Record<number, string> = {
  100: "Thin",
  200: "Extra light",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "Semibold",
  700: "Bold",
  800: "Extra bold",
  900: "Black",
};

const formatPx = (value: number) => `${Math.round(value * 10) / 10}`;

/** "27.5648px" on 23.4px text reads better as 1.18. */
const formatLineHeight = (lineHeight: string, size: number) => {
  const px = Number.parseFloat(lineHeight);
  if (!lineHeight.endsWith("px") || !Number.isFinite(px) || size <= 0)
    return lineHeight;
  return `${Math.round((px / size) * 100) / 100}`;
};

const tagBadge = (tag: string) => {
  if (/^h[1-6]$/.test(tag))
    return {
      label: tag.toUpperCase(),
      className: "bg-primary/15 text-primary",
    };
  if (tag === "ui")
    return { label: "UI", className: "bg-sky-500/15 text-sky-400" };
  if (tag === "code")
    return { label: "Code", className: "bg-emerald-500/15 text-emerald-400" };
  return { label: "Body", className: "bg-foreground/10 text-muted-foreground" };
};

const TypeScaleRow = ({
  step,
  stack,
  showFamily,
}: {
  step: TypeScaleStep;
  stack: string;
  showFamily: boolean;
}) => {
  const { copied, copy } = useCopyFeedback();
  const badge = tagBadge(step.tag);
  const lineHeight = formatLineHeight(step.lineHeight, step.size);
  const css = `font: ${step.weight} ${formatPx(step.size)}px/${lineHeight} ${stack};`;

  return (
    <li>
      <button
        type="button"
        title={`${css} Click to copy.`}
        onClick={() => void copy(css, `${badge.label} style`)}
        className="group/step grid w-full grid-cols-[3.75rem_minmax(0,1fr)] items-start gap-3 rounded-lg px-2 py-2.5 text-left transition-colors outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring/40"
      >
        <span className="flex items-baseline gap-0.5 pt-0.5 tabular-nums">
          <span className="text-lg leading-none font-medium">
            {formatPx(step.size)}
          </span>
          <span className="text-[0.65rem] text-muted-foreground">px</span>
        </span>
        <span className="flex min-w-0 flex-col gap-1.5">
          <span className="flex items-center gap-1.5 text-[0.68rem] text-muted-foreground">
            <span
              className={cn(
                "rounded px-1.5 py-px text-[0.62rem] font-semibold tracking-wide",
                badge.className,
              )}
            >
              {badge.label}
            </span>
            <span>
              {WEIGHT_NAMES[step.weight] ?? "Weight"} {step.weight}
            </span>
            <span aria-hidden className="opacity-40">
              /
            </span>
            <span className="tabular-nums" title="Line height">
              {lineHeight}
            </span>
            {showFamily && (
              <>
                <span aria-hidden className="opacity-40">
                  /
                </span>
                <span className="truncate">{step.family}</span>
              </>
            )}
            <span
              className={cn(
                "ml-auto transition-opacity group-hover/step:opacity-100 group-focus-visible/step:opacity-100",
                copied ? "opacity-100" : "opacity-0",
              )}
            >
              <CopyStateIcon copied={copied} className="size-3" />
            </span>
          </span>
          <span
            className="truncate leading-tight text-foreground"
            style={{
              fontFamily: stack,
              fontSize: Math.min(step.size, MAX_SAMPLE_PX),
              fontWeight: step.weight,
              letterSpacing: step.letterSpacing,
            }}
          >
            {step.sample || "The quick brown fox"}
          </span>
        </span>
      </button>
    </li>
  );
};

export const TypographySection = ({
  fonts,
  typeScale,
}: {
  fonts: AnalysisFont[];
  typeScale: TypeScaleStep[];
}) => {
  if (fonts.length === 0) return null;
  const stackOf = (family: string) =>
    fonts.find((font) => font.family === family)?.stack ?? family;
  // The family only tells steps apart when they use more than one.
  const showFamily = new Set(typeScale.map((step) => step.family)).size > 1;

  return (
    <AnalysisSection title="Typography" count={fonts.length}>
      <div className="flex flex-col gap-1.5">
        {fonts.map((font) => (
          <FontCard key={font.family} font={font} />
        ))}
      </div>
      {typeScale.length > 0 && (
        <div className="flex flex-col gap-1">
          <SubHeading>Type scale</SubHeading>
          <ul className="-mx-2 flex flex-col">
            {typeScale.map((step) => (
              <TypeScaleRow
                key={`${step.size}-${step.weight}-${step.family}`}
                step={step}
                stack={stackOf(step.family)}
                showFamily={showFamily}
              />
            ))}
          </ul>
        </div>
      )}
    </AnalysisSection>
  );
};

const GradientTile = ({ gradient }: { gradient: AnalysisGradient }) => {
  const { copied, copy } = useCopyFeedback();

  return (
    <button
      type="button"
      title={gradient.css}
      aria-label={`Copy ${gradient.kind} gradient`}
      onClick={() => void copy(gradient.css, "gradient CSS")}
      className="group/gradient relative h-16 rounded-lg ring-1 ring-foreground/10 transition-transform outline-none ring-inset hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring"
      style={{ backgroundImage: gradient.css }}
    >
      <span
        className={cn(
          "absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-md bg-black/30 text-white backdrop-blur-sm transition-opacity group-hover/gradient:opacity-100 group-focus-visible/gradient:opacity-100",
          copied ? "opacity-100" : "opacity-60",
        )}
      >
        <CopyStateIcon copied={copied} className="size-3" />
      </span>
    </button>
  );
};

export const GradientsSection = ({
  gradients,
}: {
  gradients: AnalysisGradient[];
}) => {
  if (gradients.length === 0) return null;

  return (
    <AnalysisSection title="Gradients" count={gradients.length}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-1.5">
        {gradients.map((gradient) => (
          <GradientTile key={gradient.css} gradient={gradient} />
        ))}
      </div>
    </AnalysisSection>
  );
};

const KIND_META: Record<TokenKind, { label: string; icon: LucideIcon }> = {
  color: { label: "Colours", icon: Palette },
  length: { label: "Sizes", icon: Ruler },
  font: { label: "Fonts", icon: Type },
  shadow: { label: "Shadows", icon: Layers },
  motion: { label: "Motion", icon: Timer },
  other: { label: "Other", icon: Braces },
};
const KIND_ORDER: TokenKind[] = [
  "color",
  "length",
  "font",
  "shadow",
  "motion",
  "other",
];
/** A group longer than this starts collapsed (e.g. Tailwind's full palette). */
const VISIBLE_VARIABLES = 12;

/** "--color-zinc-100" splits into "--color-" and "zinc-100". */
const splitName = (name: string) => {
  const match = /^(--[a-z0-9]+-)(.+)$/i.exec(name);
  return match
    ? { prefix: match[1] ?? "", rest: match[2] ?? "" }
    : { prefix: "", rest: name };
};

const colorCanvas =
  typeof document === "undefined"
    ? null
    : document.createElement("canvas").getContext("2d", {
        willReadFrequently: true,
      });
const hexCache = new Map<string, string | null>();

/** Any CSS colour (lab, oklch, named…) as #rrggbb, or null if it isn't one. */
const toHex = (value: string): string | null => {
  const cached = hexCache.get(value);
  if (cached !== undefined) return cached;
  let hex: string | null = null;
  if (colorCanvas && CSS.supports("color", value)) {
    colorCanvas.clearRect(0, 0, 1, 1);
    colorCanvas.fillStyle = "#000";
    colorCanvas.fillStyle = value;
    colorCanvas.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = 0] = colorCanvas.getImageData(
      0,
      0,
      1,
      1,
    ).data;
    const channels = [r, g, b].map((channel) =>
      channel.toString(16).padStart(2, "0"),
    );
    hex = `#${channels.join("")}`;
    if (a < 255) hex += ` · ${Math.round((a / 255) * 100)}%`;
  }
  hexCache.set(value, hex);
  return hex;
};

const VariableName = ({ name }: { name: string }) => {
  const { prefix, rest } = splitName(name);
  return (
    <span className="min-w-0 truncate font-mono text-[0.7rem]">
      <span className="text-muted-foreground/80">{prefix}</span>
      <span className="text-foreground">{rest}</span>
    </span>
  );
};

const copyVariable = (variable: CssVariable) =>
  void copyText(`${variable.name}: ${variable.value};`, variable.name);

const rowClassName =
  "flex w-full min-w-0 items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring/40";

/** Colours read as chips: swatch, name, and the value as plain hex. */
const ColorVariable = ({ variable }: { variable: CssVariable }) => {
  const hex = toHex(variable.value);
  return (
    <button
      type="button"
      title={`${variable.name}: ${variable.value}`}
      onClick={() => copyVariable(variable)}
      className={rowClassName}
    >
      <span
        aria-hidden
        className="size-4 shrink-0 rounded ring-1 ring-foreground/15 ring-inset"
        style={{ backgroundColor: variable.value }}
      />
      <VariableName name={variable.name} />
      <span className="ml-auto max-w-[45%] shrink-0 truncate font-mono text-[0.68rem] text-muted-foreground uppercase tabular-nums">
        {hex ?? variable.value}
      </span>
    </button>
  );
};

const VariableValue = ({ variable }: { variable: CssVariable }) => {
  const value = variable.value.trim();
  const muted = /^(none|normal|initial|0|0px|0%|auto)$/.test(value);
  if (variable.kind === "font") {
    const [first = value, ...rest] = value.split(",");
    return (
      <span className="ml-auto flex max-w-[60%] min-w-0 items-center gap-2">
        <span
          aria-hidden
          className="shrink-0 text-sm leading-none"
          style={{ fontFamily: value }}
        >
          Aa
        </span>
        <span className="min-w-0 truncate font-mono text-[0.68rem]">
          <span className="text-foreground">{first.replace(/["']/g, "")}</span>
          {rest.length > 0 && (
            <span className="text-muted-foreground/60">
              , {rest.join(",").trim()}
            </span>
          )}
        </span>
      </span>
    );
  }
  if (variable.kind === "shadow") {
    return (
      <span className="ml-auto flex max-w-[60%] min-w-0 items-center gap-2">
        <span className="min-w-0 truncate font-mono text-[0.68rem] text-muted-foreground">
          {value}
        </span>
        <span
          aria-hidden
          className="size-5 shrink-0 rounded bg-white"
          style={{ boxShadow: value }}
        />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "ml-auto max-w-[55%] shrink-0 truncate rounded px-1.5 py-px font-mono text-[0.68rem] tabular-nums",
        muted ? "text-muted-foreground/70" : "bg-foreground/10 text-foreground",
      )}
    >
      {value}
    </span>
  );
};

const VariableGroup = ({
  kind,
  variables,
}: {
  kind: TokenKind;
  variables: CssVariable[];
}) => {
  const [expanded, setExpanded] = useState(false);
  const sorted = [...variables].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  const shown = expanded ? sorted : sorted.slice(0, VISIBLE_VARIABLES);
  const hidden = sorted.length - shown.length;
  const { label, icon: Icon } = KIND_META[kind];
  const { copied: copiedAll, copy: copyAll } = useCopyFeedback();

  return (
    <div className="flex flex-col gap-1 rounded-xl bg-foreground/[0.03] p-2 ring-1 ring-foreground/5 dark:bg-black/30 dark:ring-white/[0.06]">
      <div className="flex items-center gap-2 pt-0.5 pr-0.5 pb-1 pl-2">
        <Icon aria-hidden className="size-3.5 text-muted-foreground" />
        <span className="text-xs font-medium">{label}</span>
        <span className="rounded-full bg-foreground/10 px-1.5 py-px text-[0.6rem] text-muted-foreground tabular-nums">
          {variables.length}
        </span>
        <button
          type="button"
          title={`Copy all ${variables.length} as CSS`}
          onClick={() =>
            void copyAll(
              sorted
                .map((variable) => `${variable.name}: ${variable.value};`)
                .join("\n"),
              `${variables.length} ${label.toLowerCase()} variables`,
            )
          }
          className="ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors outline-none hover:bg-foreground/10 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          <CopyStateIcon copied={copiedAll} className="size-3.5" />
          {copiedAll ? "Copied" : "Copy all"}
        </button>
      </div>
      {kind === "color" ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))]">
          {shown.map((variable) => (
            <li key={variable.name} className="min-w-0">
              <ColorVariable variable={variable} />
            </li>
          ))}
        </ul>
      ) : (
        <ul className="flex flex-col">
          {shown.map((variable) => (
            <li key={variable.name}>
              <button
                type="button"
                title={`${variable.name}: ${variable.value}`}
                onClick={() => copyVariable(variable)}
                className={rowClassName}
              >
                <VariableName name={variable.name} />
                <VariableValue variable={variable} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {hidden > 0 || expanded
        ? sorted.length > VISIBLE_VARIABLES && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="mx-2 mt-1 flex items-center justify-center gap-1 rounded-md py-1.5 text-xs text-muted-foreground transition-colors outline-none hover:bg-foreground/5 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
            >
              {expanded ? "Show fewer" : `Show ${hidden} more`}
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-3.5 transition-transform",
                  expanded && "rotate-180",
                )}
              />
            </button>
          )
        : null}
    </div>
  );
};

/** Bars for spacing values are drawn at most this wide, in px. */
const MAX_SPACING_BAR = 128;

export const TokensSection = ({ tokens }: { tokens: AnalysisTokens }) => {
  const { radii, shadows, spacing, spacingBase, variables } = tokens;
  if (radii.length + shadows.length + spacing.length + variables.length === 0) {
    return null;
  }
  const groups = KIND_ORDER.map((kind) => ({
    kind,
    variables: variables.filter((variable) => variable.kind === kind),
  })).filter((group) => group.variables.length > 0);

  return (
    <AnalysisSection title="Tokens">
      {radii.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <SubHeading>Radius</SubHeading>
          <div className="flex flex-wrap gap-1.5">
            {radii.map(({ value, count }) => (
              <button
                key={value}
                type="button"
                title={`${value}, used ${count}×`}
                onClick={() => void copyText(value, `radius ${value}`)}
                className="flex flex-col items-center gap-1 rounded-lg p-1.5 text-[0.68rem] text-muted-foreground transition-colors outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring/40"
              >
                <span
                  aria-hidden
                  className="size-9 border-2 border-foreground/40 bg-foreground/5"
                  style={{ borderRadius: value }}
                />
                <span className="font-mono">
                  {value === "9999px" ? "full" : value}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {shadows.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <SubHeading>Shadows</SubHeading>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-3 rounded-lg bg-white p-3">
            {shadows.map(({ value, count }) => (
              <button
                key={value}
                type="button"
                title={`${value}, used ${count}×`}
                aria-label="Copy shadow"
                onClick={() => void copyText(value, "shadow")}
                className="h-12 rounded-md bg-white outline-none focus-visible:ring-2 focus-visible:ring-ring"
                style={{ boxShadow: value }}
              />
            ))}
          </div>
        </div>
      )}
      {spacing.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <SubHeading>
            Spacing{spacingBase ? ` · ${spacingBase}px grid` : ""}
          </SubHeading>
          <ul className="flex flex-col gap-1">
            {[...spacing]
              .sort(
                (a, b) =>
                  Number.parseFloat(a.value) - Number.parseFloat(b.value),
              )
              .map(({ value, count }) => (
                <li
                  key={value}
                  className="flex items-center gap-2 font-mono text-[0.68rem] text-muted-foreground"
                >
                  <span className="w-10 text-right tabular-nums">{value}</span>
                  <span
                    aria-hidden
                    className="h-2.5 rounded-sm bg-primary/60"
                    style={{
                      width: Math.min(
                        Number.parseFloat(value),
                        MAX_SPACING_BAR,
                      ),
                    }}
                  />
                  <span className="tabular-nums">×{count}</span>
                </li>
              ))}
          </ul>
        </div>
      )}
      {groups.length > 0 && (
        <div className="flex flex-col gap-2">
          <SubHeading>CSS variables</SubHeading>
          {groups.map((group) => (
            <VariableGroup key={group.kind} {...group} />
          ))}
        </div>
      )}
    </AnalysisSection>
  );
};
