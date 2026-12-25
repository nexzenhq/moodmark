import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { Archive, Download, Images, Upload } from "lucide-react";
import { toast } from "sonner";
import { SettingsActionCard } from "@/components/settings/base/settings-action-card";
import { SettingsButton } from "@/components/settings/base/settings-button";
import { useStorageChange } from "@/hooks/use-storage-change";
import {
  downloadBackupExport,
  downloadMediaExport,
  estimateExportSizes,
} from "@/lib/backup/export";
import { downloadBookmarksJson, getBookmarks } from "@/lib/bookmarks/storage";
import { CANVAS_REVISION_KEY } from "@/lib/canvas/boards";
import { formatBytes } from "@/lib/media/encode";
import { MEDIA_KEY } from "@/lib/media/storage";
import { openImportFile } from "@/stores/import";
import { SettingsSection } from "./settings-section";

const LIBRARY_STORAGE_KEYS = [
  "moodmark_bookmarks",
  "moodmark_tags",
  MEDIA_KEY,
  CANVAS_REVISION_KEY,
];

type Busy = "media" | "backup" | null;
type Sizes = { media: number; backup: number };

const sizeNote = (bytes: number | undefined) =>
  bytes === undefined ? "Measuring size…" : `About ${formatBytes(bytes)}.`;

export const LibrarySettings = () => {
  const importInputRef = useRef<HTMLInputElement>(null);
  const [sizes, setSizes] = useState<Sizes | null>(null);
  const [busy, setBusy] = useState<Busy>(null);

  const refreshSizes = () => {
    void estimateExportSizes()
      .then(setSizes)
      .catch((cause) => console.error("Could not measure exports.", cause));
  };
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads library sizes from storage on mount
  useEffect(refreshSizes, []);
  useStorageChange(LIBRARY_STORAGE_KEYS, refreshSizes);

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    void openImportFile(file);
  };

  const handleExportBookmarks = () => {
    void getBookmarks().then((bookmarks) => {
      downloadBookmarksJson(bookmarks);
      toast.success(`Exported ${bookmarks.length} moodmarks.`);
    });
  };

  const runExport = async (
    kind: Exclude<Busy, null>,
    task: () => Promise<string>,
  ) => {
    setBusy(kind);
    try {
      toast.success(await task());
    } catch (cause) {
      console.error("Could not export.", cause);
      toast.error("Could not export.");
    } finally {
      setBusy(null);
    }
  };

  const handleExportMedia = () =>
    void runExport("media", async () => {
      const count = await downloadMediaExport();
      return `Exported ${count} images & videos.`;
    });

  const handleExportBackup = () =>
    void runExport("backup", async () => {
      const counts = await downloadBackupExport();
      return `Exported ${counts.bookmarks} moodmarks, ${counts.media} images & videos and ${counts.canvases} canvases.`;
    });

  return (
    <SettingsSection
      title="Move your data"
      description="Library - Import any Moodmark export, or download your moodmarks, your media, or everything as JSON."
      note="Imports never overwrite what you already have. Kept copies of images are included in media exports, so those files can be large"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <SettingsActionCard
          icon={<Download />}
          title="Import"
          description="Moodmarks, media or a full backup. Or drop a file anywhere."
        >
          <SettingsButton
            raised
            onClick={() => importInputRef.current?.click()}
          >
            Choose file
          </SettingsButton>
        </SettingsActionCard>
        <SettingsActionCard
          icon={<Upload />}
          title="Export moodmarks"
          description="Every saved site, in one file."
        >
          <SettingsButton raised onClick={handleExportBookmarks}>
            Export
          </SettingsButton>
        </SettingsActionCard>
        <SettingsActionCard
          icon={<Images />}
          title="Export media"
          description={`Images & videos with their kept copies. ${sizeNote(sizes?.media)}`}
        >
          <SettingsButton
            raised
            disabled={busy !== null}
            onClick={handleExportMedia}
          >
            {busy === "media" ? "Exporting..." : "Export"}
          </SettingsButton>
        </SettingsActionCard>
        <SettingsActionCard
          icon={<Archive />}
          title="Export everything"
          description={`Moodmarks, media, canvases and tags. ${sizeNote(sizes?.backup)}`}
        >
          <SettingsButton
            raised
            disabled={busy !== null}
            onClick={handleExportBackup}
          >
            {busy === "backup" ? "Exporting..." : "Export"}
          </SettingsButton>
        </SettingsActionCard>
      </div>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportFile}
      />
    </SettingsSection>
  );
};
