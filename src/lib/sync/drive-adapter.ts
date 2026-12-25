/**
 * Google Drive as a sync backend: plain files in the hidden `appDataFolder`,
 * which only Moodmark can see. Talks to the REST API directly, so nothing
 * runs on a server and the user's own Drive quota pays for storage.
 */
import type { SyncAccount } from "./settings";
import type { RemoteFile, SyncAdapter } from "./types";

const API = "https://www.googleapis.com/drive/v3";
const UPLOAD_API = "https://www.googleapis.com/upload/drive/v3";

export class DriveError extends Error {
  constructor(
    readonly status: number,
    detail: string,
  ) {
    super(`Google Drive answered ${status}. ${detail}`.trim());
  }
}

/** `renew` asks for a fresh token after Drive refused the current one. */
export type TokenSource = (renew: boolean) => Promise<string>;

type DriveFile = { id: string; name: string; modifiedTime: string };

export const createDriveAdapter = (getToken: TokenSource) => {
  /** File ids by name, filled by `list` and kept up to date by writes. */
  const ids = new Map<string, string>();

  const request = async (url: string, init: RequestInit = {}) => {
    const send = async (renew: boolean) => {
      const headers = new Headers(init.headers);
      headers.set("Authorization", `Bearer ${await getToken(renew)}`);
      return fetch(url, { ...init, headers });
    };
    let response = await send(false);
    if (response.status === 401) response = await send(true);
    if (!response.ok)
      throw new DriveError(response.status, await response.text());
    return response;
  };

  const list = async (): Promise<RemoteFile[]> => {
    const files: DriveFile[] = [];
    let pageToken: string | undefined;
    do {
      const params = new URLSearchParams({
        spaces: "appDataFolder",
        fields: "nextPageToken,files(id,name,modifiedTime)",
        pageSize: "1000",
        ...(pageToken && { pageToken }),
      });
      const page = (await (await request(`${API}/files?${params}`)).json()) as {
        files: DriveFile[];
        nextPageToken?: string;
      };
      files.push(...page.files);
      pageToken = page.nextPageToken;
    } while (pageToken);

    ids.clear();
    for (const file of files) ids.set(file.name, file.id);
    return files.map(({ name, modifiedTime }) => ({
      name,
      modifiedAt: Date.parse(modifiedTime),
    }));
  };

  const idOf = (name: string) => {
    const id = ids.get(name);
    if (!id) throw new Error(`${name} is not in Drive.`);
    return id;
  };

  const read = async (name: string) =>
    (await request(`${API}/files/${idOf(name)}?alt=media`)).blob();

  /** One resumable upload for every size: start a session, then send the bytes. */
  const write = async (name: string, data: Blob) => {
    const id = ids.get(name);
    const session = await request(
      id
        ? `${UPLOAD_API}/files/${id}?uploadType=resumable`
        : `${UPLOAD_API}/files?uploadType=resumable`,
      {
        method: id ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json; charset=UTF-8",
          "X-Upload-Content-Type": data.type || "application/octet-stream",
        },
        body: JSON.stringify(id ? {} : { name, parents: ["appDataFolder"] }),
      },
    );
    const location = session.headers.get("Location");
    if (!location) throw new Error("Google Drive did not start the upload.");
    const uploaded = (await (
      await request(location, { method: "PUT", body: data })
    ).json()) as { id: string };
    ids.set(name, uploaded.id);
  };

  const remove = async (name: string) => {
    const id = ids.get(name);
    if (!id) return;
    await request(`${API}/files/${id}`, { method: "DELETE" }).catch(
      (cause: unknown) => {
        if (!(cause instanceof DriveError && cause.status === 404)) throw cause;
      },
    );
    ids.delete(name);
  };

  /** The signed-in Google account, shown in Settings. */
  const account = async (): Promise<SyncAccount> => {
    const { user } = (await (
      await request(
        `${API}/about?fields=user(displayName,emailAddress,photoLink)`,
      )
    ).json()) as {
      user: { displayName: string; emailAddress: string; photoLink?: string };
    };
    return {
      email: user.emailAddress,
      name: user.displayName,
      // Google sends 64px; ask for 128px so it stays sharp on retina screens.
      photo: user.photoLink?.replace(/=s\d+$/, "=s128") ?? "",
    };
  };

  return { list, read, write, remove, account } satisfies SyncAdapter & {
    account: () => Promise<SyncAccount>;
  };
};
