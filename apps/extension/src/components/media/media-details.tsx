import { useEffect, useRef, useState, type ComponentProps } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatBytes } from "@/lib/media/encode";
import {
  formatMediaType,
  getMediaFileInfo,
  type MediaFileInfo,
} from "@/lib/media/file-info";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types";

const COPIED_MS = 1500;

type CopyButtonProps = Omit<
  ComponentProps<typeof Button>,
  "onClick" | "children"
> & {
  /** What to copy; the button is unavailable while it's empty. */
  text: string;
  label: string;
};

/** Copies `text`, showing a check for a moment once it has. */
export const CopyButton = ({
  text,
  label,
  className,
  ...props
}: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopied(false), COPIED_MS);
    } catch (cause) {
      console.error("Could not copy the link.", cause);
      toast.error("Could not copy the link.");
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      title={copied ? "Copied" : label}
      aria-label={copied ? "Copied" : label}
      disabled={!text}
      onClick={() => void handleCopy()}
      className={cn("text-muted-foreground hover:text-foreground", className)}
      {...props}
    >
      {copied ? <Check /> : <Copy />}
    </Button>
  );
};

/** An input with a button that copies its value. */
export const CopyableInput = ({
  value,
  copyLabel,
  className,
  ...props
}: ComponentProps<typeof Input> & { value: string; copyLabel: string }) => (
  <div className="relative">
    <Input value={value} className={cn("pr-10", className)} {...props} />
    {/* Centred by margin: a pressed button nudges itself with a translate. */}
    <CopyButton
      text={value.trim()}
      label={copyLabel}
      className="absolute inset-y-0 right-1.5 my-auto"
    />
  </div>
);

type MediaDetailsProps = {
  item: MediaItem;
  /** The link the preview shows, which may be an unsaved edit. */
  url: string;
  /** The loaded media's size, once known. */
  naturalSize?: { width: number; height: number };
};

/** Dimensions, file size and type of what the preview shows. */
export const MediaDetails = ({ item, url, naturalSize }: MediaDetailsProps) => {
  const { id, stored } = item;
  // A video with no file link shows its poster, so the details describe the
  // poster: an image.
  const showsPoster = item.kind === "video" && !url;
  const fileUrl = showsPoster ? (item.posterUrl ?? "") : url;
  const kind = showsPoster ? "image" : item.kind;
  const key = stored ? `stored:${id}` : fileUrl;
  const [info, setInfo] = useState<{ key: string; value: MediaFileInfo }>();

  // The size and type live on the site or in the kept copy: an external read
  // for whatever the preview currently shows.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- reads file info for the shown media item
  useEffect(() => {
    let current = true;
    void getMediaFileInfo({ id, kind, stored }, fileUrl)
      .catch((): MediaFileInfo => ({}))
      .then((value) => {
        if (current) setInfo({ key, value });
      });
    return () => {
      current = false;
    };
  }, [key, id, kind, stored, fileUrl]);

  const loading = info?.key !== key;
  const savedSize = url === item.url;
  const width = naturalSize?.width ?? (savedSize ? item.width : undefined);
  const height = naturalSize?.height ?? (savedSize ? item.height : undefined);

  const rows = [
    {
      label: "Dimensions",
      value: width && height ? `${width} × ${height}` : undefined,
    },
    {
      label: "Size",
      value: info?.value.size ? formatBytes(info.value.size) : undefined,
    },
    {
      label: "Type",
      value: info?.value.type ? formatMediaType(info.value.type) : undefined,
    },
  ];

  return (
    <dl className="grid grid-cols-3 gap-2 rounded-lg bg-secondary/40 p-3">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex min-w-0 flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{label}</dt>
          <dd
            className={cn(
              "truncate text-sm font-medium tabular-nums",
              !value && "text-muted-foreground",
            )}
          >
            {value ?? (loading && label !== "Dimensions" ? "…" : "Unknown")}
          </dd>
        </div>
      ))}
    </dl>
  );
};
