import { useStore } from "@nanostores/react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  DEFAULT_FONT_SEARCH_TEMPLATE,
  fontSearchUrl,
} from "@/lib/analysis/font-links";
import { setFontSearchTemplate, setGroupStack } from "@/lib/preferences";
import { $fontSearchTemplate, $groupStack } from "@/stores/analysis";
import { SettingsCard, SettingsSection } from "./settings-section";

const EXAMPLE_FAMILY = "SoraSans";

export const DesignAnalysisSettings = () => {
  const template = useStore($fontSearchTemplate);
  const groupStack = useStore($groupStack);

  const handleGroupStackChange = (checked: boolean) => {
    $groupStack.set(checked);
    void setGroupStack(checked);
  };

  const handleChange = (value: string) => {
    $fontSearchTemplate.set(value);
    void setFontSearchTemplate(value);
  };

  const query = new URL(
    fontSearchUrl(EXAMPLE_FAMILY, template),
  ).searchParams.get("q");

  return (
    <SettingsSection
      title="Design analysis"
      description="How the edit view's Design Analysis tab shows a site's stack and fonts."
    >
      <SettingsCard>
        <label className="flex items-center justify-between gap-4">
          <span className="flex flex-col gap-1">
            <span className="text-base leading-tight">
              Group stack by category
            </span>
            <span className="text-xs leading-relaxed opacity-60">
              Sorts technologies under headings like JavaScript frameworks and
              CDN. A technology in several categories shows in each.
            </span>
          </span>
          <Switch
            checked={groupStack}
            onCheckedChange={handleGroupStackChange}
            aria-label="Group stack by category"
            className="data-[state=checked]:bg-[#F76F53] data-[state=unchecked]:bg-[#050505]/60 dark:data-[state=unchecked]:bg-[#050505]/60 [&_[data-slot=switch-thumb]]:bg-[#D1CFC0]!"
          />
        </label>
      </SettingsCard>
      <SettingsCard className="flex flex-col gap-3">
        <label
          htmlFor="font-search-template"
          className="text-base leading-tight"
        >
          Font search
        </label>
        <Input
          id="font-search-template"
          value={template}
          placeholder={DEFAULT_FONT_SEARCH_TEMPLATE}
          spellCheck={false}
          onChange={(event) => handleChange(event.target.value)}
          className="h-10 font-mono"
        />
        <p className="text-xs leading-relaxed opacity-60">
          Fonts on Google Fonts link to their page; others open this search.{" "}
          <code>{"{name}"}</code> is the font's name. Searches for:{" "}
          <span className="opacity-100">{query}</span>
        </p>
      </SettingsCard>
    </SettingsSection>
  );
};
