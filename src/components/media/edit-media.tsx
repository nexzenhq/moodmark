import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Trash2, X } from "lucide-react";
import { TagEditor } from "@/components/moodmarks/tag-editor";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { deleteMediaWithUndo } from "@/lib/media/delete-undo";
import { allowMediaOrigin } from "@/lib/media/referer-rules";
import { updateMediaItem } from "@/lib/media/storage";
import type { MediaItem } from "@/types";
import { hostOf, mediaLabel } from "./filters";
import { CopyableInput, MediaDetails } from "./media-details";
import { MediaPreview } from "./media-preview";
import { Zoomable } from "./zoomable";

type EditMediaDrawerProps = {
  item: MediaItem | null;
  allTags: string[];
  onClose: () => void;
};

type BusyAction = "save" | "delete";

/** How long a link must stay unchanged before the preview loads it. */
const PREVIEW_URL_SETTLE_MS = 600;

const isWebUrl = (value: string) => {
  try {
    const { protocol, hostname } = new URL(value);
    return (protocol === "http:" || protocol === "https:") && hostname !== "";
  } catch {
    return false;
  }
};

/** Label, then the page's site when it isn't already the label. */
const describeItem = (item: MediaItem) => {
  const label = mediaLabel(item);
  const host = hostOf(item.pageUrl);
  return host && host !== label ? `${label} · ${host}` : label;
};

/** The Moodmarks edit drawer's layout, for an image or video. */
export const EditMediaDrawer = ({
  item,
  allTags,
  onClose,
}: EditMediaDrawerProps) => {
  // Keeps the last item while the drawer animates closed.
  const [lastItem, setLastItem] = useState(item);
  if (item && item !== lastItem) setLastItem(item);
  const visibleItem = item ?? lastItem;

  return (
    <Drawer
      direction="bottom"
      handleOnly
      shouldScaleBackground={false}
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent
        overlayClassName="bg-black/90"
        className="pointer-events-none! text-foreground before:hidden data-[vaul-drawer-direction=bottom]:top-0 data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-none dark:text-popover-foreground [&>div:first-child]:hidden"
      >
        {visibleItem ? (
          <EditMediaForm
            key={visibleItem.id}
            item={visibleItem}
            allTags={allTags}
            onClose={onClose}
          />
        ) : (
          <DrawerHeader>
            <DrawerTitle>Edit Details</DrawerTitle>
          </DrawerHeader>
        )}
      </DrawerContent>
    </Drawer>
  );
};

