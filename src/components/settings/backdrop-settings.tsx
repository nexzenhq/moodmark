import {
	useEffect,
	useRef,
	useState,
	type ChangeEvent,
	type ReactNode,
} from "react";
import {
	AlignHorizontalJustifyCenter,
	AlignHorizontalJustifyEnd,
	AlignHorizontalJustifyStart,
	AlignVerticalJustifyCenter,
	AlignVerticalJustifyEnd,
	AlignVerticalJustifyStart,
	ImagePlus,
	Moon,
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
	resetBackgroundPreferences,
	setBackgroundPreferences,
	type BackgroundHorizontalPosition,
	type BackgroundPreferences,
	type BackgroundVerticalPosition,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import { SettingsSection } from "./settings-section";

type BackgroundMode = "light" | "dark";

export const BackdropSettings = () => {
	const { dark, toggle } = useTheme();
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

	return (
		<SettingsSection
			eyebrow="Appearance"
			title="Your backdrop"
			description="Use a different image for each theme and tune how it sits behind the board."
		>
			<div className="relative overflow-hidden rounded-2xl border border-foreground/10 bg-secondary shadow-inner">
				<button
					type="button"
					className="group relative aspect-[16/8] w-full overflow-hidden text-left sm:aspect-[16/7]"
					onClick={() => backgroundInputRef.current?.click()}
				>
					{previewImage ? (
						<img
							src={previewImage}
							alt=""
							className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none"
						/>
					) : (
						<span className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
							<ImagePlus className="size-7" />
							<span className="text-xs font-medium">
								Choose a {backgroundMode} background
							</span>
						</span>
					)}
					<span className="absolute inset-x-0 bottom-0 flex items-end justify-between bg-linear-to-t from-black/65 to-transparent p-4 pt-14 text-white">
						<span>
							<span className="block font-instrument text-2xl italic">
								{capitalize(backgroundMode)} board
							</span>
							<span className="block text-[11px] text-white/65">
								Live backdrop preview
							</span>
						</span>
						<span className="rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[11px] font-medium backdrop-blur-md">
							Replace image
						</span>
					</span>
				</button>
				<div className="absolute top-3 left-3 flex rounded-full border border-white/15 bg-black/30 p-1 text-white backdrop-blur-md">
					<PreviewModeButton
						active={backgroundMode === "light"}
						label="Light background"
						onClick={() => setBackgroundMode("light")}
					>
						<Sun />
					</PreviewModeButton>
					<PreviewModeButton
						active={backgroundMode === "dark"}
						label="Dark background"
						onClick={() => setBackgroundMode("dark")}
					>
						<Moon />
					</PreviewModeButton>
				</div>
			</div>
			<input
				ref={backgroundInputRef}
				type="file"
				accept="image/*"
				className="hidden"
				onChange={handleBackgroundFile}
			/>
			<div className="flex flex-col gap-5 rounded-xl p-4 text-secondary-foreground">
				<fieldset className="flex flex-col gap-2">
					<legend className="mb-2 text-xs font-medium">Position</legend>
					<SettingsRadioGroup
						inset
						aria-label="Horizontal background position"
						value={background.horizontalPosition}
						onValueChange={(horizontalPosition) =>
							void saveBackground({
								...background,
								horizontalPosition:
									horizontalPosition as BackgroundHorizontalPosition,
							})
						}
					>
						<SettingsRadioGroupItem value="left">
							<AlignHorizontalJustifyStart />
							Left
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="center">
							<AlignHorizontalJustifyCenter />
							Center
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="right">
							<AlignHorizontalJustifyEnd />
							Right
						</SettingsRadioGroupItem>
					</SettingsRadioGroup>
					<SettingsRadioGroup
						inset
						aria-label="Vertical background position"
						value={background.verticalPosition}
						onValueChange={(verticalPosition) =>
							void saveBackground({
								...background,
								verticalPosition:
									verticalPosition as BackgroundVerticalPosition,
							})
						}
					>
						<SettingsRadioGroupItem value="top">
							<AlignVerticalJustifyStart />
							Top
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="center">
							<AlignVerticalJustifyCenter />
							Center
						</SettingsRadioGroupItem>
						<SettingsRadioGroupItem value="bottom">
							<AlignVerticalJustifyEnd />
							Bottom
						</SettingsRadioGroupItem>
					</SettingsRadioGroup>
				</fieldset>
				<div className="grid gap-5 sm:grid-cols-2">
					<RangeControl
						label="Blur"
						value={background.blur}
						max={24}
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
			<div className="flex items-center justify-between border-t border-border pt-5">
				<div>
					<p className="text-sm font-medium">Color theme</p>
					<p className="text-xs text-muted-foreground">
						Currently {dark ? "dark" : "light"}
					</p>
				</div>
				<Button variant="outline" size="sm" onClick={toggle}>
					{dark ? (
						<Sun data-icon="inline-start" />
					) : (
						<Moon data-icon="inline-start" />
					)}
					Use {dark ? "light" : "dark"}
				</Button>
			</div>
			<Button
				variant="ghost"
				size="sm"
				className="self-start"
				onClick={() =>
					void resetBackgroundPreferences().then(() => {
						setBackground(DEFAULT_BACKGROUND);
						toast.success("Default backgrounds restored.");
					})
				}
			>
				<RotateCcw data-icon="inline-start" />
				Restore default backgrounds
			</Button>
		</SettingsSection>
	);
};

const PreviewModeButton = ({
	active,
	label,
	onClick,
	children,
}: {
	active: boolean;
	label: string;
	onClick: () => void;
	children: ReactNode;
}) => (
	<button
		type="button"
		aria-pressed={active}
		onClick={onClick}
		className={cn(
			"flex size-8 items-center justify-center rounded-full transition-colors [&>svg]:size-4",
			active && "bg-white text-black",
		)}
	>
		{children}
		<span className="sr-only">{label}</span>
	</button>
);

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
