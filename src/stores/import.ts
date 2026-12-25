import { atom } from "nanostores";
import { toast } from "sonner";
import { parseImportFile, type ParsedImport } from "@/lib/backup/import";
import { getBookmarks } from "@/lib/bookmarks/storage";
import { getBoards } from "@/lib/canvas/boards";
import { getMediaItems } from "@/lib/media/storage";

export type ImportDraft = ParsedImport & {
  /** Unique per opened file, so the dialog resets even for the same file. */
  id: number;
  existingIds: Set<string>;
  existingMediaIds: Set<string>;
  existingCanvasIds: Set<string>;
};

/** Last parsed import file. Kept after closing so the dialog can animate out. */
export const $importDraft = atom<ImportDraft | null>(null);
export const $importOpen = atom(false);

let lastDraftId = 0;

const isJsonFile = (file: File) =>
  file.type === "application/json" || /\.json$/i.test(file.name);

/**
 * Reads any Moodmark export (moodmarks, media, or a full backup) and opens
 * the import review dialog.
 */
export const openImportFile = async (file: File) => {
  if (!isJsonFile(file)) {
    toast.error(`“${file.name}” is not a Moodmark JSON file.`);
    return;
  }

  try {
    const parsed = parseImportFile(JSON.parse(await file.text()));
    const [bookmarks, media, boards] = await Promise.all([
      getBookmarks(),
      getMediaItems(),
      getBoards(),
    ]);
    $importDraft.set({
      ...parsed,
      id: ++lastDraftId,
      existingIds: new Set(bookmarks.map(({ id }) => id)),
      existingMediaIds: new Set(media.map(({ id }) => id)),
      existingCanvasIds: new Set(boards.map(({ id }) => id)),
    });
    $importOpen.set(true);
  } catch {
    toast.error(`“${file.name}” is not a valid Moodmark export.`);
  }
};

export const setImportOpen = (open: boolean) => {
  $importOpen.set(open);
};
