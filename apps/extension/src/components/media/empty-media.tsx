import { useRef, type ChangeEvent } from "react";
import { Download, Images } from "lucide-react";
import { Button } from "@/components/ui/button";
import { openImportFile } from "@/stores/import";
import {
  EMPTY_ACTION_CLASS,
  EmptyState,
  SaveHints,
} from "./media-empty-states";

/**
 * Nothing is saved yet: how to save the first image or video, and an import
 * for a media export or backup. Dropping an export anywhere also imports.
 */
export const EmptyMedia = () => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void openImportFile(file);
  };

  return (
    <EmptyState
      icon={Images}
      title="No images or videos yet"
      description="Save inspiration from anywhere on the web. It shows up here."
    >
      <SaveHints />
      <div className="flex flex-col items-center gap-2">
        <Button
          variant="secondary"
          className={EMPTY_ACTION_CLASS}
          onClick={() => inputRef.current?.click()}
        >
          <Download data-icon="inline-start" />
          Import media
        </Button>
        <p className="text-xs text-muted-foreground">
          A media export or full backup. You can also drop the file here.
        </p>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="application/json"
        className="hidden"
        onChange={handleImportFile}
      />
    </EmptyState>
  );
};
