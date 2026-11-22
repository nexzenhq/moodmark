import { useRef, type ChangeEvent } from "react";
import { ClipboardPaste, Download, MousePointerClick } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { isMac } from "@/lib/platform";
import { openImportFile } from "@/stores/import";

/**
 * The empty board: how to add the first images and videos, and an import
 * for a media export or backup. Dropping an export anywhere also imports.
 */
export const EmptyMedia = () => {
	const inputRef = useRef<HTMLInputElement>(null);

	const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (file) void openImportFile(file);
	};

	return (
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
					<Button
						variant="secondary"
						className="h-11 w-full max-w-60"
						onClick={() => inputRef.current?.click()}
					>
						<Download />
						Import media
					</Button>
					<p className="text-xs text-muted-foreground">
						A media export or full backup. You can also drop the file here.
					</p>
				</div>
				<input
					ref={inputRef}
					type="file"
					accept="application/json"
					className="hidden"
					onChange={handleImportFile}
				/>
			</div>
		</div>
	);
};
