import { useRef, useState } from "react";
import { Download, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getBookmarks, importBookmarks } from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import { openImportFile } from "@/stores/import";
import { setPage } from "@/stores/page";
import type { Bookmark } from "@/types";

type EmptyBoardProps = {
  onImported: (bookmarks: Bookmark[]) => void;
};

const isJsonFile = (file: File) =>
  file.type === "application/json" || file.name.toLowerCase().endsWith(".json");

const hasFiles = (event: React.DragEvent) =>
  Array.from(event.dataTransfer.types).includes("Files");

export const EmptyBoard = ({ onImported }: EmptyBoardProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const importFile = async (file: File) => {
    if (!isJsonFile(file)) {
      toast.error("Oh!We only accept Moodmark JSON files.");
      return;
    }

    try {
      const json: unknown = JSON.parse(await file.text());
      // Media exports and full backups go through the review dialog.
      if (!Array.isArray(json)) {
        await openImportFile(file);
        return;
      }
      const result = await importBookmarks(json);
      onImported(await getBookmarks());
      if (result.imported > 0) {
        toast.success(
          `${result.imported} moodmark${result.imported === 1 ? "" : "s"} imported.`,
        );
      } else {
        toast("No new moodmarks imported.");
      }
    } catch {
      toast.error("Invalid Moodmark JSON file.");
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      await importFile(file);
    } finally {
      event.target.value = "";
    }
  };

  const handleDragEnter = (event: React.DragEvent) => {
    event.preventDefault();
    if (!hasFiles(event)) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    if (!hasFiles(event)) return;
    event.dataTransfer.dropEffect = "copy";
  };

  const handleDragLeave = (event: React.DragEvent) => {
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) setIsDragging(false);
  };

  const handleDrop = async (event: React.DragEvent) => {
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);

    const file = event.dataTransfer.files[0];
    if (!file) return;
    await importFile(file);
  };

  return (
    <div
      className={cn(
        "absolute inset-0 flex items-center justify-center transition-colors",
        isDragging && "bg-primary/25 dark:bg-primary/10",
      )}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="flex flex-col items-center gap-8 text-center">
        <img src="/icon.png" alt="moody" className="size-[130px]" />

        <div className="flex flex-col items-center gap-2">
          <h1 className="font-instrument text-6xl italic">
            {isDragging ? "Drop it here" : "No moodmarks here"}
            <span className="font-extrabold text-primary">.</span>
          </h1>
          <div
            className={cn(
              "flex w-full max-w-118.75 gap-2 transition-opacity",
              isDragging && "opacity-0",
            )}
          >
            <Button
              variant="secondary"
              onClick={() => inputRef.current?.click()}
              className="h-11 w-full flex-1"
            >
              <Download />
              Import Moodmarks
            </Button>
            <Button
              className="h-11 w-full flex-1"
              onClick={() => setPage("explore")}
            >
              <Sparkles />
              Find Inspirations
            </Button>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="application/json"
          className="hidden"
          onChange={handleImport}
        />
      </div>
    </div>
  );
};
