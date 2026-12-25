import {
  Bot,
  Heart,
  Images,
  LayoutGrid,
  Menu,
  Moon,
  Settings,
  Shapes,
  Sparkles,
  SquareArrowOutUpRight,
  Sun,
} from "lucide-react";
import {
  NavDropdown,
  NavDropdownAnimatedRadioGroup,
  NavDropdownContent,
  NavDropdownGroup,
  NavDropdownItem,
  NavDropdownRadioItem,
  NavDropdownSeparator,
  NavDropdownTrigger,
} from "./base/nav-dropdown";
import { usePage } from "@/hooks/use-pages";
import { useTheme } from "@/hooks/use-theme";
import type { MoodmarkPageIconName } from "@/entrypoints/moodmarks/pages";
import { baseData } from "@/lib/data/baseData";
import { NavButton } from "./base/nav-button";

const PAGE_ICONS: Record<MoodmarkPageIconName, typeof LayoutGrid> = {
  "layout-grid": LayoutGrid,
  images: Images,
  shapes: Shapes,
  sparkles: Sparkles,
  settings: Settings,
};

export function PageMenu() {
  const { id: activePage, pages, setPage } = usePage();
  const { dark, toggle } = useTheme();

  return (
    <NavDropdown>
      <NavDropdownTrigger asChild>
        <NavButton aria-label="Open page menu" className="w-auto">
          <Menu data-icon="inline-start" />
          Menu
        </NavButton>
      </NavDropdownTrigger>
      <NavDropdownContent
        side="top"
        align="start"
        sideOffset={15}
        className="-ml-1.5 w-55"
      >
        <NavDropdownGroup>
          <NavDropdownAnimatedRadioGroup
            value={activePage}
            onValueChange={setPage}
          >
            {pages
              .filter(({ showInMenu }) => showInMenu)
              .map((page) => {
                const Icon = PAGE_ICONS[page.icon];
                return (
                  <NavDropdownRadioItem
                    key={page.id}
                    value={page.id}
                    className="mb-1"
                  >
                    <Icon />
                    {page.label}
                  </NavDropdownRadioItem>
                );
              })}
          </NavDropdownAnimatedRadioGroup>
        </NavDropdownGroup>
        <NavDropdownSeparator />
        <NavDropdownGroup>
          <NavDropdownItem onSelect={(event) => event.preventDefault()}>
            <Heart />
            Donate
            <SquareArrowOutUpRight className="ml-auto size-4 opacity-55" />
          </NavDropdownItem>
          <NavDropdownItem asChild>
            <a href={baseData.githubUrl} target="_blank" rel="noreferrer">
              <Bot />
              Github
              <SquareArrowOutUpRight className="ml-auto size-4 opacity-55" />
            </a>
          </NavDropdownItem>
        </NavDropdownGroup>
        <NavDropdownSeparator />
        <NavDropdownItem onSelect={toggle}>
          {dark ? <Sun /> : <Moon />}
          {dark ? "Light Mode" : "Dark Mode"}
        </NavDropdownItem>
      </NavDropdownContent>
    </NavDropdown>
  );
}
