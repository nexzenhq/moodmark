import { useRef, useState } from "react";
import { Download, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { getBookmarks, importBookmarks } from "@/lib/bookmarks/storage";
import { setPage } from "@/stores/page";
import type { Bookmark } from "@/types";

type EmptyBoardProps = {
	onImported: (bookmarks: Bookmark[]) => void;
};

export const EmptyBoard = ({ onImported }: EmptyBoardProps) => {
	const inputRef = useRef<HTMLInputElement>(null);
	const [message, setMessage] = useState<string>();

	const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) return;

		try {
			const json: unknown = JSON.parse(await file.text());
			const result = await importBookmarks(json);
			onImported(await getBookmarks());
			setMessage(
				result.imported > 0
					? `${result.imported} moodmark${result.imported === 1 ? "" : "s"} imported.`
					: "No new moodmarks imported.",
			);
		} catch {
			setMessage("Invalid Moodmark JSON file.");
		} finally {
			event.target.value = "";
		}
	};

	return (
		<div className="absolute inset-0 flex items-center justify-center">
			<div className="flex flex-col items-center gap-10 text-center">
				<Logo
					className="size-auto h-fit w-full max-w-30 text-primary"
					fill="currentColor"
				/>

				<div>
					<h1 className="font-instrument text-4xl italic">
						Add some moodmarks first.
					</h1>
					{message && (
						<p className="mt-2 text-sm text-muted-foreground">{message}</p>
					)}
				</div>

				<div className="flex w-full max-w-118.75 gap-2">
					<Button
						variant="secondary"
						onClick={() => inputRef.current?.click()}
						className="h-11 w-full flex-1"
					>
						<Download />
						Import Moodmarks
					</Button>
					<Button
						className="h-11 w-full flex-1"

						onClick={() => setPage("explore")}
					>
						<Sparkles />
						Find Inspirations
					</Button>
				</div>

				<input
					ref={inputRef}
					type="file"
					accept="application/json"
					className="hidden"
					onChange={handleImport}
				/>
			</div>
		</div>
	);
};
