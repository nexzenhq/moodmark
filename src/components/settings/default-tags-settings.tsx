import { useEffect, useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { matchesBoardFilters } from "@/components/moodmarks/filters";
import { getBookmarks } from "@/lib/bookmarks/storage";
import { setDefaultOpenTags } from "@/lib/preferences";
import type { Bookmark } from "@/types";
import { SettingsSection } from "./settings-section";

type DefaultTagsSettingsProps = {
	tags: string[];
	defaultTags: string[];
	onDefaultTagsChange: (tags: string[]) => void;
};

const countByTag = (tags: string[], bookmarks: Bookmark[]) => {
	const counts: Record<string, number> = Object.fromEntries(
		tags.map((tag) => [tag, 0]),
	);
	for (const bookmark of bookmarks) {
		for (const tag of new Set(bookmark.tags)) {
			if (tag in counts) counts[tag] += 1;
		}
	}
	return counts;
};

const pluralize = (count: number, noun: string) =>
	`${count} ${noun}${count === 1 ? "" : "s"}`;

export const DefaultTagsSettings = ({
	tags,
	defaultTags,
	onDefaultTagsChange,
}: DefaultTagsSettingsProps) => {
	const [bookmarks, setBookmarks] = useState<Bookmark[] | null>(null);

	useEffect(() => {
		let cancelled = false;
		void getBookmarks().then((next) => {
			if (cancelled) return;
			setBookmarks(next);
		});
		return () => {
			cancelled = true;
		};
	}, [tags]);

	const counts = useMemo(
		() => (bookmarks ? countByTag(tags, bookmarks) : {}),
		[bookmarks, tags],
	);

	const shownCount = useMemo(() => {
		if (!bookmarks) return null;
		if (defaultTags.length === 0) return bookmarks.length;
		return bookmarks.filter((bookmark) =>
			matchesBoardFilters(bookmark, "", defaultTags),
		).length;
	}, [bookmarks, defaultTags]);

	const toggleDefaultTag = async (tag: string) => {
		const next = defaultTags.includes(tag)
			? defaultTags.filter((item) => item !== tag)
			: [...defaultTags, tag];
		onDefaultTagsChange(next);
		await setDefaultOpenTags(next);
	};

	const shownLabel =
		shownCount == null ? null : `${pluralize(shownCount, "moodmark")} will be shown.`;
	const summary =
		defaultTags.length === 0
			? shownLabel
				? `All ${shownLabel}`
				: "All moodmarks will be shown."
			: shownLabel
				? `${pluralize(defaultTags.length, "tag")} will be applied. ${shownLabel}`
				: `${pluralize(defaultTags.length, "tag")} will be applied.`;

	return (
		<SettingsSection
			eyebrow="Opening view"
			title="Default tag filter"
			description="Selected tags filter the board on a fresh Moodmark load. Leave all unselected to show everything."
		>
			<div className="flex flex-wrap gap-2">
				{tags.map((tag) => {
					const count = counts[tag];

					return (
						<label
							key={tag}
							className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-2 text-xs font-medium"
						>
							<Checkbox
								checked={defaultTags.includes(tag)}
								onCheckedChange={() => void toggleDefaultTag(tag)}
							/>
							<span>{tag}</span>
							{count != null && (
								<span className="text-[10px] font-normal tabular-nums text-muted-foreground">
									{count}
								</span>
							)}
						</label>
					);
				})}
			</div>
			<p className="text-xs text-muted-foreground">{summary}</p>
		</SettingsSection>
	);
};
