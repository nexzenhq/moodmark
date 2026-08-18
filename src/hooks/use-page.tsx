import {
	createContext,
	useContext,
	useEffect,
	useMemo,
	useState,
	type ReactNode,
} from "react";
import {
	isPage,
	pageItem,
	persistPage,
	readCachedPage,
	type Page,
} from "@/lib/page";

export {
	PAGES,
	PAGE_LABELS,
	type Page,
} from "@/lib/page";

type PageContextValue = {
	page: Page;
	setPage: (page: Page) => void;
};

const PageContext = createContext<PageContextValue | null>(null);

export const PageProvider = ({ children }: { children: ReactNode }) => {
	const [page, setPageState] = useState<Page>(() => readCachedPage());

	useEffect(() => {
		let alive = true;

		const apply = (value: unknown) => {
			if (!isPage(value)) return;
			persistPage(value);
			setPageState(value);
		};

		void pageItem.getValue().then((stored) => {
			if (alive) apply(stored);
		});

		const unwatch = pageItem.watch((value) => {
			if (alive) apply(value);
		});

		const resync = () => {
			void pageItem.getValue().then((stored) => {
				if (alive) apply(stored);
			});
		};

		window.addEventListener("focus", resync);
		document.addEventListener("visibilitychange", resync);

		return () => {
			alive = false;
			unwatch();
			window.removeEventListener("focus", resync);
			document.removeEventListener("visibilitychange", resync);
		};
	}, []);

	const value = useMemo<PageContextValue>(() => {
		const setPage = (next: Page) => {
			persistPage(next);
			setPageState(next);
			void pageItem.setValue(next);
		};

		return { page, setPage };
	}, [page]);

	return (
		<PageContext.Provider value={value}>{children}</PageContext.Provider>
	);
};

export const usePage = () => {
	const context = useContext(PageContext);
	if (!context) {
		throw new Error("usePage must be used within PageProvider");
	}
	return context;
};
