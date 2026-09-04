import { Checkbox } from "@/components/ui/checkbox";
import { setDefaultOpenTags } from "@/lib/preferences";
import { SettingsSection } from "./settings-section";

type DefaultTagsSettingsProps = {
	tags: string[];
	defaultTags: string[];
	onDefaultTagsChange: (tags: string[]) => void;
};

export const DefaultTagsSettings = ({
	tags,
	defaultTags,
	onDefaultTagsChange,
}: DefaultTagsSettingsProps) => {
	const toggleDefaultTag = async (tag: string) => {
		const next = defaultTags.includes(tag)
			? defaultTags.filter((item) => item !== tag)
			: [...defaultTags, tag];
		onDefaultTagsChange(next);
		await setDefaultOpenTags(next);
	};

	return (
		<SettingsSection
			eyebrow="Opening view"
			title="Default tag filter"
			description="Selected tags filter the board on a fresh Moodmark load. Leave all unselected to show everything."
		>
			<div className="flex flex-wrap gap-2">
				{tags.map((tag) => (
					<label
						key={tag}
						className="flex cursor-pointer items-center gap-2 rounded-full border border-border bg-background/50 px-3 py-2 text-xs font-medium"
					>
						<Checkbox
							checked={defaultTags.includes(tag)}
							onCheckedChange={() => void toggleDefaultTag(tag)}
						/>
						{tag}
					</label>
				))}
			</div>
			<p className="text-xs text-muted-foreground">
				{defaultTags.length === 0
					? "All moodmarks will be shown."
					: `${defaultTags.length} tag${defaultTags.length === 1 ? "" : "s"} will be applied.`}
			</p>
		</SettingsSection>
	);
};
