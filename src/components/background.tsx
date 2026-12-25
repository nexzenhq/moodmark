import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import {
  DEFAULT_BACKGROUND,
  getBackgroundPreferences,
  toBackgroundImageFilter,
  type BackgroundPreferences,
} from "@/lib/preferences";

import bgMainDark from "~/assets/bg-main-dark.jpg";
import bgMainLight from "~/assets/bg-main-light.jpg";

type BgProps = {
  className?: string;
  dark: boolean;
};

export function Bg({ className, dark }: BgProps) {
  const [preferences, setPreferences] =
    useState<BackgroundPreferences>(DEFAULT_BACKGROUND);

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads background preferences and follows their storage changes
  useEffect(() => {
    void getBackgroundPreferences().then(setPreferences);

    const handleStorageChange = (
      changes: { [key: string]: Browser.storage.StorageChange },
      area: string,
    ) => {
      if (area !== "local" || !changes.moodmark_background) return;
      void getBackgroundPreferences().then(setPreferences);
    };

    browser.storage.onChanged.addListener(handleStorageChange);
    return () => browser.storage.onChanged.removeListener(handleStorageChange);
  }, []);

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
