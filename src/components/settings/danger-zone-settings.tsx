import { useState } from "react";
import { TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { SettingsActionCard } from "@/components/settings/base/settings-action-card";
import { SettingsButton } from "@/components/settings/base/settings-button";
import {
  getTags,
  resetBookmarks,
  resetTagsToDefault,
} from "@/lib/bookmarks/storage";
import { keepKnownTagFilters } from "@/components/moodmarks/filters";
import { clearBoards } from "@/lib/canvas/boards";
import { clearMedia } from "@/lib/media/storage";
import { setDefaultOpenTags } from "@/lib/preferences";
import { SettingsSection } from "./settings-section";

type PendingReset = "bookmarks" | "tags" | "media" | "canvases" | null;

type DangerZoneSettingsProps = {
  defaultTags: string[];
  onTagsReset: (tags: string[], defaultTags: string[]) => void;
};

export const DangerZoneSettings = ({
  defaultTags,
  onTagsReset,
}: DangerZoneSettingsProps) => {
  const [pendingReset, setPendingReset] = useState<PendingReset>(null);
  const [busy, setBusy] = useState(false);

  return (
    <SettingsSection
      title="Start over"
      description="Danger zone - Reset your moodmarks, media, canvases or tags back to a clean slate."
      note="These actions cannot be undone. Export first if you need a backup"
      className="border-b-0"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <ResetRow
          title="Reset moodmarks"
          description="Delete every saved moodmark and keep your tags."
          armed={pendingReset === "bookmarks"}
          busy={busy}
          onArm={() => setPendingReset("bookmarks")}
          onCancel={() => setPendingReset(null)}
          onConfirm={() =>
            void runReset(
              async () => {
                await resetBookmarks();
                toast.success("All moodmarks deleted.");
              },
              setBusy,
              setPendingReset,
            )
          }
        />
        <ResetRow
          title="Reset tags"
          description="Restore defaults and strip custom tags from moodmarks and media."
          armed={pendingReset === "tags"}
          busy={busy}
          onArm={() => setPendingReset("tags")}
          onCancel={() => setPendingReset(null)}
          onConfirm={() =>
            void runReset(
              async () => {
                await resetTagsToDefault();
                const nextTags = await getTags();
                const nextDefaults = keepKnownTagFilters(defaultTags, nextTags);
                await setDefaultOpenTags(nextDefaults);
                onTagsReset(nextTags, nextDefaults);
                toast.success("Tags reset to defaults.");
              },
              setBusy,
              setPendingReset,
            )
          }
        />
        <ResetRow
          title="Clear media"
          description="Delete every saved image & video, and every kept copy."
          armed={pendingReset === "media"}
          busy={busy}
          onArm={() => setPendingReset("media")}
          onCancel={() => setPendingReset(null)}
          onConfirm={() =>
            void runReset(
              async () => {
                await clearMedia();
                toast.success("All images & videos deleted.");
              },
              setBusy,
              setPendingReset,
            )
          }
        />
        <ResetRow
          title="Clear canvases"
          description="Delete every canvas board. Your moodmarks and media stay."
          armed={pendingReset === "canvases"}
          busy={busy}
          onArm={() => setPendingReset("canvases")}
          onCancel={() => setPendingReset(null)}
          onConfirm={() =>
            void runReset(
              async () => {
                await clearBoards();
                toast.success("All canvases deleted.");
              },
              setBusy,
              setPendingReset,
            )
          }
        />
      </div>
    </SettingsSection>
  );
};

const ResetRow = ({
  title,
  description,
  armed,
  busy,
  onArm,
  onCancel,
  onConfirm,
}: {
  title: string;
  description: string;
  armed: boolean;
  busy: boolean;
  onArm: () => void;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <SettingsActionCard
    icon={<TriangleAlert />}
    title={title}
    description={description}
    destructive
  >
    {armed ? (
      <div className="flex gap-1.5">
        <SettingsButton raised disabled={busy} onClick={onCancel}>
          Cancel
        </SettingsButton>
        <SettingsButton
          className="bg-destructive/25 px-3 text-[#ff6b88] hover:bg-destructive/40"
          disabled={busy}
          onClick={onConfirm}
        >
          Confirm
        </SettingsButton>
      </div>
    ) : (
      <SettingsButton raised disabled={busy} onClick={onArm}>
        Reset
      </SettingsButton>
    )}
  </SettingsActionCard>
);

const runReset = async (
  task: () => Promise<void>,
  setBusy: (busy: boolean) => void,
  setPending: (pending: PendingReset) => void,
) => {
  setBusy(true);
  try {
    await task();
  } finally {
    setBusy(false);
    setPending(null);
  }
};
