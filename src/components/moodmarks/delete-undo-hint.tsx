import { Kbd, KbdGroup } from "@/components/ui/kbd";
import { isMac } from "@/lib/platform";

export const DeleteUndoShortcutHint = () => (
  <KbdGroup className="shrink-0">
    <Kbd>{isMac ? "⌘" : "Ctrl"}</Kbd>
    <Kbd>Z</Kbd>
  </KbdGroup>
);
