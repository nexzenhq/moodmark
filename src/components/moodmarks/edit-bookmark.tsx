import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { useStore } from "@nanostores/react";
import { toast } from "sonner";
import { motion } from "motion/react";
import { Tabs } from "radix-ui";
import { Palette, PenLine, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { offerDeleteUndo } from "@/lib/bookmarks/delete-undo";
import {
  getBookmarks,
  removeBookmark,
  updateBookmark,
} from "@/lib/bookmarks/storage";
import { cn } from "@/lib/utils";
import { DesignAnalysisPanel } from "./design-analysis/design-analysis-panel";
import type { Bookmark } from "@/types";
import { $editPanelWidth, setEditPanelWidth } from "@/stores/edit-preview";
import { EditPreview } from "./edit-preview";
import { PanelResizeHandle } from "./panel-resize-handle";
import { TagEditor } from "./tag-editor";

type EditBookmarkDrawerProps = {
  bookmark: Bookmark | null;
  /** The side panel tab it opens on. */
  tab?: PanelTab;
  allTags: string[];
  onClose: () => void;
};

type BusyAction = "save" | "delete";

const PANEL_TABS = [
  { value: "design-analysis", label: "Design Analysis", icon: Palette },
  { value: "edit-details", label: "Edit Details", icon: PenLine },
] as const;
export type PanelTab = (typeof PANEL_TABS)[number]["value"];
export const DEFAULT_PANEL_TAB: PanelTab = "edit-details";

const isPanelTab = (value: string): value is PanelTab =>
  PANEL_TABS.some((tab) => tab.value === value);

const TAB_SPRING = { type: "spring", bounce: 0.18, duration: 0.38 } as const;
const INSTANT = { duration: 0 } as const;
const PANEL_FADE = { duration: 0.24, ease: [0.22, 1, 0.36, 1] } as const;
/** How far an inactive panel sits toward its tab, in px. */
const PANEL_SHIFT = 16;

/** How long the URL must stay unchanged before the preview loads it. */
const PREVIEW_URL_SETTLE_MS = 600;

const isPreviewableUrl = (value: string) => {
  try {
    const { protocol, hostname } = new URL(value);
    return (protocol === "http:" || protocol === "https:") && hostname !== "";
  } catch {
    return false;
  }
};

export const EditBookmarkDrawer = ({
  bookmark,
  tab = DEFAULT_PANEL_TAB,
  allTags,
  onClose,
}: EditBookmarkDrawerProps) => {
  const [lastBookmark, setLastBookmark] = useState(bookmark);
  if (bookmark && bookmark !== lastBookmark) setLastBookmark(bookmark);
  const visibleBookmark = bookmark ?? lastBookmark;

  return (
    <Drawer
      direction="bottom"
      handleOnly
      shouldScaleBackground={false}
      open={bookmark !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {/* Full-height sheet with no surface of its own: the preview and the
			    form each draw their own panel, and slide up together. The grab
			    bar is hidden because only a drag handle could move the sheet. Clicks
			    between the panels pass through to the overlay and close it. */}
      <DrawerContent
        overlayClassName="bg-black/90 supports-backdrop-filter:backdrop-blur-sm"
        className="pointer-events-none! text-foreground before:hidden data-[vaul-drawer-direction=bottom]:top-0 data-[vaul-drawer-direction=bottom]:mt-0 data-[vaul-drawer-direction=bottom]:max-h-none dark:text-popover-foreground [&>div:first-child]:hidden"
      >
        {visibleBookmark ? (
          <EditBookmarkForm
            // A new tab remounts it, so reopening opens on that tab.
            key={`${visibleBookmark.id}:${tab}`}
            bookmark={visibleBookmark}
            initialTab={tab}
            allTags={allTags}
            onClose={onClose}
          />
        ) : (
          <DrawerHeader>
            <DrawerTitle>Edit bookmark</DrawerTitle>
          </DrawerHeader>
        )}
      </DrawerContent>
    </Drawer>
  );
};

const EditBookmarkForm = ({
  bookmark,
  initialTab,
  allTags,
  onClose,
}: {
  bookmark: Bookmark;
  initialTab: PanelTab;
  allTags: string[];
  onClose: () => void;
}) => {
  const [title, setTitle] = useState(bookmark.title);
  const [url, setUrl] = useState(bookmark.url);
  const [previewUrl, setPreviewUrl] = useState(bookmark.url);
  const previewUrlTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [description, setDescription] = useState(bookmark.description);
  const [tags, setTags] = useState(bookmark.tags);
  const [busy, setBusy] = useState<BusyAction | null>(null);

  const handleUrlChange = (value: string) => {
    setUrl(value);
    clearTimeout(previewUrlTimerRef.current);
    const nextPreviewUrl = value.trim();
    if (!isPreviewableUrl(nextPreviewUrl)) return;
    previewUrlTimerRef.current = setTimeout(
      () => setPreviewUrl(nextPreviewUrl),
      PREVIEW_URL_SETTLE_MS,
    );
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;

    setBusy("save");
    try {
      await updateBookmark(bookmark.id, {
        title: title.trim(),
        url: url.trim(),
        description: description.trim(),
        tags: tags.filter(Boolean),
      });
      toast.success("Bookmark updated.");
      onClose();
    } catch (cause) {
      console.error("Could not update this bookmark.", cause);
      toast.error("Could not update this bookmark.");
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    if (busy) return;

    setBusy("delete");
    try {
      const previousOrder = (await getBookmarks()).map((item) => item.id);
      await removeBookmark(bookmark.id);
      offerDeleteUndo({
        bookmarks: [bookmark],
        previousOrder,
        selectedIds: [],
        message: "Bookmark deleted.",
      });
      onClose();
    } catch (cause) {
      console.error("Could not delete this bookmark.", cause);
      toast.error("Could not delete this bookmark.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <form
      data-slot="edit-layout"
      className="@container/edit flex min-h-0 flex-1 gap-4"
      onSubmit={(event) => void handleSave(event)}
    >
      <EditPreview
        title={title.trim()}
        url={url.trim()}
        siteUrl={previewUrl}
        // The saved favicon belongs to the saved URL only.
        favicon={url.trim() === bookmark.url ? bookmark.favicon : undefined}
        tags={tags}
      />
      <EditPanelTabs
        initialTab={initialTab}
        title={bookmark.title || bookmark.url}
        designAnalysis={(active) => (
          <DesignAnalysisPanel bookmark={bookmark} active={active} />
        )}
        editDetails={
          <>
            <div
              className="min-h-0 flex-1 overflow-y-auto px-4 pt-4"
              data-vaul-no-drag
            >
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="edit-bookmark-title">Title</FieldLabel>
                  <Input
                    id="edit-bookmark-title"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Bookmark title"
                    required
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-bookmark-description">
                    Description
                  </FieldLabel>
                  <Textarea
                    id="edit-bookmark-description"
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="Description (optional)"
                    rows={3}
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="edit-bookmark-url">
                    URL / Link
                  </FieldLabel>
                  <Input
                    id="edit-bookmark-url"
                    type="url"
                    value={url}
                    onChange={(event) => handleUrlChange(event.target.value)}
                    placeholder="https://example.com"
                    required
                  />
                </Field>
                <TagEditor
                  tags={tags}
                  onTagsChange={setTags}
                  allTags={allTags}
                />
              </FieldGroup>
            </div>

            <DrawerFooter className="flex-row items-center justify-between">
              <Button
                type="button"
                variant="destructive"
                disabled={busy !== null}
                onClick={() => void handleDelete()}
              >
                {busy === "delete" ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <Trash2 data-icon="inline-start" />
                )}
                Delete
              </Button>
              <Button type="submit" disabled={busy !== null}>
                {busy === "save" && <Spinner data-icon="inline-start" />}
                Save
              </Button>
            </DrawerFooter>
          </>
        }
      />
    </form>
  );
};

/**
 * The form's side panel: folder tabs over one panel. The active tab shares
 * the panel's surface and slides between tabs; the panels cross-fade toward
 * their tab. Both stay mounted, so switching keeps the form's scroll and
 * focus state, and the inactive one is inert.
 */
const EditPanelTabs = ({
  initialTab,
  title,
  designAnalysis,
  editDetails,
}: {
  initialTab: PanelTab;
  /** The bookmark's saved title, for the dialog's accessible description. */
  title: string;
  /** Told whether its tab is showing, so it only starts work when seen. */
  designAnalysis: (active: boolean) => ReactNode;
  editDetails: ReactNode;
}) => {
  const [activeTab, setActiveTab] = useState<PanelTab>(initialTab);
  const savedPanelWidth = useStore($editPanelWidth);
  // The width being dragged to, saved when the drag ends.
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const panelWidth = dragWidth ?? savedPanelWidth;
  const indicatorId = useId();
  const activeIndex = PANEL_TABS.findIndex((tab) => tab.value === activeTab);
  const panels: Record<PanelTab, ReactNode> = {
    "design-analysis": designAnalysis(activeTab === "design-analysis"),
    "edit-details": editDetails,
  };

  return (
    <Tabs.Root
      value={activeTab}
      onValueChange={(value) => {
        if (isPanelTab(value)) setActiveTab(value);
      }}
      className={cn(
        "@container/panel pointer-events-auto relative ml-auto flex w-3/4 shrink-0 flex-col [--panel:var(--background)] sm:max-w-md dark:[--panel:var(--popover)]",
        // Beside the preview it takes the dragged width, but always leaves
        // the preview its 400px.
        "@min-[864px]:w-[min(var(--panel-width),calc(100cqw-416px))] @min-[864px]:max-w-none",
      )}
      style={{ "--panel-width": `${panelWidth}px` } as CSSProperties}
    >
      <PanelResizeHandle
        width={panelWidth}
        onResize={setDragWidth}
        onResizeEnd={(width) => {
          setEditPanelWidth(width);
          setDragWidth(null);
        }}
        // Only beside the preview: alone, the panel keeps its default width.
        className="hidden @min-[864px]/edit:flex"
      />
      {/* The tabs replace the visible header; the dialog still needs a name. */}
      <DrawerTitle className="sr-only">Edit bookmark</DrawerTitle>
      <DrawerDescription className="sr-only">{title}</DrawerDescription>
      <div className="flex shrink-0 items-center justify-between gap-2">
        <Tabs.List
          aria-label="Bookmark panels"
          // The first tab sits flush with the panel's left edge.
          className="flex shrink-0 gap-1"
        >
          {PANEL_TABS.map(({ value, label, icon: Icon }) => (
            <Tabs.Trigger
              key={value}
              value={value}
              title={label}
              className="group/tab relative isolate flex h-10 items-center gap-1.5 rounded-t-xl px-3.5 text-sm font-medium text-[#D1CFC0]/65 transition-colors outline-none select-none hover:text-[#D1CFC0] focus-visible:ring-2 focus-visible:ring-ring/30 data-[state=active]:text-foreground"
            >
              {value === activeTab && (
                <motion.span
                  aria-hidden
                  layoutId={`edit-panel-tab-${indicatorId}`}
                  // Resizing the panel moves the tabs: follow them instantly, not with the spring.
                  transition={dragWidth === null ? TAB_SPRING : INSTANT}
                  // Flares at the base curve the tab into the panel.
                  className="absolute inset-0 -bottom-px -z-10 rounded-t-xl bg-(--panel) before:absolute before:bottom-0 before:-left-3 before:size-3 before:bg-[radial-gradient(circle_at_0_0,transparent_11.5px,var(--panel)_12px)] group-first/tab:before:hidden after:absolute after:-right-3 after:bottom-0 after:size-3 after:bg-[radial-gradient(circle_at_100%_0,transparent_11.5px,var(--panel)_12px)]"
                />
              )}
              <Icon className="size-4 shrink-0" />
              {/* A narrow panel shows only the icons; the label stays for screen readers. */}
              <span className="@max-[320px]/panel:sr-only">{label}</span>
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        <DrawerClose asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Close"
            // It sits on the near-black overlay, so it keeps light text in both themes.
            className="text-[#D1CFC0]/65 hover:bg-[#D1CFC0]/10 hover:text-[#D1CFC0] dark:hover:bg-[#D1CFC0]/10"
          >
            <X />
          </Button>
        </DrawerClose>
      </div>

      <div
        className={cn(
          "relative min-h-0 flex-1 overflow-hidden rounded-xl bg-(--panel)",
          // Under the first tab the panel's corner is square, so the tab runs straight down into it.
          activeIndex === 0 && "rounded-tl-none",
        )}
      >
        {PANEL_TABS.map(({ value }, index) => {
          const isActive = value === activeTab;
          // An inactive panel waits on its tab's side of the active one.
          const shift = index < activeIndex ? -PANEL_SHIFT : PANEL_SHIFT;

          return (
            <Tabs.Content key={value} value={value} forceMount asChild>
              <motion.div
                initial={false}
                animate={
                  isActive
                    ? {
                        opacity: 1,
                        x: 0,
                        filter: "blur(0px)",
                        // A lingering filter stops nested backdrop blurs.
                        transitionEnd: { filter: "none" },
                      }
                    : { opacity: 0, x: shift, filter: "blur(2px)" }
                }
                transition={PANEL_FADE}
                inert={!isActive}
                className="absolute inset-0 flex flex-col outline-none data-[state=inactive]:pointer-events-none"
              >
                {panels[value]}
              </motion.div>
            </Tabs.Content>
          );
        })}
      </div>
    </Tabs.Root>
  );
};
