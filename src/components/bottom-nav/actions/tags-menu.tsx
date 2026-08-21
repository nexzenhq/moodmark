import { Tags, Heart } from "lucide-react";
import {
	NavDropdown,
	NavDropdownContent,
	NavDropdownGroup,
	NavDropdownSeparator,
	NavDropdownTrigger,
} from "@/components/bottom-nav/base/nav-dropdown";

import { NavButton } from "@/components/bottom-nav/base/nav-button";

export function TagsMenu() {
	return (
		<NavDropdown>
			<NavDropdownTrigger asChild>
				<NavButton aria-label="Open filters menu" className="size-8">
					<Tags data-icon="inline-start" />
					<span className="sr-only">Filters</span>
				</NavButton>
			</NavDropdownTrigger>
			<NavDropdownContent
				side="top"
				align="end"
				sideOffset={15}
				className="-mr-1.5 w-[320px]"
			>
				<NavDropdownGroup></NavDropdownGroup>
			</NavDropdownContent>
		</NavDropdown>
	);
}
