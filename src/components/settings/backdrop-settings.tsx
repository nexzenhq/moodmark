import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ImageOff,
  Moon,
  Pencil,
  RotateCcw,
  Save,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { Slider, SliderLabel, SliderValue } from "@/components/ui/slider";

import {
  SettingsRadioGroup,
  SettingsRadioGroupItem,
} from "@/components/settings/base/settings-radio-group";
import { SettingsButton } from "@/components/settings/base/settings-button";
import {
  SETTINGS_SECTION_LAYOUT,
  SettingsHeading,
} from "@/components/settings/settings-section";

import { useTheme } from "@/hooks/use-theme";
import {
  DEFAULT_BACKGROUND,
  getBackgroundPreferences,
  setBackgroundPreferences,
  toBackgroundImageFilter,
  type BackgroundHorizontalPosition,
  type BackgroundOptions,
  type BackgroundPreferences,
  type BackgroundVerticalPosition,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import defaultDarkBackground from "~/assets/bg-main-dark.jpg";
import defaultLightBackground from "~/assets/bg-main-light.jpg";

type BackgroundMode = "light" | "dark";

export const BackdropSettings = () => {
  const { dark } = useTheme();
  const [background, setBackground] =
    useState<BackgroundPreferences>(DEFAULT_BACKGROUND);
  const [draftOptions, setDraftOptions] = useState({
    lightOptions: DEFAULT_BACKGROUND.lightOptions,
    darkOptions: DEFAULT_BACKGROUND.darkOptions,
  });
  const [backgroundMode, setBackgroundMode] = useState<BackgroundMode>(
    dark ? "dark" : "light",
  );
  const backgroundInputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const imageKey = backgroundMode === "dark" ? "darkImage" : "lightImage";
  const optionsKey = backgroundMode === "dark" ? "darkOptions" : "lightOptions";
  const currentOptions = draftOptions[optionsKey];
  const hasUnsavedOptions = !areOptionsEqual(
    currentOptions,
    background[optionsKey],
  );

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads background preferences from storage on mount
  useEffect(() => {
    void getBackgroundPreferences().then((preferences) => {
      setBackground(preferences);
      setDraftOptions({
        lightOptions: preferences.lightOptions,
        darkOptions: preferences.darkOptions,
      });
    });
  }, []);

  const saveBackground = async (next: BackgroundPreferences) => {
    setBackground(next);
    await setBackgroundPreferences(next);
  };

  const applyBackgroundFile = async (file: File) => {
    if (!isImageFile(file)) {
      toast.error("Choose an image file.");
      return;
    }

    try {
      const image = await resizeImage(file);
      await saveBackground({ ...background, [imageKey]: image });
      toast.success(`${capitalize(backgroundMode)} background updated.`);
    } catch {
      toast.error("That image could not be processed.");
    }
  };

  const handleBackgroundFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await applyBackgroundFile(file);
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!hasFiles(event)) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!hasFiles(event)) return;
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);

    const file = event.dataTransfer.files[0];
    if (!file) return;
    await applyBackgroundFile(file);
  };

  const customPreviewImage = background[imageKey];
  const previewImage =
    customPreviewImage ||
    (backgroundMode === "dark"
      ? defaultDarkBackground
      : defaultLightBackground);
  const previewPosition = `${currentOptions.horizontalPosition} ${currentOptions.verticalPosition}`;

  const handleDraftOptions = (nextOptions: BackgroundOptions) => {
    setDraftOptions((current) => ({
      ...current,
      [optionsKey]: nextOptions,
    }));
  };

  const handleRestoreOptions = () => {
    handleDraftOptions(DEFAULT_BACKGROUND[optionsKey]);
  };

  const handleSaveOptions = () => {
    void saveBackground({
      ...background,
      [optionsKey]: currentOptions,
    }).then(() =>
      toast.success(`${capitalize(backgroundMode)} options saved.`),
    );
  };

  const handleRestoreImage = () => {
    void saveBackground({
      ...background,
      [imageKey]: DEFAULT_BACKGROUND[imageKey],
    }).then(() =>
      toast.success(`${capitalize(backgroundMode)} image restored.`),
    );
  };

  return (
    <section className={SETTINGS_SECTION_LAYOUT}>
      <div className="flex min-w-0 flex-col">
        <div>
          <SettingsHeading>Your backdrop</SettingsHeading>
          <p className="mt-3 max-w-sm text-sm leading-relaxed">
            Customize your Moodmark background to make it truly yours. You can
            pick one for light and dark theme each.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-2">
          <SettingsButton
            onClick={handleRestoreOptions}
            className="bg-[rgb(5_5_5/75%)] dark:bg-[rgb(5_5_5/50%)]"
          >
            <RotateCcw data-icon="inline-start" />
            Restore Defaults
          </SettingsButton>
          <SettingsButton
            onClick={handleSaveOptions}
            className="h-9"
            variant={hasUnsavedOptions ? "default" : "nav"}
            disabled={!hasUnsavedOptions}
          >
            <Save data-icon="inline-start" />
            Save Options
          </SettingsButton>
        </div>

        <fieldset className="mt-8 flex flex-col gap-3">
          <legend className="mb-3">Image crop position</legend>
          <SettingsRadioGroup
            aria-label="Horizontal background position"
            value={currentOptions.horizontalPosition}
            onValueChange={(horizontalPosition) =>
              handleDraftOptions({
                ...currentOptions,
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
            value={currentOptions.verticalPosition}
            onValueChange={(verticalPosition) =>
              handleDraftOptions({
                ...currentOptions,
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
          <p className="">Image customisations</p>
          <RangeControl
            label="Blur"
            value={currentOptions.blur}
            max={48}
            suffix="px"
            onChange={(blur) => handleDraftOptions({ ...currentOptions, blur })}
          />
          <RangeControl
            label="Dim"
            value={currentOptions.dim}
            max={90}
            suffix="%"
            onChange={(dim) => handleDraftOptions({ ...currentOptions, dim })}
          />
          <RangeControl
            label="Saturation"
            value={currentOptions.saturation}
            max={100}
            suffix="%"
            onChange={(saturation) =>
              handleDraftOptions({ ...currentOptions, saturation })
            }
          />
        </div>
      </div>

      <div
        className={cn(
          "relative min-h-[310px] overflow-hidden rounded-2xl border border-foreground/10 bg-secondary text-foreground shadow-2xl shadow-black/20 lg:min-h-[560px]",
          backgroundMode === "dark" ? "dark" : "light",
          isDragging && "border-primary ring-2 ring-primary ring-inset",
        )}
        aria-label={`${capitalize(backgroundMode)} backdrop preview. Drop an image to replace.`}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <img
          src={previewImage}
          alt=""
          draggable={false}
          className="absolute -inset-12 h-[calc(100%+6rem)] w-[calc(100%+6rem)] max-w-none object-cover"
          style={{
            objectPosition: previewPosition,
            filter: toBackgroundImageFilter(currentOptions),
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-black"
          style={{ opacity: currentOptions.dim / 100 }}
        />
        <div
          className={cn(
            "pointer-events-none absolute inset-0 z-20 flex items-center justify-center bg-primary/25 opacity-0 transition-opacity dark:bg-primary/10",
            isDragging && "opacity-100",
          )}
        >
          <p className="font-instrument text-5xl text-foreground italic">
            Drop it here
            <span className="font-extrabold text-primary">.</span>
          </p>
        </div>

        <div
          className={cn(
            "absolute inset-x-0 z-10 flex justify-between gap-4 p-4 transition-opacity",
            isDragging && "opacity-0",
          )}
        >
          <div className="absolute inset-x-0 top-0 -z-10 h-[110px] bg-linear-to-b from-black/50 to-transparent" />
          <div className="flex min-w-0 items-center gap-3">
            <SettingsRadioGroup
              aria-label="Preview background mode"
              value={backgroundMode}
              onValueChange={(mode) =>
                setBackgroundMode(mode as BackgroundMode)
              }
              className="h-9 w-auto rounded-lg border-none !bg-black/55 backdrop-blur-md"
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
            <div className="-mt-1 min-w-0">
              <p className="-mb-1 truncate text-base font-medium text-black/90 dark:text-foreground">
                {capitalize(backgroundMode)} board
              </p>
              <p className="truncate text-[10px] text-black opacity-75 dark:text-foreground">
                Drop an image to replace
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <SettingsButton
              aria-label={`Restore ${backgroundMode} image`}
              className="gap-2 rounded-lg bg-black/55 px-3 backdrop-blur-md"
              disabled={!customPreviewImage}
              onClick={handleRestoreImage}
            >
              <ImageOff className="size-3.5" />
              Restore
            </SettingsButton>
            <SettingsButton
              className="gap-2 rounded-lg bg-black/55 px-4 backdrop-blur-md"
              onClick={() => backgroundInputRef.current?.click()}
            >
              <Pencil className="size-3.5" />
              Change
            </SettingsButton>
          </div>
        </div>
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

const hasFiles = (event: DragEvent) =>
  Array.from(event.dataTransfer.types).includes("Files");

const isImageFile = (file: File) =>
  file.type.startsWith("image/") ||
  /\.(avif|bmp|gif|jpe?g|png|svg|webp)$/i.test(file.name);

const areOptionsEqual = (a: BackgroundOptions, b: BackgroundOptions) =>
  a.horizontalPosition === b.horizontalPosition &&
  a.verticalPosition === b.verticalPosition &&
  a.blur === b.blur &&
  a.dim === b.dim &&
  a.saturation === b.saturation;

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);
