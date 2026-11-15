import { useEffect, useState } from "react";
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
	const { id, pages } = usePage();
	useDeleteUndoShortcut();
	const [visitedPages, setVisitedPages] = useState(() => new Set([id]));

	useEffect(() => {
		setVisitedPages((visited) => {
			if (visited.has(id)) return visited;
			return new Set(visited).add(id);
		});
	}, [id]);

	return (
		<>
			<RootWrapper dark={dark}>
				<ScrollArea className="min-h-0 flex-1">
					<div className="p-5 pb-28">
						{pages.map(({ id: pageId, keepMounted, View }) => {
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
