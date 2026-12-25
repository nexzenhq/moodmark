import { ImagePlus } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shown while an image is dragged over the media board. */
export const MediaDropOverlay = ({ visible }: { visible: boolean }) => (
  <div
    aria-hidden
    className={cn(
      "pointer-events-none fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-5 opacity-0 backdrop-blur-sm transition-opacity",
      visible && "opacity-100",
    )}
  >
    <div className="flex size-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-dashed border-[#f76f53]/70 text-[#d1cfc0]">
      <span className="flex size-14 items-center justify-center rounded-2xl bg-[#f76f53]/25 text-[#f76f53]">
        <ImagePlus className="size-6" />
      </span>
      <p className="font-instrument text-5xl italic">
        Drop to save
        <span className="font-extrabold text-[#f76f53]">.</span>
      </p>
      <p className="text-sm opacity-70">
        Files are kept here. Web images follow your save setting in Settings.
      </p>
    </div>
  </div>
);
