/**
 * Google sign-in for Drive sync, with no Moodmark server: the implicit flow
 * through `identity.launchWebAuthFlow` (works in every Chromium browser and
 * Firefox, unlike `getAuthToken`). Tokens last about an hour and are renewed
 * silently while the user's Google session is alive.
 */
import { driveTokenItem, type SyncAccount } from "./settings";

/** Public by design: an OAuth client ID is not a secret. Forks set their own. */
const GOOGLE_CLIENT_ID: string =
  import.meta.env.WXT_GOOGLE_CLIENT_ID ||
  "566224416322-nv74ohdr37k41i7nsi78s76cevugqtbr.apps.googleusercontent.com";

/** Only the hidden app folder: a non-sensitive scope that sees no user files. */
const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.appdata";

/** Renew this long before Google's expiry, so a sync never starts on a dying token. */
const EXPIRY_MARGIN_MS = 60_000;

export class ReconnectError extends Error {
  constructor() {
    super("Sign in to Google Drive again to keep syncing.");
  }
}

const authUrl = (interactive: boolean, loginHint?: string) => {
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    response_type: "token",
    redirect_uri: browser.identity.getRedirectURL(),
    scope: DRIVE_SCOPE,
    prompt: interactive ? "select_account" : "none",
    ...(loginHint && { login_hint: loginHint }),
  }).toString();
  return url.toString();
};

const launchFlow = (interactive: boolean, loginHint?: string) =>
  browser.identity.launchWebAuthFlow({
    url: authUrl(interactive, loginHint),
    interactive,
    // Chromium only; Firefox rejects keys it does not know. Google's silent
    // sign-in redirects after the page loads, so wait for it.
    ...(!import.meta.env.FIREFOX &&
      !interactive && {
        abortOnLoadForNonInteractive: false,
        timeoutMsForNonInteractive: 10_000,
      }),
  });

/** Runs the flow and keeps the token for this browser session. */
export const requestDriveToken = async (
  interactive: boolean,
  loginHint?: string,
) => {
  const redirect = await launchFlow(interactive, loginHint).catch(() => {
    throw interactive
      ? new Error("Google sign-in was cancelled.")
      : new ReconnectError();
  });
  if (!redirect) throw new Error("Google sign-in failed.");
  const params = new URLSearchParams(new URL(redirect).hash.slice(1));
  const accessToken = params.get("access_token");
  if (!accessToken) {
    if (!interactive) throw new ReconnectError();
    throw new Error(params.get("error") ?? "Google sign-in failed.");
  }
  const expiresIn = Number(params.get("expires_in")) || 3600;
  await driveTokenItem.setValue({
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
  });
  return accessToken;
};

/** A valid token, renewed silently when needed. */
export const getDriveToken = async (account: SyncAccount) => {
  const token = await driveTokenItem.getValue();
  if (token && token.expiresAt - EXPIRY_MARGIN_MS > Date.now())
    return token.accessToken;
  return requestDriveToken(false, account.email);
};

export const forgetDriveToken = () => driveTokenItem.setValue(null);
