import { useEffect, useRef, useState } from "react";
import { FileJson } from "lucide-react";
import { cn } from "@/lib/utils";
import { openImportFile } from "@/stores/import";

const hasFiles = (event: DragEvent) =>
  Array.from(event.dataTransfer?.types ?? []).includes("Files");

/**
 * Lets a Moodmark export be dropped anywhere on the page. Drop targets that
 * handle files themselves (e.g. the backdrop preview) call preventDefault,
 * which this listener respects.
 */
export const ImportDropzone = () => {
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isOverOtherTarget, setIsOverOtherTarget] = useState(false);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- listens for file drags on the window
  useEffect(() => {
    const reset = () => {
      dragDepthRef.current = 0;
      setIsDragging(false);
      setIsOverOtherTarget(false);
    };

    const handleDragEnter = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      dragDepthRef.current += 1;
      setIsDragging(true);
    };

    const handleDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      setIsOverOtherTarget(event.defaultPrevented);
      if (event.defaultPrevented) return;
      // Without this the browser would navigate to the dropped file.
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    };

    const handleDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0 || event.relatedTarget === null) reset();
    };

    const handleDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      reset();
      if (event.defaultPrevented) return;
      event.preventDefault();

      const file = event.dataTransfer?.files[0];
      if (file) void openImportFile(file);
    };

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);
    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
    };
  }, []);

  const visible = isDragging && !isOverOtherTarget;

  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-5 opacity-0 backdrop-blur-sm transition-opacity",
        visible && "opacity-100",
      )}
    >
      <div className="flex size-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-[#f76f53]/70 text-[#d1cfc0]">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-[#f76f53]/25 text-[#f76f53]">
          <FileJson className="size-6" />
        </span>
        <p className="font-instrument text-5xl italic">
          Drop to import
          <span className="font-extrabold text-[#f76f53]">.</span>
        </p>
        <p className="text-sm opacity-70">
          Any Moodmark JSON export. You’ll review every item before it’s added.
        </p>
      </div>
    </div>
  );
};
