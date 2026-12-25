import { lazy, Suspense } from "react";
import { CanvasActions } from "@/components/bottom-nav/actions/canvas-actions";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
  id: "canvas",
  label: "Canvas",
  icon: "shapes",
  order: 18,
  layout: "full",
} satisfies MoodmarkPageMetadata;

export const PageActions = CanvasActions;

// Pages load with the app; the editor is large, so it loads on first visit.
const CanvasView = lazy(() => import("@/components/canvas/canvas-view"));

const CanvasPage = () => (
  <Suspense>
    <CanvasView />
  </Suspense>
);

export default CanvasPage;
