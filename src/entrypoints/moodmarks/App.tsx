import { useState } from "react";
import { cn } from "@/lib/utils";
import { useTheme } from "@/hooks/use-theme";
import { usePage } from "@/hooks/use-pages";
import { useDeleteUndoShortcut } from "@/hooks/use-delete-undo-shortcut";
import { RootWrapper } from "@/components/root-wrapper";
import { BottomNav } from "@/components/bottom-nav/bottom-nav";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Toaster } from "@/components/ui/sonner";
import { ImportDialog } from "@/components/import/import-dialog";
import { ImportDropzone } from "@/components/import/import-dropzone";

const App = () => {
  const { dark } = useTheme();
  const { id, page, pages } = usePage();
  const FullView = page.layout === "full" ? page.View : undefined;
  useDeleteUndoShortcut();
  const [visitedPages, setVisitedPages] = useState(() => new Set([id]));

  if (!visitedPages.has(id)) setVisitedPages(new Set(visitedPages).add(id));

  return (
    <>
      <RootWrapper dark={dark}>
        {/* Full pages get the window; the rest scroll. The scroll area stays
				    mounted under them, so kept pages keep their state. */}
        {FullView && (
          <div className="absolute inset-0">
            <FullView />
          </div>
        )}
        <ScrollArea
          className={cn("min-h-0 flex-1", FullView && "invisible")}
          inert={Boolean(FullView)}
        >
          <div className="p-5 pb-28">
            {pages.map(({ id: pageId, keepMounted, layout, View }) => {
              if (layout === "full") return null;
              const active = pageId === id;
              const shouldKeepMounted = keepMounted && visitedPages.has(pageId);
              if (!active && !shouldKeepMounted) return null;

              return (
                <div
                  key={pageId}
                  hidden={!active}
                  className={!active ? "hidden" : undefined}
                >
                  <View />
                </div>
              );
            })}
          </div>
        </ScrollArea>
        <BottomNav />
        <ImportDialog />
        <ImportDropzone />
      </RootWrapper>
      <Toaster position="bottom-right" />
    </>
  );
};

export default App;
