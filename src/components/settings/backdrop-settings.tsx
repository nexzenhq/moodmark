import { useEffect, useRef, useState, type ChangeEvent } from "react";
import {
	AlignHorizontalJustifyCenter,
	AlignHorizontalJustifyEnd,
	AlignHorizontalJustifyStart,
	AlignVerticalJustifyCenter,
	AlignVerticalJustifyEnd,
	AlignVerticalJustifyStart,
	ImagePlus,
	Moon,
	Pencil,
	RotateCcw,
	Sun,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Slider, SliderLabel, SliderValue } from "@/components/ui/slider";
import {
	SettingsRadioGroup,
	SettingsRadioGroupItem,
} from "./settings-radio-group";
import { useTheme } from "@/hooks/use-theme";
import {
	DEFAULT_BACKGROUND,
	getBackgroundPreferences,
	setBackgroundPreferences,
	type BackgroundHorizontalPosition,
	type BackgroundPreferences,
	type BackgroundVerticalPosition,
} from "@/lib/preferences";
type BackgroundMode = "light" | "dark";

export const BackdropSettings = () => {
	const { dark } = useTheme();
	const [background, setBackground] =
		useState<BackgroundPreferences>(DEFAULT_BACKGROUND);
	const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>(
		dark ? "dark" : "light",
	);
	const backgroundInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		void getBackgroundPreferences().then(setBackground);
	}, []);

	const saveBackground = async (next: BackgroundPreferences) => {
		setBackground(next);
		await setBackgroundPreferences(next);
	};

	const handleBackgroundFile = async (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		if (!file.type.startsWith("image/")) {
			toast.error("Choose an image file.");
			return;
		}

		try {
			const image = await resizeImage(file);
			const key = backgroundMode === "dark" ? "darkImage" : "lightImage";
			await saveBackground({ ...background, [key]: image });
			toast.success(`${capitalize(backgroundMode)} background updated.`);
		} catch {
			toast.error("That image could not be processed.");
		}
	};

	const previewImage =
		backgroundMode === "dark" ? background.darkImage : background.lightImage;
	const previewPosition = `${background.horizontalPosition} ${background.verticalPosition}`;

	const handleRestoreOptions = () => {
		void saveBackground({
			...background,
			horizontalPosition: DEFAULT_BACKGROUND.horizontalPosition,
			verticalPosition: DEFAULT_BACKGROUND.verticalPosition,
			blur: DEFAULT_BACKGROUND.blur,
			dim: DEFAULT_BACKGROUND.dim,
		}).then(() => toast.success("Backdrop options restored."));
	};

	const handleRestoreImages = () => {
		void saveBackground({
			...background,
			lightImage: DEFAULT_BACKGROUND.lightImage,
			darkImage: DEFAULT_BACKGROUND.darkImage,
		}).then(() => toast.success("Default images restored."));
	};

	return (
		<section className="grid gap-8 border-b border-border px-5 py-10 sm:px-7 lg:grid-cols-[minmax(240px,0.75fr)_minmax(0,2fr)] lg:gap-8 lg:px-10 lg:py-16">
			<div className="flex min-w-0 flex-col">
				<div>
					<h2 className="font-instrument text-4xl leading-none italic">
						Your backdrop.
					</h2>
					<p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
						Customize your Moodmark background to make it truly yours. You can
						pick one for light and dark theme each.
					</p>
				</div>

				<div className="mt-6 grid grid-cols-2 gap-2">
					<Button
						variant="outline"
						size="sm"
						className="min-w-0 px-2 text-xs"
						onClick={handleRestoreOptions}
					>
						<RotateCcw data-icon="inline-start" />
						Restore Options
					</Button>
					<Button
						variant="outline"
						size="sm"
						className="min-w-0 px-2 text-xs"
						onClick={handleRestoreImages}
					>
						<ImagePlus data-icon="inline-start" />
						Restore Images
					</Button>
				</div>

				<fieldset className="mt-8 flex flex-col gap-3">
					<legend className="mb-3 text-sm text-muted-foreground">
						Image crop position
					</legend>
					<SettingsRadioGroup
						aria-label="Horizontal background position"
						value={background.horizontalPosition}
						onValueChange={(horizontalPosition) =>
							void saveBackground({
								...background,
								horizontalPosition:
									horizontalPosition as BackgroundHorizontalPosition,
							})
						}
						className="h-10 rounded-lg"
						inset
					>
						<SettingsRadioGroupItem value="left" className="gap-1.5 text-xs">
							<AlignHorizontalJustifyStart />
							Left
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="center" className="gap-1.5 text-xs">
							<AlignHorizontalJustifyCenter />
							Center
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="right" className="gap-1.5 text-xs">
							<AlignHorizontalJustifyEnd />
							Right
						</SettingsRadioGroupItem>
					</SettingsRadioGroup>
					<SettingsRadioGroup
						aria-label="Vertical background position"
						value={background.verticalPosition}
						onValueChange={(verticalPosition) =>
							void saveBackground({
								...background,
								verticalPosition:
									verticalPosition as BackgroundVerticalPosition,
							})
						}
						className="h-10 rounded-lg"
						inset
					>
						<SettingsRadioGroupItem value="top" className="gap-1.5 text-xs">
							<AlignVerticalJustifyStart />
							Top
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="center" className="gap-1.5 text-xs">
							<AlignVerticalJustifyCenter />
							Center
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="bottom" className="gap-1.5 text-xs">
							<AlignVerticalJustifyEnd />
							Bottom
						</SettingsRadioGroupItem>
					</SettingsRadioGroup>
				</fieldset>

				<div className="mt-8 grid gap-3">
					<p className="text-sm text-muted-foreground">Image customisations</p>
					<RangeControl
						label="Blur"
						value={background.blur}
						max={48}
						suffix="px"
						onChange={(blur) => void saveBackground({ ...background, blur })}
					/>
					<RangeControl
						label="Dim"
						value={background.dim}
						max={70}
						suffix="%"
						onChange={(dim) => void saveBackground({ ...background, dim })}
					/>
				</div>
			</div>

			<div className="relative min-h-[310px] overflow-hidden rounded-2xl border border-foreground/10 bg-secondary shadow-2xl shadow-black/20 lg:min-h-[560px]">
				{previewImage ? (
					<img
						src={previewImage}
						alt=""
						className="absolute inset-[-48px] size-[calc(100%+96px)] object-cover"
						style={{
							objectPosition: previewPosition,
							filter: `blur(${background.blur}px)`,
						}}
					/>
				) : (
					<div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted-foreground">
						<ImagePlus className="size-8" />
						<span className="text-sm">
							Choose a {backgroundMode} background
						</span>
					</div>
				)}
				<div
					className="pointer-events-none absolute inset-0 bg-black"
					style={{ opacity: background.dim / 100 }}
				/>

				<div className="absolute top-5 left-5 flex items-center gap-3 text-white">
					<SettingsRadioGroup
						aria-label="Preview background mode"
						value={backgroundMode}
						onValueChange={(mode) => setBackgroundMode(mode as BackgroundMode)}
						className="h-9 w-auto rounded-lg border border-white/10 bg-black/55 backdrop-blur-md"
					>
						<SettingsRadioGroupItem
							value="dark"
							aria-label="Dark background"
							className="aspect-square"
						>
							<Moon />
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem
							value="light"
							aria-label="Light background"
							className="aspect-square"
						>
							<Sun />
						</SettingsRadioGroupItem>
					</SettingsRadioGroup>
					<div>
						<p className="text-sm font-medium">
							{capitalize(backgroundMode)} board
						</p>
						<p className="text-[10px] text-white/55">Live backdrop preview</p>
					</div>
				</div>

				<button
					type="button"
					className="absolute top-5 right-5 inline-flex h-9 items-center gap-2 rounded-lg bg-black/55 px-3 text-xs text-white backdrop-blur-md transition-colors hover:bg-black/70 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:outline-none"
					onClick={() => backgroundInputRef.current?.click()}
				>
					<Pencil className="size-3.5" />
					Edit
				</button>
			</div>
			<input
				ref={backgroundInputRef}
				type="file"
				accept="image/*"
				className="hidden"
				onChange={handleBackgroundFile}
			/>
		</section>
	);
};

