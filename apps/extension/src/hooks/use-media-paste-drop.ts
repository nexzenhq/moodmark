import { useEffect, useState } from "react";
import { toast } from "sonner";
import { MediaTooLargeError } from "@/lib/media/encode";
import { saveImageBlob, saveImageUrl } from "@/lib/media/save";
import { dragMayHoldImage, resolveTransfer } from "@/lib/media/transfer";
import { getMediaSaveMode } from "@/lib/preferences";

const TOAST_ID = "moodmark-media-intake";

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? "" : "s"}`;

const isEditableTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    Boolean(
      target.closest("input, textarea, select, [contenteditable='true']"),
    ));

const errorMessage = (cause: unknown) =>
  cause instanceof Error ? cause.message : "Something went wrong.";

/**
 * Pasted files are untitled, so the card reads "Pasted image": clipboard
 * screenshots are all named "image.png". Dropped files keep their name.
 */
const saveTransfer = async (data: DataTransfer, origin: "paste" | "drop") => {
  const source = resolveTransfer(data);
  if (!source) {
    toast.error("No image found in what you pasted or dropped.", {
      id: TOAST_ID,
    });
    return;
  }

  if (source.kind === "url") {
    toast.loading("Saving image…", { id: TOAST_ID });
    try {
      const result = await saveImageUrl(
        source.url,
        {},
        await getMediaSaveMode(),
      );
      if (result.fellBackToLink)
        toast.warning("Saved as a link: the site wouldn't share a copy.", {
          id: TOAST_ID,
        });
      else toast.success("Image saved.", { id: TOAST_ID });
    } catch (cause) {
      toast.error(`Couldn't save the image. ${errorMessage(cause)}`, {
        id: TOAST_ID,
      });
    }
    return;
  }

  const { files } = source;
  toast.loading(`Saving ${plural(files.length, "image")}…`, { id: TOAST_ID });
  // One at a time, so the board fills in order and memory stays flat.
  let saved = 0;
  const failures: string[] = [];
  for (const file of files) {
    try {
      const title = origin === "drop" ? file.name.replace(/\.[^.]+$/, "") : "";
      await saveImageBlob(file, { title });
      saved += 1;
    } catch (cause) {
      failures.push(
        cause instanceof MediaTooLargeError
          ? `${file.name} is too large`
          : `${file.name} couldn't be saved`,
      );
    }
  }

  if (failures.length === 0) {
    toast.success(`${plural(saved, "image")} saved.`, { id: TOAST_ID });
    return;
  }
  const summary = saved > 0 ? `${plural(saved, "image")} saved. ` : "";
  toast.error(`${summary}${failures.join("; ")}.`, { id: TOAST_ID });
};

/**
 * Paste (Cmd/Ctrl+V) and drag-and-drop of images while the media board is
 * mounted. Returns whether an image drag is over the window.
 *
 * Listens on `document`, which runs before the app-wide JSON import
 * dropzone on `window`; handling a drop here (preventDefault) tells that
 * dropzone to stand aside.
 */
export const useMediaPasteDrop = () => {
  const [dragging, setDragging] = useState(false);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- listens for paste and drag events on the document
  useEffect(() => {
    let depth = 0;

    const handlePaste = (event: ClipboardEvent) => {
      if (!event.clipboardData || isEditableTarget(event.target)) return;
      if (!resolveTransfer(event.clipboardData)) return;
      event.preventDefault();
      void saveTransfer(event.clipboardData, "paste");
    };

    const handleDragEnter = (event: DragEvent) => {
      if (!dragMayHoldImage(event.dataTransfer)) return;
      depth += 1;
      setDragging(true);
    };

    const handleDragOver = (event: DragEvent) => {
      if (!dragMayHoldImage(event.dataTransfer)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    };

    const handleDragLeave = (event: DragEvent) => {
      if (!dragMayHoldImage(event.dataTransfer)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0 || event.relatedTarget === null) {
        depth = 0;
        setDragging(false);
      }
    };

    const handleDrop = (event: DragEvent) => {
      depth = 0;
      setDragging(false);
      if (!event.dataTransfer || !dragMayHoldImage(event.dataTransfer)) return;
      event.preventDefault();
      void saveTransfer(event.dataTransfer, "drop");
    };

    document.addEventListener("paste", handlePaste);
    document.addEventListener("dragenter", handleDragEnter);
    document.addEventListener("dragover", handleDragOver);
    document.addEventListener("dragleave", handleDragLeave);
    document.addEventListener("drop", handleDrop);
    return () => {
      document.removeEventListener("paste", handlePaste);
      document.removeEventListener("dragenter", handleDragEnter);
      document.removeEventListener("dragover", handleDragOver);
      document.removeEventListener("dragleave", handleDragLeave);
      document.removeEventListener("drop", handleDrop);
    };
  }, []);

  return dragging;
};
