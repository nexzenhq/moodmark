import { atom } from "nanostores";
import { toast } from "sonner";
import { getBookmarks, parseBookmarks } from "@/lib/bookmarks/storage";
import type { Bookmark } from "@/types";

export type ImportDraft = {
	bookmarks: Bookmark[];
	existingIds: Set<string>;
};

/** Last parsed import file. Kept after closing so the dialog can animate out. */
export const $importDraft = atom<ImportDraft | null>(null);
export const $importOpen = atom(false);

const isJsonFile = (file: File) =>
	file.type === "application/json" || /\.json$/i.test(file.name);

/** Validates a Moodmark export file and opens the import review dialog. */
export const openImportFile = async (file: File) => {
	if (!isJsonFile(file)) {
		toast.error(`“${file.name}” is not a Moodmark JSON file.`);
		return;
	}

	try {
		const bookmarks = parseBookmarks(JSON.parse(await file.text()));
		const existingIds = new Set((await getBookmarks()).map(({ id }) => id));
		$importDraft.set({ bookmarks, existingIds });
		$importOpen.set(true);
	} catch {
		toast.error(`“${file.name}” is not a valid Moodmark export.`);
	}
};

export const setImportOpen = (open: boolean) => {
	$importOpen.set(open);
};
