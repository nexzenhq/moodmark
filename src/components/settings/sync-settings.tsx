import { useEffect, useState } from "react";
import { Cloud, CloudAlert } from "lucide-react";
import { toast } from "sonner";
import { SettingsActionCard } from "@/components/settings/base/settings-action-card";
import { SettingsButton } from "@/components/settings/base/settings-button";
import { useStorageChange } from "@/hooks/use-storage-change";
import {
  SYNC_STATUS_KEY,
  syncStatusItem,
  type SyncStatus,
} from "@/lib/sync/settings";
import {
  connectDrive,
  disconnectDrive,
  runSync,
  type SyncOutcome,
} from "@/lib/sync/sync";
import { SettingsSection } from "./settings-section";

/** The Google profile picture, or the cloud icon when there is none. */
const AccountAvatar = ({ photo }: { photo?: string }) => {
  const [failed, setFailed] = useState(false);
  if (!photo || failed) return <Cloud />;
  return (
    <img
      src={photo}
      alt=""
      referrerPolicy="no-referrer"
      className="size-full rounded-lg object-cover"
      onError={() => setFailed(true)}
    />
  );
};

const SYNC_STORAGE_KEYS = [SYNC_STATUS_KEY];

type Busy = "connect" | "sync" | null;

const describeStatus = ({ needsReconnect, error, lastSyncAt }: SyncStatus) => {
  if (needsReconnect)
    return "Could not renew the Google sign-in. Moodmark keeps retrying; reconnect if this stays.";
  if (error) return `Last sync failed: ${error}`;
  if (!lastSyncAt) return "Syncing for the first time…";
  const when = new Date(lastSyncAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `Last synced ${when}.`;
};

const reportOutcome = (outcome: SyncOutcome) => {
  if (outcome === "synced" || outcome === "unchanged")
    toast.success("Library synced with Google Drive.");
  if (outcome === "failed") toast.error("Could not sync. See Settings.");
};

export const SyncSettings = () => {
  const [status, setStatus] = useState<SyncStatus>({});
  const [busy, setBusy] = useState<Busy>(null);

  const refreshStatus = () => {
    void syncStatusItem.getValue().then(setStatus);
  };
  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the sync status from storage on mount
  useEffect(refreshStatus, []);
  useStorageChange(SYNC_STORAGE_KEYS, refreshStatus);

  const run = async (kind: Exclude<Busy, null>, task: () => Promise<void>) => {
    setBusy(kind);
    try {
      await task();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setBusy(null);
    }
  };

  const handleConnect = () =>
    void run("connect", async () => reportOutcome(await connectDrive()));
  const handleSync = () =>
    void run("sync", async () => reportOutcome(await runSync()));
  const handleDisconnect = () =>
    void disconnectDrive().then(() => toast.success("Sync turned off."));

  const { account, needsReconnect, error } = status;

  return (
    <SettingsSection
      title="Sync"
      description="Keep your moodmarks, media and tags in step across browsers and devices, through your own Google Drive."
      note="Free and private: Moodmark has no servers. Data lives in a hidden app folder only Moodmark can see, and images and videos count toward your Drive storage."
    >
      {account ? (
        <SettingsActionCard
          icon={
            needsReconnect || error ? (
              <CloudAlert />
            ) : (
              <AccountAvatar photo={account.photo} />
            )
          }
          title={account.email}
          description={describeStatus(status)}
          destructive={Boolean(needsReconnect || error)}
        >
          <div className="flex gap-2">
            {needsReconnect ? (
              <SettingsButton
                raised
                disabled={busy !== null}
                onClick={handleConnect}
              >
                {busy === "connect" ? "Connecting…" : "Reconnect"}
              </SettingsButton>
            ) : (
              <SettingsButton
                raised
                disabled={busy !== null}
                onClick={handleSync}
              >
                {busy === "sync" ? "Syncing…" : "Sync now"}
              </SettingsButton>
            )}
            <SettingsButton
              raised
              disabled={busy !== null}
              onClick={handleDisconnect}
            >
              Disconnect
            </SettingsButton>
          </div>
        </SettingsActionCard>
      ) : (
        <SettingsActionCard
          icon={<Cloud />}
          title="Google Drive"
          description="Sign in once on each browser you use. Your libraries merge, nothing is replaced."
        >
          <SettingsButton
            raised
            disabled={busy !== null}
            onClick={handleConnect}
          >
            {busy === "connect" ? "Connecting…" : "Connect Google Drive"}
          </SettingsButton>
        </SettingsActionCard>
      )}
    </SettingsSection>
  );
};
