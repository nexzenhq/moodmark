import { usePage } from "@/hooks/use-page";
import { useTheme } from "@/hooks/use-theme";
import { RootWrapper } from "@/components/root-wrapper";
import { PageMenu } from "@/components/bottom-nav/page-menu";
import { PAGE_VIEWS } from "./pages";

const App = () => {
	const { dark } = useTheme();
	const { page } = usePage();
	const PageView = PAGE_VIEWS[page];

	return (
		<RootWrapper dark={dark} className="pb-28">
			<PageView />
			<PageMenu />
		</RootWrapper>
	);
};

export default App;
