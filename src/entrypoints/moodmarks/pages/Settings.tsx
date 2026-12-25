import { useEffect, useRef, useState } from "react";
import { SettingsActions } from "@/components/bottom-nav/actions/settibgs-action";
import { BackdropSettings } from "@/components/settings/backdrop-settings";
import { DangerZoneSettings } from "@/components/settings/danger-zone-settings";
import { DesignAnalysisSettings } from "@/components/settings/design-analysis-settings";
import { DefaultTagsSettings } from "@/components/settings/default-tags-settings";
import { LibrarySettings } from "@/components/settings/library-settings";
import { MediaSettings } from "@/components/settings/media-settings";
import { SyncSettings } from "@/components/settings/sync-settings";
import { TagListSettings } from "@/components/settings/tag-list-settings";
import { keepKnownTagFilters } from "@/components/moodmarks/filters";
import { useStorageChange } from "@/hooks/use-storage-change";
import { getTags } from "@/lib/bookmarks/storage";
import { sameTagList } from "@/lib/bookmarks/tags";
import { getDefaultOpenTags } from "@/lib/preferences";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
  id: "settings",
  label: "Settings",
  icon: "settings",
  order: 30,
} satisfies MoodmarkPageMetadata;

export const PageActions = SettingsActions;

const TAG_STORAGE_KEYS = ["moodmark_tags", "moodmark_default_open_tags"];

const SettingsPage = () => {
  const [tags, setTags] = useState<string[]>([]);
  const [defaultTags, setDefaultTags] = useState<string[]>([]);

  const latestReadRef = useRef(0);

  const refreshTags = () => {
    const read = ++latestReadRef.current;
    void Promise.all([getTags(), getDefaultOpenTags()]).then(
      ([nextTags, nextDefaultTags]) => {
        if (read !== latestReadRef.current) return;
        const nextDefaults = keepKnownTagFilters(nextDefaultTags, nextTags);
        setTags((current) =>
          sameTagList(current, nextTags) ? current : nextTags,
        );
        setDefaultTags((current) =>
          sameTagList(current, nextDefaults) ? current : nextDefaults,
        );
      },
    );
  };

  // A local edit is newer than any read still in flight, so it cancels them.
  // The edit's own storage change then triggers a fresh read.
  const applyTags = (next: string[]) => {
    latestReadRef.current += 1;
    setTags(next);
  };
  const applyDefaultTags = (next: string[]) => {
    latestReadRef.current += 1;
    setDefaultTags(next);
  };

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads tags from storage on mount
  useEffect(refreshTags, []);
  // Tags also change outside this page: imports, the popup, another tab.
  useStorageChange(TAG_STORAGE_KEYS, refreshTags);

  return (
    <main className="mx-auto grid w-full max-w-[1600px] items-start gap-8">
      <div className="">
        <BackdropSettings />
        <DefaultTagsSettings
          tags={tags}
          defaultTags={defaultTags}
          onDefaultTagsChange={applyDefaultTags}
        />
        <TagListSettings
          tags={tags}
          defaultTags={defaultTags}
          onTagsChange={applyTags}
          onDefaultTagsChange={applyDefaultTags}
        />
        <MediaSettings />
        <DesignAnalysisSettings />
        <SyncSettings />
        <LibrarySettings />
        <DangerZoneSettings
          defaultTags={defaultTags}
          onTagsReset={(nextTags, nextDefaults) => {
            applyTags(nextTags);
            applyDefaultTags(nextDefaults);
          }}
        />
      </div>
    </main>
  );
};
// "overflow-hidden rounded-[1.75rem] border border-border bg-background/35 shadow-2xl shadow-black/5 backdrop-blur-xl";
export default SettingsPage;
