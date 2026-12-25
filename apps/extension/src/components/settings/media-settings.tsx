import { useEffect, useState } from "react";
import { HardDrive, Link2, Save } from "lucide-react";
import { SettingsActionCard } from "@/components/settings/base/settings-action-card";
import {
  SettingsRadioGroup,
  SettingsRadioGroupItem,
} from "@/components/settings/base/settings-radio-group";
import { useStorageChange } from "@/hooks/use-storage-change";
import { getMediaStorageUsage } from "@/lib/media/blobs";
import { formatBytes } from "@/lib/media/encode";
import { getMediaItems, MEDIA_KEY } from "@/lib/media/storage";
import {
  getMediaSaveMode,
  MEDIA_SAVE_MODE_KEY,
  setMediaSaveMode,
  type MediaSaveMode,
} from "@/lib/preferences";
import { SettingsCard, SettingsSection } from "./settings-section";

const MODE_STORAGE_KEYS = [MEDIA_SAVE_MODE_KEY];
const MEDIA_STORAGE_KEYS = [MEDIA_KEY];

type Usage = { items: number; storedFiles: number; bytes: number };

const readUsage = async (): Promise<Usage> => {
  const [items, stored] = await Promise.all([
    getMediaItems(),
    getMediaStorageUsage(),
  ]);
  return {
    items: items.length,
    storedFiles: stored.count,
    bytes: stored.bytes,
  };
};

export const MediaSettings = () => {
  const [mode, setMode] = useState<MediaSaveMode>("link");
  const [usage, setUsage] = useState<Usage | null>(null);

  const refreshMode = () => void getMediaSaveMode().then(setMode);
  const refreshUsage = () => void readUsage().then(setUsage);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the save mode and media usage from storage on mount
  useEffect(() => {
    refreshMode();
    refreshUsage();
  }, []);
  // The save window remembers its last choice in the same preference.
  useStorageChange(MODE_STORAGE_KEYS, refreshMode);
  useStorageChange(MEDIA_STORAGE_KEYS, refreshUsage);

  const handleModeChange = (value: string) => {
    const next: MediaSaveMode = value === "copy" ? "copy" : "link";
    setMode(next);
    void setMediaSaveMode(next);
  };

  return (
    <SettingsSection
      title="Images & videos"
      description="Saving - Choose what a saved image keeps by default. The save window remembers your last choice."
      note="Videos are always saved as links. Pasted and dropped files are always kept"
    >
      <SettingsCard className="flex flex-col gap-3">
        <p className="text-base leading-tight">Default save mode</p>
        <SettingsRadioGroup
          aria-label="Default save mode"
          value={mode}
          onValueChange={handleModeChange}
          className="h-10 rounded-lg"
          inset
        >
          <SettingsRadioGroupItem value="link" className="gap-1.5 text-xs">
            <Link2 />
            Link only
          </SettingsRadioGroupItem>
          <SettingsRadioGroupItem value="copy" className="gap-1.5 text-xs">
            <Save />
            Keep a copy
          </SettingsRadioGroupItem>
        </SettingsRadioGroup>
        <p className="text-xs leading-relaxed opacity-60">
          {mode === "copy"
            ? "A copy stays on this device even if the site removes it. If a site refuses, the link is saved instead."
            : "Only the link is saved. It uses no space, but breaks if the site removes the image."}
        </p>
      </SettingsCard>
      <SettingsActionCard
        icon={<HardDrive />}
        title="Media storage used"
        description={
          usage
            ? `${formatBytes(usage.bytes)} for ${usage.storedFiles} kept ${usage.storedFiles === 1 ? "copy" : "copies"}, across ${usage.items} saved ${usage.items === 1 ? "item" : "items"}.`
            : "Measuring…"
        }
      />
    </SettingsSection>
  );
};
