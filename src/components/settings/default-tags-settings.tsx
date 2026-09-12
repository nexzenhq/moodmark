import { useEffect, useMemo, useState } from "react";
import {
	isUntaggedFilter,
	matchesBoardFilters,
	UNTAGGED_FILTER,
	UNTAGGED_LABEL,
} from "@/components/moodmarks/filters";
import { badgeVariants } from "@/components/ui/badge";
import { getBookmarks } from "@/lib/bookmarks/storage";
import { setDefaultOpenTags } from "@/lib/preferences";
import { cn } from "@/lib/utils";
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
			const current = counts[tag];
			if (current !== undefined) counts[tag] = current + 1;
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

	const untaggedCount = useMemo(
		() =>
			bookmarks
				? bookmarks.filter((bookmark) => bookmark.tags.length === 0).length
				: null,
		[bookmarks],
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

	const selectedTagCount = defaultTags.filter(
		(tag) => !isUntaggedFilter(tag),
	).length;
	const untaggedSelected = defaultTags.includes(UNTAGGED_FILTER);
	const shownLabel =
		shownCount == null
			? null
			: `${pluralize(shownCount, "moodmark")} will be shown.`;

	let summary = "All moodmarks will be shown.";
	if (selectedTagCount === 0 && !untaggedSelected) {
		summary = shownLabel ? `All ${shownLabel}` : "All moodmarks will be shown.";
	} else if (selectedTagCount === 0 && untaggedSelected) {
		summary =
			shownCount == null
				? "Untagged moodmarks will be shown."
				: `${pluralize(shownCount, "untagged moodmark")} will be shown.`;
	} else if (untaggedSelected) {
		summary = shownLabel
			? `${pluralize(selectedTagCount, "tag")} and untagged will be applied. ${shownLabel}`
			: `${pluralize(selectedTagCount, "tag")} and untagged will be applied.`;
	} else {
		summary = shownLabel
			? `${pluralize(selectedTagCount, "tag")} will be applied. ${shownLabel}`
			: `${pluralize(selectedTagCount, "tag")} will be applied.`;
	}

	return (
		<SettingsSection
			eyebrow="Opening view"
			title="Default tag filter"
			description="Selected tags filter the board on a fresh Moodmark load. Leave all unselected to show everything."
		>
			<div className="flex flex-wrap gap-1">
				<button
					type="button"
					aria-pressed={untaggedSelected}
					onClick={() => void toggleDefaultTag(UNTAGGED_FILTER)}
					className={cn(
						badgeVariants({
							variant: untaggedSelected ? "default" : "outline",
						}),
						"text-xs",
						untaggedSelected && "font-bold not-italic",
					)}
				>
					{UNTAGGED_LABEL}
					{untaggedCount != null && (
						<span
							className={cn(
								"tabular-nums",
								untaggedSelected
									? "opacity-70"
									: "font-normal text-muted-foreground not-italic",
							)}
						>
							{untaggedCount}
						</span>
					)}
				</button>
				{tags.map((tag) => {
					const count = counts[tag];
					const selected = defaultTags.includes(tag);

					return (
						<button
							key={tag}
							type="button"
							aria-pressed={selected}
							onClick={() => void toggleDefaultTag(tag)}
							className={cn(
								badgeVariants({
									variant: selected ? "default" : "secondary",
								}),
								"text-xs",
								selected && "font-bold",
							)}
						>
							{tag}
							{count != null && (
								<span
									className={cn(
										"tabular-nums",
										selected
											? "opacity-70"
											: "font-normal text-muted-foreground",
									)}
								>
									{count}
								</span>
							)}
						</button>
					);
				})}
			</div>
			<p className="text-xs text-muted-foreground">{summary}</p>
		</SettingsSection>
	);
};