const EditMediaForm = ({
  item,
  allTags,
  onClose,
}: {
  item: MediaItem;
  allTags: string[];
  onClose: () => void;
}) => {
  const [title, setTitle] = useState(item.title);
  const [tags, setTags] = useState(item.tags);
  const [url, setUrl] = useState(item.url);
  const [pageUrl, setPageUrl] = useState(item.pageUrl ?? "");
  const [previewUrl, setPreviewUrl] = useState(item.url);
  // The preview's loaded size, tagged with the link it belongs to.
  const [natural, setNatural] = useState<{
    url: string;
    width: number;
    height: number;
  }>();
  const previewUrlTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [showErrors, setShowErrors] = useState(false);
  const [busy, setBusy] = useState<BusyAction | null>(null);
  const noun = item.kind === "video" ? "video" : "image";
  const Noun = item.kind === "video" ? "Video" : "Image";

  const trimmedUrl = url.trim();
  const trimmedPageUrl = pageUrl.trim();
  // A kept copy or a video's page can stand in for a missing link; a linked
  // image can't show without one.
  const urlError =
    trimmedUrl && !isWebUrl(trimmedUrl)
      ? "Enter a link starting with http:// or https://."
      : !trimmedUrl && item.kind === "image" && !item.stored
        ? "An image needs its link."
        : !trimmedUrl && !trimmedPageUrl && !item.posterUrl && !item.stored
          ? "Add this link or the page link."
          : "";
  const pageUrlError =
    trimmedPageUrl && !isWebUrl(trimmedPageUrl)
      ? "Enter a link starting with http:// or https://."
      : "";

  // The preview follows the link once typing settles, like a site's URL.
  const handleUrlChange = (value: string) => {
    setUrl(value);
    clearTimeout(previewUrlTimerRef.current);
    const next = value.trim();
    // An empty link is a valid edit too (a video falls back to its poster).
    if (next && !isWebUrl(next)) return;
    previewUrlTimerRef.current = setTimeout(() => {
      // A hotlink-protected host may need its referer rule first.
      void allowMediaOrigin(next).then(() => setPreviewUrl(next));
    }, PREVIEW_URL_SETTLE_MS);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    if (urlError || pageUrlError) {
      setShowErrors(true);
      return;
    }

    setBusy("save");
    const urlChanged = trimmedUrl !== item.url;
    try {
      await updateMediaItem(item.id, {
        title: title.trim(),
        tags: tags.filter(Boolean),
        url: trimmedUrl,
        pageUrl: trimmedPageUrl || undefined,
        // A new link may have a new shape; the card measures it again.
        ...(urlChanged && !item.stored
          ? { width: undefined, height: undefined }
          : {}),
      });
      toast.success(`The ${noun} is updated.`);
      onClose();
    } catch (cause) {
      console.error(`Could not update this ${noun}.`, cause);
      toast.error(`Could not update this ${noun}.`);
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (busy) return;

    setBusy("delete");
    try {
      await deleteMediaWithUndo([item.id]);
      onClose();
    } catch (cause) {
      console.error(`Could not delete this ${noun}.`, cause);
      toast.error(`Could not delete this ${noun}.`);
    } finally {
      setBusy(null);
    }
  };

  return (
    <form
      className="flex min-h-0 flex-1 gap-4"
      // The fields show their own messages.
      noValidate
      onSubmit={(event) => void handleSave(event)}
    >
      {/* The media on the dark overlay, like the Moodmarks site preview. */}
      <section
        aria-label={`${noun} preview`}
        className="dark hidden min-w-0 flex-1 items-center justify-center p-4 md:flex"
      >
        <div className="flex size-full min-h-0 min-w-0">
          <Zoomable>
            <MediaPreview
              // A new link starts fresh, not in the old one's broken state.
              key={item.stored ? item.id : previewUrl}
              item={item.stored ? item : { ...item, url: previewUrl }}
              variant="lightbox"
              onNaturalSize={(width, height) =>
                setNatural({ url: previewUrl, width, height })
              }
              className="h-[calc(100svh-6rem)] w-auto max-w-full object-contain"
            />
          </Zoomable>
        </div>
      </section>
      <div className="pointer-events-auto ml-auto flex w-3/4 shrink-0 flex-col rounded-xl border border-border bg-background sm:max-w-90 dark:bg-popover">
        <DrawerHeader className="flex-row items-center justify-between gap-3 group-data-[vaul-drawer-direction=bottom]/drawer-content:text-left">
          <div className="flex min-w-0 flex-col gap-1">
            <DrawerTitle>Edit Details</DrawerTitle>
            {/* Named for screen readers; the fields below say the rest. */}
            <DrawerDescription className="sr-only">
              {describeItem(item)}
            </DrawerDescription>
          </div>
          <DrawerClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close"
            >
              <X />
            </Button>
          </DrawerClose>
        </DrawerHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-4" data-vaul-no-drag>
          <FieldGroup>
            <MediaDetails
              item={item}
              url={previewUrl}
              naturalSize={natural?.url === previewUrl ? natural : undefined}
            />
            <Field>
              <FieldLabel htmlFor="edit-media-title">Title</FieldLabel>
              <Input
                id="edit-media-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Title (optional)"
              />
            </Field>
            <Field data-invalid={showErrors && Boolean(urlError)}>
              <FieldLabel htmlFor="edit-media-url">{Noun} link</FieldLabel>
              <CopyableInput
                copyLabel={`Copy ${noun} link`}
                id="edit-media-url"
                type="url"
                value={url}
                onChange={(event) => handleUrlChange(event.target.value)}
                placeholder={item.stored ? "None (kept copy)" : "https://..."}
                aria-invalid={showErrors && Boolean(urlError)}
              />
              {showErrors && urlError ? (
                <FieldError>{urlError}</FieldError>
              ) : (
                item.stored && (
                  <FieldDescription>
                    The kept copy stays as it is; this link is for reference.
                  </FieldDescription>
                )
              )}
            </Field>
            <Field data-invalid={showErrors && Boolean(pageUrlError)}>
              <FieldLabel htmlFor="edit-media-page-url">Page link</FieldLabel>
              <CopyableInput
                copyLabel="Copy page link"
                id="edit-media-page-url"
                type="url"
                value={pageUrl}
                onChange={(event) => setPageUrl(event.target.value)}
                placeholder="Where it was found (optional)"
                aria-invalid={showErrors && Boolean(pageUrlError)}
              />
              {showErrors && pageUrlError && (
                <FieldError>{pageUrlError}</FieldError>
              )}
            </Field>
            <TagEditor tags={tags} onTagsChange={setTags} allTags={allTags} />
          </FieldGroup>
        </div>

        <DrawerFooter className="flex-row items-center justify-between">
          <Button
            type="button"
            variant="destructive"
            disabled={busy !== null}
            onClick={() => void handleDelete()}
          >
            {busy === "delete" ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <Trash2 data-icon="inline-start" />
            )}
            Delete
          </Button>
          <div className="flex gap-2">
            <DrawerClose asChild>
              <Button
                type="button"
                variant="secondary"
                disabled={busy !== null}
              >
                Cancel
              </Button>
            </DrawerClose>
            <Button type="submit" disabled={busy !== null}>
              {busy === "save" && <Spinner data-icon="inline-start" />}
              Save
            </Button>
          </div>
        </DrawerFooter>
      </div>
    </form>
  );
};
