import { useEffect, useState } from "react";
import { SettingsActions } from "@/components/bottom-nav/actions/settibgs-action";
import { BackdropSettings } from "@/components/settings/backdrop-settings";
import { DangerZoneSettings } from "@/components/settings/danger-zone-settings";
import { DefaultTagsSettings } from "@/components/settings/default-tags-settings";
import { LibrarySettings } from "@/components/settings/library-settings";
import { TagListSettings } from "@/components/settings/tag-list-settings";
import { keepKnownTagFilters } from "@/components/moodmarks/filters";
import { getTags } from "@/lib/bookmarks/storage";
import { getDefaultOpenTags } from "@/lib/preferences";
import type { MoodmarkPageMetadata } from "@/types/page-types";

export const page = {
	id: "settings",
	label: "Settings",
	icon: "settings",
	order: 30,
} satisfies MoodmarkPageMetadata;

export const PageActions = SettingsActions;

const SettingsPage = () => {
	const [tags, setTags] = useState<string[]>([]);
	const [defaultTags, setDefaultTags] = useState<string[]>([]);

	useEffect(() => {
		void Promise.all([getTags(), getDefaultOpenTags()]).then(
			([nextTags, nextDefaultTags]) => {
				setTags(nextTags);
				setDefaultTags(keepKnownTagFilters(nextDefaultTags, nextTags));
			},
		);
	}, []);

	return (
		<main className="mx-auto grid w-full max-w-[1600px] items-start gap-8">
			<div className="">
				<BackdropSettings />
				<DefaultTagsSettings
					tags={tags}
					defaultTags={defaultTags}
					onDefaultTagsChange={setDefaultTags}
				/>
				<TagListSettings
					tags={tags}
					defaultTags={defaultTags}
					onTagsChange={setTags}
					onDefaultTagsChange={setDefaultTags}
				/>
				<LibrarySettings />
				<DangerZoneSettings
					defaultTags={defaultTags}
					onTagsReset={(nextTags, nextDefaults) => {
						setTags(nextTags);
						setDefaultTags(nextDefaults);
					}}
				/>
			</div>
		</main>
	);
};
// "overflow-hidden rounded-[1.75rem] border border-border bg-background/35 shadow-2xl shadow-black/5 backdrop-blur-xl";
export default SettingsPage;
