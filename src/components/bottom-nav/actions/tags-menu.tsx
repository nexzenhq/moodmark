import { useState } from "react";
import { Tags } from "lucide-react";
import {
	NavDropdown,
	NavDropdownContent,
	NavDropdownGroup,
	NavDropdownTrigger,
} from "@/components/bottom-nav/base/nav-dropdown";
import { NavButton } from "@/components/bottom-nav/base/nav-button";
import { badgeVariants } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const MOCK_TAGS = [
	"design",
	"creative",
	"colorful",
	"light",
	"dark",
	"Minimal",
	"tools",
	"dashboard",
	"eComm",
	"icon",
	"clients",
	"inspirations",
	"portfolios",
] as const;

type TagName = (typeof MOCK_TAGS)[number];

const INITIAL_SELECTED: TagName[] = ["design", "dark", "tools"];

export function TagsMenu() {
	const [selectedTags, setSelectedTags] = useState<TagName[]>(INITIAL_SELECTED);

	const handleToggleTag = (tag: TagName) => {
		setSelectedTags((current) =>
			current.includes(tag)
				? current.filter((item) => item !== tag)
				: [...current, tag],
		);
	};

	const selectedCount = selectedTags.length;

	return (
		<NavDropdown>
			<NavDropdownTrigger asChild>
				<NavButton
					active={selectedCount > 0}
					aria-label={
						selectedCount > 0
							? `Filter by tags, ${selectedCount} selected`
							: "Filter by tags"
					}
					className="size-8"
				>
					<Tags data-icon="inline-start" />
					<span className="sr-only">Tags</span>
				</NavButton>
			</NavDropdownTrigger>
			<NavDropdownContent
				side="top"
				align="end"
				sideOffset={15}
				className="-mr-1.5 w-[320px]"
			>
				<NavDropdownGroup>
					<div className="flex flex-wrap gap-1">
						{MOCK_TAGS.map((tag) => {
							const selected = selectedTags.includes(tag);

							return (
								<button
									key={tag}
									type="button"
									aria-pressed={selected}
									onClick={() => handleToggleTag(tag)}
									className={cn(
										badgeVariants({
											variant: selected ? "default" : "secondary",
										}),
										"text-[11px]",
										selected && "font-bold",
									)}
								>
									{tag}
								</button>
							);
						})}
					</div>
				</NavDropdownGroup>
			</NavDropdownContent>
		</NavDropdown>
	);
}
