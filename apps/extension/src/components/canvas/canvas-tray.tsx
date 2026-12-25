import { useEffect, useState, type DragEvent } from "react";
import { useStore } from "@nanostores/react";
import { Film, ImagePlus, Plus, X } from "lucide-react";
import { TagFilterMenu } from "@/components/bottom-nav/actions/tags-menu";
import { Noise } from "@/components/bottom-nav/base/noise";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import {
  NavRadioGroup,
  NavRadioGroupItem,
} from "@/components/bottom-nav/base/nav-radio-group";
import { NavSearch } from "@/components/bottom-nav/base/nav-search";
import { BarButton } from "@/components/canvas/bar-button";
import {
  keepKnownTagFilters,
  matchesSelectedTags,
} from "@/components/moodmarks/filters";
import { SiteFavicon } from "@/components/moodmarks/site-favicon";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMediaSrc } from "@/hooks/use-media-src";
import { useNearViewport } from "@/hooks/use-near-viewport";
import { useSiteShot } from "@/hooks/use-site-shot";
import { useTrayShortcut } from "@/hooks/use-tray-shortcut";
import { useStorageChange } from "@/hooks/use-storage-change";
import { getSiteShotSrc } from "@/lib/bookmarks/site-shots";
import { getBookmarks, getTags } from "@/lib/bookmarks/storage";
import { setCanvasDrag } from "@/lib/canvas/drag";
import {
  matchesTraySearch,
  toMediaEntry,
  toSiteEntry,
  type TrayEntry,
  type TrayTab,
} from "@/lib/canvas/library";
import { pickImages } from "@/lib/canvas/pick-images";
import { getMediaItems, MEDIA_KEY } from "@/lib/media/storage";
import {
  $canvasController,
  $canvasTrayOpen,
  setCanvasTrayOpen,
} from "@/stores/canvas";
import type { Bookmark, MediaItem } from "@/types";

const LIBRARY_KEYS = ["moodmark_bookmarks", "moodmark_tags", MEDIA_KEY];

/** Saved moodmarks and media, to drag or click onto the canvas. */
export const CanvasTray = () => {
  const open = useStore($canvasTrayOpen);
  useTrayShortcut();
  return open ? <TrayPanel /> : null;
};

