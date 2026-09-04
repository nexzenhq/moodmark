import type { ReactNode } from "react";
import { toast } from "sonner";
import { restoreBookmarks } from "@/lib/bookmarks/storage";
import { $selectMenuOpen } from "@/stores/nav";
import { setBoardSelectedIds } from "@/stores/board";
import type { Bookmark } from "@/types";

export const DELETE_UNDO_TOAST_DURATION_MS = 4000;
const DELETE_UNDO_TOAST_ID = "moodmark-delete-undo";

type PendingDeleteUndo = {
	bookmarks: Bookmark[];
	previousOrder: string[];
	selectedIds: string[];
	consumed: boolean;
};

let pending: PendingDeleteUndo | null = null;

export const hasPendingDeleteUndo = () => pending !== null && !pending.consumed;

const performUndo = async (snapshot: PendingDeleteUndo) => {
	if (snapshot.consumed) return;
	snapshot.consumed = true;
	if (pending === snapshot) pending = null;
	toast.dismiss(DELETE_UNDO_TOAST_ID);

	try {
		await restoreBookmarks(snapshot.bookmarks, snapshot.previousOrder);
		if ($selectMenuOpen.get()) {
			setBoardSelectedIds(snapshot.selectedIds);
		}
		const count = snapshot.bookmarks.length;
		toast.success(
			count === 1 ? "Moodmark restored." : `Restored ${count} moodmarks.`,
		);
	} catch (cause) {
		console.error("Could not undo delete.", cause);
		toast.error("Could not undo delete.");
	}
};

export const offerDeleteUndo = (options: {
	bookmarks: Bookmark[];
	previousOrder: string[];
	selectedIds?: string[];
	message: string;
	description: ReactNode;
}) => {
	if (options.bookmarks.length === 0) return;

	const snapshot: PendingDeleteUndo = {
		bookmarks: options.bookmarks,
		previousOrder: options.previousOrder,
		selectedIds: options.selectedIds ?? options.bookmarks.map((b) => b.id),
		consumed: false,
	};
	pending = snapshot;

	toast.success(options.message, {
		id: DELETE_UNDO_TOAST_ID,
		description: options.description,
		duration: DELETE_UNDO_TOAST_DURATION_MS,
		action: {
			label: "Undo",
			onClick: () => {
				void performUndo(snapshot);
			},
		},
		onDismiss: () => {
			if (pending === snapshot && !snapshot.consumed) pending = null;
		},
		onAutoClose: () => {
			if (pending === snapshot && !snapshot.consumed) pending = null;
		},
	});
};

export const undoLastDelete = async () => {
	if (!pending || pending.consumed) return;
	await performUndo(pending);
};
