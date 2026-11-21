import { ClipboardPaste, MousePointerClick } from "lucide-react";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { isMac } from "@/lib/platform";

/** The empty board: how to add the first images and videos. */
export const EmptyMedia = () => (
	<div className="absolute inset-0 flex items-center justify-center">
		<div className="flex flex-col items-center gap-8 text-center">
			<img src="/icon.png" alt="moody" className="size-[130px]" />
			<div className="flex flex-col items-center gap-4">
				<h1 className="font-instrument text-6xl italic">
					No images or videos yet
					<span className="font-extrabold text-primary">.</span>
				</h1>
				<ul className="flex flex-col gap-2 text-sm text-muted-foreground">
					<li className="flex items-center justify-center gap-2">
						<MousePointerClick className="size-4" />
						Right-click any image or video, then “Save to Moodmark”.
					</li>
					<li className="flex items-center justify-center gap-2">
						<ClipboardPaste className="size-4" />
						Paste
						<KbdGroup>
							<Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
							<Kbd>V</Kbd>
						</KbdGroup>
						or drop images here.
					</li>
				</ul>
			</div>
		</div>
	</div>
);
