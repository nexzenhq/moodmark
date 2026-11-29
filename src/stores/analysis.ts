import { atom, onMount } from "nanostores";
import {
	getAnalysisMap,
	watchAnalyses,
	type AnalysisMap,
} from "@/lib/analysis/storage";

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
