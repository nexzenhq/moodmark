import { useEffect, useMemo, useState } from "react";
import { BrushCleaning, Heart } from "lucide-react";
import {
  countByTag,
  matchesBoardFilters,
  UNTAGGED_FILTER,
  UNTAGGED_LABEL,
} from "@/components/moodmarks/filters";
import { SettingsButton } from "@/components/settings/base/settings-button";
import { SettingsPill } from "@/components/settings/base/settings-pill";
import { useStorageRevision } from "@/hooks/use-storage-change";
import { getBookmarks } from "@/lib/bookmarks/storage";
import {
  getDefaultFavouriteOnly,
  setDefaultFavouriteOnly,
  setDefaultOpenTags,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";
import type { Bookmark } from "@/types";
import { SettingsCard, SettingsSection } from "./settings-section";

type DefaultTagsSettingsProps = {
  tags: string[];
  defaultTags: string[];
  onDefaultTagsChange: (tags: string[]) => void;
};

const BOOKMARK_STORAGE_KEYS = ["moodmark_bookmarks"];

const padCount = (count: number | null) =>
  count == null ? "--" : String(count).padStart(2, "0");

export const DefaultTagsSettings = ({
  tags,
  defaultTags,
  onDefaultTagsChange,
}: DefaultTagsSettingsProps) => {
  const [bookmarks, setBookmarks] = useState<Bookmark[] | null>(null);
  const [favouriteOnly, setFavouriteOnly] = useState(false);
  // Counts must follow imports, resets, and saves made from the popup.
  const bookmarksRevision = useStorageRevision(BOOKMARK_STORAGE_KEYS);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- reads bookmarks from storage when tags or the library change
  useEffect(() => {
    let cancelled = false;
    void getBookmarks().then((next) => {
      if (cancelled) return;
      setBookmarks(next);
    });
    return () => {
      cancelled = true;
    };
  }, [tags, bookmarksRevision]);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the saved favourite-only default from storage
  useEffect(() => {
    void getDefaultFavouriteOnly().then(setFavouriteOnly);
  }, []);

  const counts = useMemo(
    () => (bookmarks ? countByTag(tags, bookmarks) : {}),
    [bookmarks, tags],
  );

  const untaggedCount = bookmarks
    ? bookmarks.filter((bookmark) => bookmark.tags.length === 0).length
    : null;
  const favouriteCount = bookmarks
    ? bookmarks.filter((bookmark) => bookmark.favourite).length
    : null;
  const shownCount = bookmarks
    ? bookmarks.filter((bookmark) =>
        matchesBoardFilters(bookmark, "", defaultTags, favouriteOnly),
      ).length
    : null;

  // "No tags" is a tag filter too, so it counts towards both sides.
  const totalFilterCount = tags.length + 1;
  const untaggedSelected = defaultTags.includes(UNTAGGED_FILTER);
  const hasSelection = defaultTags.length > 0 || favouriteOnly;

  const handleToggleTag = (tag: string) => {
    const next = defaultTags.includes(tag)
      ? defaultTags.filter((item) => item !== tag)
      : [...defaultTags, tag];
    onDefaultTagsChange(next);
    void setDefaultOpenTags(next);
  };

  const handleToggleFavouriteOnly = () => {
    const next = !favouriteOnly;
    setFavouriteOnly(next);
    void setDefaultFavouriteOnly(next);
  };

  const handleClearSelection = () => {
    onDefaultTagsChange([]);
    setFavouriteOnly(false);
    void setDefaultOpenTags([]);
    void setDefaultFavouriteOnly(false);
  };

  return (
    <SettingsSection
      title="Default tags filter"
      description="Opening view - Selected tags filter the board on a fresh Moodmark load (helpful for performance)"
      note="Leave all unselected to show everything by default (may lag)"
    >
      <SettingsCard className="flex flex-col gap-6 xl:flex-row xl:items-start xl:gap-8">
        <div className="flex shrink-0 flex-col gap-3">
          <div className="flex gap-6" aria-live="polite">
            <Stat
              label="Moodmarks shown"
              value={shownCount}
              total={bookmarks ? bookmarks.length : null}
            />
            <Stat
              label="Tags selected"
              value={defaultTags.length}
              total={totalFilterCount}
              highlighted={defaultTags.length > 0}
            />
          </div>
          <SettingsButton
            raised
            className="w-full gap-2"
            disabled={!hasSelection}
            onClick={handleClearSelection}
          >
            <BrushCleaning />
            Clear All Selection
          </SettingsButton>
        </div>

        <div className="flex min-w-0 flex-1 flex-wrap gap-1.5 xl:pt-1">
          <SettingsPill
            selected={untaggedSelected}
            count={untaggedCount}
            onClick={() => handleToggleTag(UNTAGGED_FILTER)}
          >
            {UNTAGGED_LABEL}
          </SettingsPill>
          <SettingsPill
            selected={favouriteOnly}
            count={favouriteCount}
            aria-label="Favorites only"
            onClick={handleToggleFavouriteOnly}
          >
            <Heart className={cn(favouriteOnly && "fill-current")} />
          </SettingsPill>
          {tags.map((tag) => (
            <SettingsPill
              key={tag}
              selected={defaultTags.includes(tag)}
              count={counts[tag]}
              onClick={() => handleToggleTag(tag)}
            >
              {tag}
            </SettingsPill>
          ))}
        </div>
      </SettingsCard>
    </SettingsSection>
  );
};

const Stat = ({
  label,
  value,
  total,
  highlighted = true,
}: {
  label: string;
  value: number | null;
  total: number | null;
  highlighted?: boolean;
}) => (
  <div className="flex flex-col gap-1">
    <p className="text-sm whitespace-nowrap">{label}</p>
    <p className="text-3xl leading-none font-medium whitespace-nowrap tabular-nums">
      <span className={cn(highlighted && "text-[#f76f53]")}>
        {padCount(value)}
      </span>
      <span className="font-normal"> / {padCount(total)}</span>
    </p>
  </div>
);
