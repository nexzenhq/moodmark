import { FolderOpen, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";

const App = () => {
	const { dark, toggle } = useTheme();

	const handleOpenOptions = () => {
		void browser.runtime.openOptionsPage();
	};

	return (
		<div className="flex w-96 max-w-[320px] flex-col gap-4 bg-background p-5 text-foreground">
			<div className="flex items-center justify-between">
				<h1 className="font-instrument text-lg italic">Moodmark</h1>
				<Button
					variant="ghost"
					size="icon"
					onClick={toggle}
					aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
				>
					{dark ? <Sun /> : <Moon />}
				</Button>
			</div>
			<Button variant="secondary" onClick={handleOpenOptions}>
				<FolderOpen data-icon="inline-start" />
				Open bookmarks
			</Button>
		</div>
	);
};

export default App;
