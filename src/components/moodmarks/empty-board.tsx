import { useRef } from "react";
import { Download, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getBookmarks, importBookmarks } from "@/lib/bookmarks/storage";
import { setPage } from "@/stores/page";
import type { Bookmark } from "@/types";

type EmptyBoardProps = {
	onImported: (bookmarks: Bookmark[]) => void;
};

export const EmptyBoard = ({ onImported }: EmptyBoardProps) => {
	const inputRef = useRef<HTMLInputElement>(null);

	const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		if (!file) return;

		try {
			const json: unknown = JSON.parse(await file.text());
			const result = await importBookmarks(json);
			onImported(await getBookmarks());
			if (result.imported > 0) {
				toast.success(
					`${result.imported} moodmark${result.imported === 1 ? "" : "s"} imported.`,
				);
			} else {
				toast("No new moodmarks imported.");
			}
		} catch {
			toast.error("Invalid Moodmark JSON file.");
		} finally {
			event.target.value = "";
		}
	};

	return (
		<div className="absolute inset-0 flex items-center justify-center">
			<div className="flex flex-col items-center gap-8 text-center">
				<img src="/icon.png" alt="moody" className="size-[130px]" />

				<div className="flex flex-col items-center gap-2">
					<h1 className="font-instrument text-6xl italic">
						No moodmarks here
						<span className="font-extrabold text-primary">.</span>
					</h1>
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
