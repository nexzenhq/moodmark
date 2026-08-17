import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { RootWrapper } from "@/components/root-wrapper";

const App = () => {
	const { dark, toggle } = useTheme();

	return (
		<RootWrapper dark={dark}>
			<div className="flex items-center justify-between">
				<h1 className="font-instrument text-2xl italic">Moodmarks</h1>
				<Button
					variant="ghost"
					size="icon"
					onClick={toggle}
					aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
				>
					{dark ? <Sun /> : <Moon />}
				</Button>
			</div>
			<p className="mt-2 text-sm text-muted-foreground">
				Theme test page. Toggle here or in the popup, both should update
				instantly.
			</p>
		</RootWrapper>
	);
};

export default App;
