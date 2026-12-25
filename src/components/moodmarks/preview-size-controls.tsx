import { useState, type FormEvent } from "react";
import { useStore } from "@nanostores/react";
import { ArrowLeftRight, Monitor, Smartphone, Tablet } from "lucide-react";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import {
  NavPopover,
  NavPopoverContent,
  NavPopoverTitle,
  NavPopoverTrigger,
} from "@/components/bottom-nav/base/nav-popover";
import {
  NavRadioGroup,
  NavRadioGroupItem,
} from "@/components/bottom-nav/base/nav-radio-group";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  $editPreviewViewport,
  $previewDesktopSize,
  formatPixelSize,
  $previewResizeDevice,
  clampCustomDimension,
  CUSTOM_DIMENSION_LIMITS,
  PREVIEW_DEVICE_SIZES,
  setCustomPreviewSize,
  setPreviewDevice,
  type PreviewDevice,
  type PreviewDimensions,
} from "@/stores/edit-preview";

type FixedDevice = Exclude<PreviewDevice, "custom">;

const formatSize = ({ width, height }: PreviewDimensions) =>
  `${width} × ${height}`;

const DEVICE_OPTIONS = [
  { value: "desktop", name: "Desktop", icon: Monitor },
  { value: "tablet", name: "Tablet", icon: Tablet },
  { value: "mobile", name: "Mobile", icon: Smartphone },
] satisfies { value: FixedDevice; name: string; icon: typeof Monitor }[];

/** "Tablet · 768x1024"; Desktop's size follows the window. */
const getDeviceLabel = (
  device: FixedDevice,
  name: string,
  desktopSize: PreviewDimensions | null,
) => {
  const size =
    device === "desktop" ? desktopSize : PREVIEW_DEVICE_SIZES[device];
  return size ? `${name} · ${formatPixelSize(size)}` : name;
};

const isFixedDevice = (value: string): value is FixedDevice =>
  DEVICE_OPTIONS.some((option) => option.value === value);

/** Desktop, tablet and mobile sizes for the live preview, plus a custom size. */
export const PreviewSizeControls = () => {
  const viewport = useStore($editPreviewViewport);
  // A drag in progress shows the size it has reached.
  const device = useStore($previewResizeDevice) ?? viewport.device;
  const desktopSize = useStore($previewDesktopSize);

  return (
    <div className="flex h-9 shrink-0 items-stretch gap-1.5">
      <NavRadioGroup
        aria-label="Preview size"
        // It sits on the near-black overlay, so it takes the nav's surface.
        className="bg-[#1F1F1F]/85"
        // Custom checks none of the three devices.
        value={device === "custom" ? "" : device}
        onValueChange={(value) => {
          if (isFixedDevice(value)) setPreviewDevice(value);
        }}
      >
        {DEVICE_OPTIONS.map(({ value, name, icon: Icon }) => {
          const label = getDeviceLabel(value, name, desktopSize);
          return (
            <NavRadioGroupItem
              key={value}
              value={value}
              aria-label={label}
              title={label}
              className="w-9 flex-none px-0"
            >
              <Icon className="size-4.25" />
            </NavRadioGroupItem>
          );
        })}
      </NavRadioGroup>
      <CustomSizePopover active={device === "custom"} size={viewport.custom} />
    </div>
  );
};

const CustomSizePopover = ({
  active,
  size,
}: {
  active: boolean;
  size: PreviewDimensions;
}) => {
  const [open, setOpen] = useState(false);

  return (
    <NavPopover open={open} onOpenChange={setOpen}>
      <NavPopoverTrigger asChild>
        <NavButton
          type="button"
          active={active}
          aria-label={
            active ? `Custom size, ${formatSize(size)}` : "Custom size"
          }
          title={active ? formatSize(size) : undefined}
          className="bg-[#1F1F1F]/85 px-3 text-sm font-medium hover:bg-[#2A2A2A]"
        >
          Custom
        </NavButton>
      </NavPopoverTrigger>
      <NavPopoverContent
        side="top"
        align="end"
        sideOffset={8}
        className="w-64"
        // Keeps the drawer's drag gesture off the inputs.
        data-vaul-no-drag
      >
        {/* Remounted each time it opens, so it starts from the saved size. */}
        {open && (
          <CustomSizeForm
            size={size}
            onApply={(next) => {
              setCustomPreviewSize(next);
              setOpen(false);
            }}
          />
        )}
      </NavPopoverContent>
    </NavPopover>
  );
};

