import { useStore } from "@nanostores/react";
import { useTheme } from "@/hooks/use-theme";
import { RootWrapper } from "@/components/root-wrapper";
import { BottomNav } from "@/components/bottom-nav/bottom-nav";
import { $page } from "@/stores/page";
import { PAGE_VIEWS } from "./pages";

const BoardView = PAGE_VIEWS.board;

const App = () => {
	const { dark } = useTheme();
	const page = useStore($page);
	const PageView = PAGE_VIEWS[page];

	return (
		<RootWrapper dark={dark} className="pb-28">
			{/* Board stays mounted so future iframes survive page switches. */}
			<div
				hidden={page !== "board"}
				className={page !== "board" ? "hidden" : undefined}
			>
				<BoardView />
			</div>
			{page !== "board" ? <PageView /> : null}
			<BottomNav />
		</RootWrapper>
	);
};

export default App;
