import { useEffect, useState } from "react";
import { useStorageChange } from "@/hooks/use-storage-change";
import { cn } from "@/lib/utils";
import {
  DEFAULT_BACKGROUND,
  getBackgroundPreferences,
  toBackgroundImageFilter,
  type BackgroundPreferences,
} from "@/lib/preferences";

import bgMainDark from "~/assets/bg-main-dark.jpg";
import bgMainLight from "~/assets/bg-main-light.jpg";

const BACKGROUND_STORAGE_KEYS = ["moodmark_background"];

type BgProps = {
  className?: string;
  dark: boolean;
};

export function Bg({ className, dark }: BgProps) {
  const [preferences, setPreferences] =
    useState<BackgroundPreferences>(DEFAULT_BACKGROUND);

  const refresh = () => void getBackgroundPreferences().then(setPreferences);
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads background preferences from storage on mount
  useEffect(refresh, []);
  useStorageChange(BACKGROUND_STORAGE_KEYS, refresh);

  const customImage = dark ? preferences.darkImage : preferences.lightImage;
  const options = dark ? preferences.darkOptions : preferences.lightOptions;

  return (
    <div
      className={cn(
        "pointer-events-none fixed inset-0 z-0 overflow-hidden select-none",
        className,
      )}
    >
      <div
        className="absolute -inset-8 bg-cover bg-no-repeat"
        style={{
          backgroundImage: `url(${customImage || (dark ? bgMainDark : bgMainLight)})`,
          backgroundPosition: `${options.horizontalPosition} ${options.verticalPosition}`,
          filter: toBackgroundImageFilter(options),
          transform: options.blur > 0 ? "scale(1.04)" : undefined,
        }}
      />
      {options.dim > 0 && (
        <div
          className="absolute inset-0 bg-black"
          style={{ opacity: options.dim / 100 }}
        />
      )}
    </div>
  );
}
