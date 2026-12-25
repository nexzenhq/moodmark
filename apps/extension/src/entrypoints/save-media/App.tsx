import { useCallback, useEffect, useState } from "react";
import { Check, ImagePlus, Images } from "lucide-react";
import { toast } from "sonner";
import { MediaPreview } from "@/components/media/media-preview";
import { MEDIA_FRAME_CLASS } from "@/components/media/media-card";
import { PopupHeader } from "@/components/popup/popup-header";
import { PopupShell } from "@/components/popup/popup-shell";
import { TagPicker } from "@/components/popup/tag-picker";
import {
  SettingsRadioGroup,
  SettingsRadioGroupItem,
} from "@/components/settings/base/settings-radio-group";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Toaster } from "@/components/ui/sonner";
import { getTags } from "@/lib/bookmarks/storage";
import { deleteMediaBlobs, getMediaBlob } from "@/lib/media/blobs";
import {
  getMediaDraft,
  removeMediaDraft,
  type MediaDraft,
} from "@/lib/media/drafts";
import {
  saveImageBlob,
  saveImageUrl,
  type SaveDetails,
} from "@/lib/media/save";
import { addMediaItem, getMediaItems } from "@/lib/media/storage";
import { openMoodmarks } from "@/lib/open-moodmarks";
import {
  getMediaSaveMode,
  setMediaSaveMode,
  type MediaSaveMode,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import type { MediaItem } from "@/types";

type Status = "loading" | "missing" | "ready" | "saving" | "saved";

const CLOSE_AFTER_SAVE_MS = 900;
const CLOSE_AFTER_FALLBACK_MS = 2800;

const draftId = new URLSearchParams(window.location.search).get("media") ?? "";

/** The draft as an item, so the board's preview can show it. */
const toPreviewItem = (draft: MediaDraft): MediaItem => ({
  id: draft.id,
  kind: draft.kind,
  url: draft.url,
  pageUrl: draft.pageUrl,
  posterUrl: draft.posterUrl,
  title: draft.title,
  tags: [],
  favourite: false,
  stored: draft.hasBytes,
  width: draft.width,
  height: draft.height,
  createdAt: 0,
});

/** One line on what saving will keep. */
const describeSave = (draft: MediaDraft, mode: MediaSaveMode) => {
  if (draft.kind === "video") return "Videos are saved as links.";
  if (draft.hasBytes) return "This image has no web link, so a copy is kept.";
  if (mode === "copy")
    return "A copy stays on this device, even if the site removes it.";
  return "Only the link is saved. It breaks if the site removes the image.";
};

const SaveMediaApp = () => {
  const [status, setStatus] = useState<Status>("loading");
  const [draft, setDraft] = useState<MediaDraft | null>(null);
  const [title, setTitle] = useState("");
  const [allTags, setAllTags] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [favourite, setFavourite] = useState(false);
  const [mode, setMode] = useState<MediaSaveMode>("link");
  const [mediaCount, setMediaCount] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const refreshTags = useCallback(async () => {
    const tags = await getTags();
    setAllTags(tags);
    return tags;
  }, []);

  const reportError = useCallback((message: string, cause: unknown) => {
    console.error(message, cause);
    setError(message);
  }, []);

  // One read when the window opens; the draft never changes after that.
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the draft, tags and save mode from storage on mount
  useEffect(() => {
    const load = async () => {
      try {
        const [nextDraft, tags, savedMode, items] = await Promise.all([
          draftId ? getMediaDraft(draftId) : null,
          getTags(),
          getMediaSaveMode(),
          getMediaItems(),
        ]);
        setAllTags(tags);
        setMode(savedMode);
        setMediaCount(items.length);
        if (!nextDraft) {
          setStatus("missing");
          return;
        }
        setDraft(nextDraft);
        setTitle(nextDraft.title);
        setStatus("ready");
      } catch (cause) {
        reportError("Could not load your Moodmark data.", cause);
        setStatus("missing");
      }
    };
    void load();
  }, [reportError]);

  const canChooseMode =
    draft?.kind === "image" && !draft.hasBytes && !!draft.url;
  const canSave =
    status === "ready" &&
    !!draft &&
    (draft.kind === "video" || draft.hasBytes || !!draft.url);

  const handleModeChange = (value: string) => {
    const next: MediaSaveMode = value === "copy" ? "copy" : "link";
    setMode(next);
    // The last choice becomes the default, here and in Settings.
    void setMediaSaveMode(next);
  };

  const saveDraft = async (current: MediaDraft) => {
    const details: SaveDetails = {
      title,
      tags: selectedTags,
      favourite,
      pageUrl: current.pageUrl,
      width: current.width,
      height: current.height,
      fromImageElement: true,
    };

    if (current.kind === "video") {
      await addMediaItem({
        ...toPreviewItem(current),
        title: title.trim(),
        tags: selectedTags,
        favourite,
        stored: false,
        createdAt: Date.now(),
      });
      return false;
    }

    if (current.hasBytes) {
      const blob = await getMediaBlob(current.id);
      if (!blob)
        throw new Error("The image is no longer available. Save it again.");
      await saveImageBlob(blob, details, "", current.id);
      return false;
    }

    const result = await saveImageUrl(current.url, details, mode);
    return result.fellBackToLink;
  };

  const handleSave = async () => {
    if (!draft || !canSave) return;
    setStatus("saving");
    setError(null);
    try {
      const fellBackToLink = await saveDraft(draft);
      await removeMediaDraft(draft.id);
      setStatus("saved");
      if (fellBackToLink)
        toast.warning("Saved as a link: the site wouldn't share a copy.");
      window.setTimeout(
        () => window.close(),
        fellBackToLink ? CLOSE_AFTER_FALLBACK_MS : CLOSE_AFTER_SAVE_MS,
      );
    } catch (cause) {
      reportError(
        cause instanceof Error ? cause.message : "Could not save this.",
        cause,
      );
      setStatus("ready");
    }
  };

  const handleCancel = async () => {
    if (draft) {
      await Promise.allSettled([
        removeMediaDraft(draft.id),
        draft.hasBytes ? deleteMediaBlobs([draft.id]) : undefined,
      ]);
    }
    window.close();
  };

  const handleOpenBoard = () => {
    void openMoodmarks("media").then(() => window.close());
  };

  return (
    <PopupShell className="min-h-svh w-full max-w-none">
      <PopupHeader count={mediaCount} marked={status === "saved"} />

      {status === "missing" && (
        <p className="mb-6 text-sm text-muted-foreground">
          This save has expired. Right-click the image or video again.
        </p>
      )}

      {draft && (
        <>
          <div className={cn(MEDIA_FRAME_CLASS, "mb-4 max-h-56")}>
            <MediaPreview
              item={toPreviewItem(draft)}
              variant="card"
              className="max-h-55 object-contain"
            />
          </div>
          {draft.note && (
            <p className="mb-3 text-xs text-muted-foreground">{draft.note}</p>
          )}

          <Input
            className="mb-3"
            aria-label="Title"
            placeholder="Title (optional)"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />

          <TagPicker
            allTags={allTags}
            refreshTags={refreshTags}
            selectedTags={selectedTags}
            onSelectedTagsChange={setSelectedTags}
            favourite={favourite}
            onFavouriteChange={setFavourite}
            onError={reportError}
          />

          {canChooseMode ? (
            <SettingsRadioGroup
              inset
              value={mode}
              onValueChange={handleModeChange}
              aria-label="How to save"
              className="mb-2"
            >
              <SettingsRadioGroupItem value="link" className="text-sm">
                Link only
              </SettingsRadioGroupItem>
              <SettingsRadioGroupItem value="copy" className="text-sm">
                Keep a copy
              </SettingsRadioGroupItem>
            </SettingsRadioGroup>
          ) : null}
          <p className="mb-6 text-sm text-muted-foreground">
            {describeSave(draft, mode)}
          </p>
        </>
      )}

      {error ? (
        <p className="mb-4 text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mb-3 flex gap-1">
        {status === "saved" ? (
          <Button
            size="lg"
            variant="secondary"
            className="pointer-events-none flex-1 bg-emerald-800 text-emerald-500 dark:bg-emerald-600/25 dark:text-emerald-500/80"
          >
            <Check data-icon="inline-start" />
            Saved!
          </Button>
        ) : (
          <>
            <Button
              className="flex-1"
              size="lg"
              disabled={!canSave}
              onClick={() => void handleSave()}
            >
              <ImagePlus data-icon="inline-start" />
              {status === "saving" ? "Saving..." : "Save to Moodmark"}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              disabled={status === "saving"}
              onClick={() => void handleCancel()}
            >
              Cancel
            </Button>
          </>
        )}
      </div>
      <Button variant="popupSecondary" size="lg" onClick={handleOpenBoard}>
        <Images data-icon="inline-start" />
        Open images & videos
      </Button>
      <Toaster position="bottom-center" />
    </PopupShell>
  );
};

export default SaveMediaApp;
