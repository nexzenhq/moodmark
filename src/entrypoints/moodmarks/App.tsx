import { Suspense } from "react";
import { useTheme } from "@/hooks/use-theme";
import { usePage } from "@/hooks/use-pages";
import { RootWrapper } from "@/components/root-wrapper";
import { BottomNav } from "@/components/bottom-nav/bottom-nav";
import { ScrollArea } from "@/components/ui/scroll-area";

const App = () => {
	const { dark } = useTheme();
	const { id, pages } = usePage();

	return (
		<RootWrapper dark={dark}>
			<ScrollArea className="min-h-0 flex-1">
				<div className="p-5 pb-28">
					<Suspense fallback={null}>
						{pages.map(({ id: pageId, keepMounted, View }) => {
							const active = pageId === id;
							if (!active && !keepMounted) return null;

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
					</Suspense>
				</div>
			</ScrollArea>
			<BottomNav />
		</RootWrapper>
	);
};

export default App;
