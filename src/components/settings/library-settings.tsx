import { useRef, type ChangeEvent } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";
import { SettingsActionCard } from "@/components/settings/base/settings-action-card";
import { SettingsButton } from "@/components/settings/base/settings-button";
import { downloadBookmarksJson, getBookmarks } from "@/lib/bookmarks/storage";
import { openImportFile } from "@/stores/import";
import { SettingsSection } from "./settings-section";

export const LibrarySettings = () => {
	const importInputRef = useRef<HTMLInputElement>(null);

	const handleImportFile = (event: ChangeEvent<HTMLInputElement>) => {
		const file = event.target.files?.[0];
		event.target.value = "";
		if (!file) return;
		void openImportFile(file);
	};

	const handleExport = () => {
		void getBookmarks().then((bookmarks) => {
			downloadBookmarksJson(bookmarks);
			toast.success(`Exported ${bookmarks.length} moodmarks.`);
		});
	};

	return (
		<SettingsSection
			title="Move your data"
			description="Library - Import selected moodmarks or download the complete library as JSON."
			note="Imports never overwrite moodmarks you already have"
		>
			<div className="grid gap-3 sm:grid-cols-2">
				<SettingsActionCard
					icon={<Download />}
					title="Import moodmarks"
					description="Review every site before adding it. Or drop a file anywhere."
				>
					<SettingsButton
						raised
						onClick={() => importInputRef.current?.click()}
					>
						Choose file
					</SettingsButton>
				</SettingsActionCard>
				<SettingsActionCard
					icon={<Upload />}
					title="Export moodmarks"
					description="Download everything in one file."
				>
					<SettingsButton raised onClick={handleExport}>
						Export all
					</SettingsButton>
				</SettingsActionCard>
			</div>
			<input
				ref={importInputRef}
				type="file"
				accept="application/json"
				className="hidden"
				onChange={handleImportFile}
			/>
		</SettingsSection>
	);
};
