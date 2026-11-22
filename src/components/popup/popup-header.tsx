import { Moon, Sun } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { cn } from "@/lib/utils";

type PopupHeaderProps = {
	/** How many things are saved, shown after the wordmark. */
	count: number;
	/** Turns the logo green, e.g. when the page is already saved. */
	marked?: boolean;
};

/** Logo, wordmark, saved count and theme toggle. */
export const PopupHeader = ({ count, marked = false }: PopupHeaderProps) => {
	const { dark, toggle } = useTheme();

	return (
		<div className="mb-5 flex items-center justify-between gap-4">
			<div className="flex items-center">
				<Logo
					className={cn(
						"mr-1.5 size-6",
						marked ? "text-[#0a765a]" : "text-primary",
					)}
				/>
				<span className="font-instrument text-xl font-medium italic">
					Moodmark
				</span>
				<span className="mr-1 text-xl font-extrabold text-primary">.</span>
				<span className="mt-1.5 text-xs font-semibold tracking-tighter opacity-50">
					(<span className="mr-0.5">{count}</span>stored)
				</span>
			</div>
			<Button
				onClick={toggle}
				size="icon"
				variant="ghost"
				aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
				title={dark ? "Switch to light mode" : "Switch to dark mode"}
			>
				{dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
			</Button>
		</div>
	);
};
