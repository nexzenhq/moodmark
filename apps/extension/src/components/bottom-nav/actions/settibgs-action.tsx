import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/use-theme";
import { NavButton } from "../base/nav-button";

export function SettingsActions() {
  const { dark, toggle } = useTheme();

  return (
    <NavButton
      onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="w-auto"
    >
      {dark ? (
        <Sun data-icon="inline-start" />
      ) : (
        <Moon data-icon="inline-start" />
      )}
      {dark ? "Light Mode" : "Dark Mode"}
    </NavButton>
  );
}
