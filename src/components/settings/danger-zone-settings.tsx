import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	getTags,
	resetBookmarks,
	resetTagsToDefault,
} from "@/lib/bookmarks/storage";
import { keepKnownTagFilters } from "@/components/moodmarks/filters";
import { setDefaultOpenTags } from "@/lib/preferences";
import { SettingsSection } from "./settings-section";

type PendingReset = "bookmarks" | "tags" | null;

type DangerZoneSettingsProps = {
	defaultTags: string[];
	onTagsReset: (tags: string[], defaultTags: string[]) => void;
};

export const DangerZoneSettings = ({
	defaultTags,
	onTagsReset,
}: DangerZoneSettingsProps) => {
	const [pendingReset, setPendingReset] = useState<PendingReset>(null);
	const [busy, setBusy] = useState(false);

	return (
		<SettingsSection
			eyebrow="Danger zone"
			title="Start over"
			description="These actions cannot be undone. Export first if you need a backup."
			className="border-b-0"
		>
			<div className="grid gap-3 sm:grid-cols-2">
				<ResetRow
					title="Reset moodmarks"
					description="Delete every saved moodmark and keep your tags."
					armed={pendingReset === "bookmarks"}
					busy={busy}
					onArm={() => setPendingReset("bookmarks")}
					onCancel={() => setPendingReset(null)}
					onConfirm={() =>
						void runReset(
							async () => {
								await resetBookmarks();
								toast.success("All moodmarks deleted.");
							},
							setBusy,
							setPendingReset,
						)
					}
				/>
				<ResetRow
					title="Reset tags"
					description="Restore defaults and strip custom tags from moodmarks."
					armed={pendingReset === "tags"}
					busy={busy}
					onArm={() => setPendingReset("tags")}
					onCancel={() => setPendingReset(null)}
					onConfirm={() =>
						void runReset(
							async () => {
								await resetTagsToDefault();
								const nextTags = await getTags();
								const nextDefaults = keepKnownTagFilters(
									defaultTags,
									nextTags,
								);
								await setDefaultOpenTags(nextDefaults);
								onTagsReset(nextTags, nextDefaults);
								toast.success("Tags reset to defaults.");
							},
							setBusy,
							setPendingReset,
						)
					}
				/>
			</div>
		</SettingsSection>
	);
};

const ResetRow = ({
	title,
	description,
	armed,
	busy,
	onArm,
	onCancel,
	onConfirm,
}: {
	title: string;
	description: string;
	armed: boolean;
	busy: boolean;
	onArm: () => void;
	onCancel: () => void;
	onConfirm: () => void;
}) => (
	<div className="flex items-center gap-3 border-t border-destructive/25 py-4 first:border-t-0 sm:first:border-t">
		<div className="min-w-0 flex-1">
			<p className="text-sm font-medium">{title}</p>
			<p className="text-xs text-muted-foreground">{description}</p>
		</div>
		{armed ? (
			<div className="flex gap-1">
				<Button size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
					Cancel
				</Button>
				<Button
					size="sm"
					variant="destructive"
					disabled={busy}
					onClick={onConfirm}
				>
					Confirm
				</Button>
			</div>
		) : (
			<Button size="sm" variant="outline" disabled={busy} onClick={onArm}>
				Reset
			</Button>
		)}
	</div>
);

const runReset = async (
	task: () => Promise<void>,
	setBusy: (busy: boolean) => void,
	setPending: (pending: PendingReset) => void,
) => {
	setBusy(true);
	try {
		await task();
	} finally {
		setBusy(false);
		setPending(null);
	}
};
