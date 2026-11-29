import { useState } from "react";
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
	formatShare,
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

	return (
		<button
			type="button"
			title={`${color.hex} · ${oklch} · ${formatShare(color.share)} of the page. Click to copy, Shift-click for OKLCH.`}
			aria-label={`Copy ${color.hex}${role ? `, ${role}` : ""}`}
			onClick={(event) =>
				void copyText(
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
			{role && (
				<span className="absolute top-1.5 left-2 text-[0.6rem] font-medium tracking-wide uppercase opacity-70">
					{role}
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
		<AnalysisSection
			title="Palette"
			count={palette.length}
			description="Click to copy"
		>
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

const FontCard = ({ font }: { font: AnalysisFont }) => (
	<button
		type="button"
		title={`${font.stack}. Click to copy the stack.`}
		onClick={() => void copyText(font.stack, `${font.family} stack`)}
		className="flex items-center gap-3 rounded-lg bg-foreground/5 p-3 text-left transition-colors outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring/40"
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
);

/** Samples are capped so a 96px hero heading still fits the panel. */
const MAX_SAMPLE_PX = 36;

const TypeScaleRow = ({
	step,
	stack,
}: {
	step: TypeScaleStep;
	stack: string;
}) => (
	<li className="flex flex-col gap-1 border-b border-border py-2 last:border-b-0">
		<span className="flex gap-2 font-mono text-[0.68rem] text-muted-foreground tabular-nums">
			<span className="w-8 text-foreground">{step.tag}</span>
			<span>{step.size}px</span>
			<span>{step.weight}</span>
			<span>{step.lineHeight}</span>
			<span className="ml-auto truncate">{step.family}</span>
		</span>
		<span
			className="truncate leading-tight"
			style={{
				fontFamily: stack,
				fontSize: Math.min(step.size, MAX_SAMPLE_PX),
				fontWeight: step.weight,
				letterSpacing: step.letterSpacing,
			}}
		>
			{step.sample || "The quick brown fox"}
		</span>
	</li>
);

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
					<ul className="flex flex-col">
						{typeScale.map((step) => (
							<TypeScaleRow
								key={`${step.size}-${step.weight}-${step.family}`}
								step={step}
								stack={stackOf(step.family)}
							/>
						))}
					</ul>
				</div>
			)}
		</AnalysisSection>
	);
};

export const GradientsSection = ({
	gradients,
}: {
	gradients: AnalysisGradient[];
}) => {
	if (gradients.length === 0) return null;

	return (
		<AnalysisSection
			title="Gradients"
			count={gradients.length}
			description="Click to copy CSS"
		>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-1.5">
				{gradients.map((gradient) => (
					<button
						key={gradient.css}
						type="button"
						title={gradient.css}
						aria-label={`Copy ${gradient.kind} gradient`}
						onClick={() => void copyText(gradient.css, "gradient CSS")}
						className="h-16 rounded-lg ring-1 ring-foreground/10 transition-transform outline-none ring-inset hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-ring"
						style={{ backgroundImage: gradient.css }}
					/>
				))}
			</div>
		</AnalysisSection>
	);
};

const KIND_LABELS: Record<TokenKind, string> = {
	color: "Colours",
	length: "Sizes",
	shadow: "Shadows",
	font: "Fonts",
	motion: "Motion",
	other: "Other",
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

const VariableGroup = ({
	kind,
	variables,
}: {
	kind: TokenKind;
	variables: CssVariable[];
}) => {
	const [expanded, setExpanded] = useState(false);
	const shown = expanded ? variables : variables.slice(0, VISIBLE_VARIABLES);
	const hidden = variables.length - shown.length;

	return (
		<div className="flex flex-col gap-1">
			<span className="text-xs text-muted-foreground">
				{KIND_LABELS[kind]}{" "}
				<span className="tabular-nums">{variables.length}</span>
			</span>
			<ul className="flex flex-col">
				{shown.map((variable) => (
					<li key={variable.name}>
						<button
							type="button"
							title={`${variable.name}: ${variable.value}`}
							onClick={() =>
								void copyText(
									`${variable.name}: ${variable.value};`,
									variable.name,
								)
							}
							className="flex w-full items-center gap-2 rounded-md px-1.5 py-1 text-left font-mono text-[0.7rem] transition-colors outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring/40"
						>
							{kind === "color" && (
								<span
									aria-hidden
									className="size-3 shrink-0 rounded-sm ring-1 ring-foreground/15"
									style={{ backgroundColor: variable.value }}
								/>
							)}
							<span className="min-w-0 shrink truncate">{variable.name}</span>
							<span className="ml-auto max-w-[55%] truncate text-muted-foreground">
								{variable.value}
							</span>
						</button>
					</li>
				))}
			</ul>
			{(hidden > 0 || expanded) && variables.length > VISIBLE_VARIABLES && (
				<button
					type="button"
					onClick={() => setExpanded((value) => !value)}
					className="self-start rounded-md px-1.5 py-0.5 text-xs text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring/40"
				>
					{expanded ? "Show fewer" : `Show ${hidden} more`}
				</button>
			)}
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