const RangeControl = ({
	label,
	value,
	max,
	suffix,
	onChange,
}: {
	label: string;
	value: number;
	max: number;
	suffix: string;
	onChange: (value: number) => void;
}) => (
	<Slider
		value={[value]}
		min={0}
		max={max}
		step={1}
		aria-label={label}
		onValueChange={([next]) => {
			if (next !== undefined) onChange(next);
		}}
	>
		<SliderLabel>{label}</SliderLabel>
		<SliderValue suffix={suffix} />
	</Slider>
);

const resizeImage = (file: File): Promise<string> =>
	new Promise((resolve, reject) => {
		const image = new Image();
		const url = URL.createObjectURL(file);
		image.onload = () => {
			const scale = Math.min(1, 2560 / Math.max(image.width, image.height));
			const canvas = document.createElement("canvas");
			canvas.width = Math.round(image.width * scale);
			canvas.height = Math.round(image.height * scale);
			const context = canvas.getContext("2d");
			if (!context) {
				URL.revokeObjectURL(url);
				reject(new Error("Canvas unavailable"));
				return;
			}
			context.drawImage(image, 0, 0, canvas.width, canvas.height);
			URL.revokeObjectURL(url);
			resolve(canvas.toDataURL("image/jpeg", 0.86));
		};
		image.onerror = () => {
			URL.revokeObjectURL(url);
			reject(new Error("Invalid image"));
		};
		image.src = url;
	});

const capitalize = (value: string) =>
	value.charAt(0).toUpperCase() + value.slice(1);
