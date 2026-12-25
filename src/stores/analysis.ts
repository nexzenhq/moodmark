import { atom, onMount } from "nanostores";
import { DEFAULT_FONT_SEARCH_TEMPLATE } from "@/lib/analysis/font-links";
import {
  getAnalysisMap,
  watchAnalyses,
  type AnalysisMap,
} from "@/lib/analysis/storage";
import {
  getFontSearchTemplate,
  getGroupStack,
  watchFontSearchTemplate,
  watchGroupStack,
} from "@/lib/preferences";

/**
 * Every saved design analysis, or null until read. It reads storage and
 * starts watching only while a component uses it.
 */
export const $analyses = atom<AnalysisMap | null>(null);

onMount($analyses, () => {
  let active = true;
  void getAnalysisMap().then((analyses) => {
    if (active) $analyses.set(analyses);
  });
  const unwatch = watchAnalyses((analyses) => $analyses.set(analyses));
  return () => {
    active = false;
    unwatch();
  };
});

/** The Settings search template for fonts that aren't on Google Fonts. */
export const $fontSearchTemplate = atom(DEFAULT_FONT_SEARCH_TEMPLATE);

onMount($fontSearchTemplate, () => {
  let active = true;
  void getFontSearchTemplate().then((template) => {
    if (active) $fontSearchTemplate.set(template);
  });
  const unwatch = watchFontSearchTemplate((template) =>
    $fontSearchTemplate.set(template),
  );
  return () => {
    active = false;
    unwatch();
  };
});

/** The Settings choice to group the Stack section by category. */
export const $groupStack = atom(false);

onMount($groupStack, () => {
  let active = true;
  void getGroupStack().then((group) => {
    if (active) $groupStack.set(group);
  });
  const unwatch = watchGroupStack((group) => $groupStack.set(group));
  return () => {
    active = false;
    unwatch();
  };
});

export type PreviewFrameState = {
  frame: HTMLIFrameElement;
  url: string;
  loaded: boolean;
};

/**
 * The edit view's live preview iframe, so the analysis panel can run the
 * analysis in the site that is already loaded. Null while no preview shows.
 */
export const $editPreviewFrame = atom<PreviewFrameState | null>(null);