const TrayPanel = () => {
  const controller = useStore($canvasController);
  const [entries, setEntries] = useState<TrayEntry[]>([]);
  const [tab, setTab] = useState<TrayTab>("site");
  const [query, setQuery] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [favouriteOnly, setFavouriteOnly] = useState(false);

  const refresh = () => {
    void Promise.all([getBookmarks(), getMediaItems(), getTags()])
      .then(([bookmarks, media, tags]) => {
        setEntries([...bookmarks.map(toSiteEntry), ...media.map(toMediaEntry)]);
        // A renamed or deleted tag must not stay on as a filter.
        setSelectedTags((current) => keepKnownTagFilters(current, tags));
      })
      .catch((cause) => console.error("Could not read the library.", cause));
  };
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the library from storage on mount
  useEffect(refresh, []);
  useStorageChange(LIBRARY_KEYS, refresh);

  const shown = entries.filter(
    (entry) =>
      entry.kind === tab &&
      (!favouriteOnly || entry.favourite) &&
      matchesSelectedTags(entry, selectedTags) &&
      matchesTraySearch(entry, query),
  );
  const filtered =
    query.trim() !== "" || selectedTags.length > 0 || favouriteOnly;
  const noun = tab === "site" ? "moodmarks" : "images & videos";

  const handleToggleTag = (tag: string) =>
    setSelectedTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    );
  const handleClearFilters = () => {
    setSelectedTags([]);
    setFavouriteOnly(false);
  };

  const handleClose = () => {
    setCanvasTrayOpen(false);
    controller?.focus();
  };
  const handleAddAll = () =>
    void controller?.addItems(
      tab,
      shown.map(({ id }) => id),
    );
  const handleUpload = () =>
    void pickImages().then((files) => controller?.addImages(files));

  return (
    <aside
      aria-label="Add to canvas"
      className="dark absolute top-4 right-4 bottom-24 z-30 flex w-72 max-w-[calc(100%-2rem)] flex-col gap-2 overflow-hidden rounded-[12px] border border-[#363636] bg-[#1F1F1F]/82 p-2.5 text-[#D1CFC0] shadow-[0_16px_40px_rgba(0,0,0,0.22)] backdrop-blur-[32px]"
    >
      <Noise className="-z-10" />
      <div className="flex h-8 items-center gap-2">
        <h2 className="grow px-1 text-sm font-semibold">Add to canvas</h2>
        <BarButton label="Upload images" onClick={handleUpload}>
          <ImagePlus />
        </BarButton>
        <BarButton label="Close" onClick={handleClose}>
          <X />
        </BarButton>
      </div>
      <div className="h-8 shrink-0">
        <NavRadioGroup
          value={tab}
          onValueChange={(value) => setTab(value as TrayTab)}
          aria-label="What to add"
        >
          <NavRadioGroupItem value="site">Moodmarks</NavRadioGroupItem>
          <NavRadioGroupItem value="media">Media</NavRadioGroupItem>
        </NavRadioGroup>
      </div>
      <div className="flex h-8 shrink-0 gap-2">
        <NavSearch
          value={query}
          onChange={setQuery}
          placeholder="Search..."
          className="max-w-full min-w-0"
        />
        <TagFilterMenu
          side="bottom"
          itemsLabel={noun}
          selectedTags={selectedTags}
          favouriteOnly={favouriteOnly}
          clearIncludesFavourites
          onToggleTag={handleToggleTag}
          onToggleFavouriteOnly={() => setFavouriteOnly((only) => !only)}
          onClear={handleClearFilters}
        />
      </div>
      <ScrollArea className="min-h-0 flex-1">
        {shown.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#D1CFC0]/55">
            {filtered ? `No ${noun} match.` : `No ${noun} saved yet.`}
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-2 pr-2">
            {shown.map((entry) => (
              <TrayItem
                key={entry.id}
                entry={entry}
                onAdd={() => void controller?.addItems(entry.kind, [entry.id])}
              />
            ))}
          </ul>
        )}
      </ScrollArea>
      <NavButton
        className="h-8 shrink-0"
        disabled={shown.length === 0}
        onClick={handleAddAll}
      >
        <Plus />
        Add {filtered ? "these" : "all"} {shown.length || ""}
      </NavButton>
    </aside>
  );
};

type TrayItemProps = { entry: TrayEntry; onAdd: () => void };

const TrayItem = ({ entry, onAdd }: TrayItemProps) => {
  const { ref, near } = useNearViewport<HTMLLIElement>("200px");
  const handleDragStart = (event: DragEvent) =>
    setCanvasDrag(event.dataTransfer, { kind: entry.kind, ids: [entry.id] });

  return (
    <li ref={ref} className="min-w-0">
      {/* The pictures are not draggable: a dragged <img> looks like a file. */}
      <button
        type="button"
        draggable
        onDragStart={handleDragStart}
        onClick={onAdd}
        title={`${entry.title}\nDrag onto the canvas, or click to add`}
        className="flex w-full cursor-grab flex-col gap-1 rounded-[8px] p-1 text-left outline-none hover:bg-[#050505]/30 focus-visible:ring-2 focus-visible:ring-[#F76F53] active:cursor-grabbing"
      >
        <span className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden rounded-[6px] bg-[#050505]/45">
          {near && entry.bookmark && <SitePicture bookmark={entry.bookmark} />}
          {near && entry.media && <MediaPicture media={entry.media} />}
        </span>
        <span className="w-full truncate text-[11px]">{entry.title}</span>
      </button>
    </li>
  );
};

const PICTURE_CLASS = "absolute inset-0 size-full object-cover object-top";

const SitePicture = ({
  bookmark: { url, favicon, ogImage },
}: {
  bookmark: Bookmark;
}) => {
  const shot = useSiteShot(url, "2grid");
  const [failed, setFailed] = useState(false);
  const src = shot ? getSiteShotSrc(shot) : ogImage;
  if (!src || failed) return <SiteFavicon url={url} favicon={favicon} />;
  return (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
      className={PICTURE_CLASS}
    />
  );
};

const MediaPicture = ({ media }: { media: MediaItem }) => {
  const src = useMediaSrc(media, true);
  const [failed, setFailed] = useState(false);
  const picture = media.kind === "video" ? media.posterUrl : src;
  if (!picture || failed)
    return media.kind === "video" ? <Film className="size-5" /> : null;
  return (
    <img
      src={picture}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
      className={PICTURE_CLASS}
    />
  );
};