type DimensionKey = keyof PreviewDimensions;

const CustomSizeForm = ({
  size,
  onApply,
}: {
  size: PreviewDimensions;
  onApply: (size: PreviewDimensions) => void;
}) => {
  const [draft, setDraft] = useState({
    width: String(size.width),
    height: String(size.height),
  });
  const width = Number(draft.width);
  const height = Number(draft.height);
  const isValid =
    draft.width.trim() !== "" &&
    draft.height.trim() !== "" &&
    Number.isFinite(width) &&
    Number.isFinite(height);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // The popover is portalled, but React still bubbles its submit to the
    // edit form, which would save the bookmark.
    event.stopPropagation();
    if (!isValid) return;
    onApply({ width, height });
  };

  const handleBlur = (key: DimensionKey) => {
    const value = Number(draft[key]);
    if (draft[key].trim() === "" || !Number.isFinite(value)) return;
    setDraft((prev) => ({
      ...prev,
      [key]: String(clampCustomDimension(value)),
    }));
  };

  const handleSwap = () =>
    setDraft((prev) => ({ width: prev.height, height: prev.width }));

  return (
    <form noValidate className="flex flex-col gap-3" onSubmit={handleSubmit}>
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <NavPopoverTitle className="text-sm font-medium">
          Custom size
        </NavPopoverTitle>
        <span className="text-[0.625rem] text-[#D1CFC0]/55">
          {CUSTOM_DIMENSION_LIMITS.min}–{CUSTOM_DIMENSION_LIMITS.max} px
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <DimensionInput
          label="W"
          ariaLabel="Width in pixels"
          value={draft.width}
          autoFocus
          onChange={(value) => setDraft((prev) => ({ ...prev, width: value }))}
          onBlur={() => handleBlur("width")}
        />
        <Button
          type="button"
          variant="nav"
          size="icon"
          aria-label="Swap width and height"
          title="Swap width and height"
          className="size-7 shrink-0 bg-transparent text-[#D1CFC0]/70"
          onClick={handleSwap}
        >
          <ArrowLeftRight className="size-3" />
        </Button>
        <DimensionInput
          label="H"
          ariaLabel="Height in pixels"
          value={draft.height}
          onChange={(value) => setDraft((prev) => ({ ...prev, height: value }))}
          onBlur={() => handleBlur("height")}
        />
      </div>
      <Button
        type="submit"
        disabled={!isValid}
        className="h-8 bg-[#F76F53]/25 text-sm font-medium text-[#F76F53] hover:bg-[#F76F53]/35 dark:bg-[#F76F53]/25 dark:text-[#F76F53] dark:hover:bg-[#F76F53]/35"
      >
        Apply
      </Button>
    </form>
  );
};

const DimensionInput = ({
  label,
  ariaLabel,
  value,
  autoFocus,
  onChange,
  onBlur,
}: {
  label: string;
  ariaLabel: string;
  value: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}) => (
  <label className="flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-[8px] bg-[#050505]/50 px-2.5 focus-within:ring-2 focus-within:ring-ring/30">
    <span aria-hidden className="text-xs font-semibold text-[#D1CFC0]/55">
      {label}
    </span>
    <Input
      type="number"
      inputMode="numeric"
      min={CUSTOM_DIMENSION_LIMITS.min}
      max={CUSTOM_DIMENSION_LIMITS.max}
      step={1}
      aria-label={ariaLabel}
      autoFocus={autoFocus}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onBlur={onBlur}
      className="h-full [appearance:textfield] border-0 bg-transparent px-0 text-sm text-[#D1CFC0] tabular-nums shadow-none focus-visible:bg-transparent focus-visible:ring-0 dark:bg-transparent dark:focus-visible:bg-transparent [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    />
  </label>
);
