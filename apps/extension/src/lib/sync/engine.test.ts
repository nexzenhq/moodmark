import { describe, expect, test } from "bun:test";
import type { Bookmark, MediaItem } from "@/types";
import { syncLibrary, type LibraryStore } from "./engine";
import { sameValue } from "./merge";
import type { SyncBase } from "./settings";
import type { LocalLibrary, RemoteFile, SyncAdapter } from "./types";

/** An in-memory Drive shared by every fake device. */
const createRemote = () => {
  const files = new Map<string, { blob: Blob; modifiedAt: number }>();
  let clock = 1;
  const writes: string[] = [];
  const failing = { stateWrites: false };
  const adapter: SyncAdapter = {
    list: async (): Promise<RemoteFile[]> =>
      [...files].map(([name, { modifiedAt }]) => ({ name, modifiedAt })),
    read: async (name) => {
      const file = files.get(name);
      if (!file) throw new Error(`missing ${name}`);
      return file.blob;
    },
    write: async (name, blob) => {
      if (failing.stateWrites && name.startsWith("state-"))
        throw new Error("offline");
      writes.push(name);
      files.set(name, { blob, modifiedAt: clock++ });
    },
    remove: async (name) => {
      files.delete(name);
    },
  };
  return { adapter, files, writes, failing };
};

const bookmark = (id: string, createdAt = 0): Bookmark => ({
  id,
  url: `https://${id}.example`,
  title: id,
  description: "",
  ogImage: "",
  favicon: "",
  tags: [],
  createdAt,
  favourite: false,
});

const media = (id: string): MediaItem => ({
  id,
  kind: "image",
  url: "",
  title: id,
  tags: [],
  favourite: false,
  stored: true,
  createdAt: 0,
});

const createDevice = (
  deviceId: string,
  remote: ReturnType<typeof createRemote>,
) => {
  let library: LocalLibrary = { bookmarks: [], media: [], tags: [] };
  const blobs = new Map<string, Blob>();
  let base: SyncBase | null = null;
  let time = 1000;

  const store: LibraryStore = {
    read: async () => structuredClone(library),
    replace: async (expected, next) => {
      if (!sameValue(library, expected)) return null;
      library = structuredClone(next);
      return structuredClone(library);
    },
    mediaBlobIds: async () => new Set(blobs.keys()),
    readMediaBlob: async (id) => blobs.get(id),
    writeMediaBlob: async (id, blob) => {
      blobs.set(id, blob);
    },
  };

  return {
    get library() {
      return library;
    },
    blobs,
    /** Disconnect: the base is dropped, the device id is kept. */
    disconnect: () => {
      base = null;
    },
    edit: (update: (current: LocalLibrary) => LocalLibrary) => {
      library = update(structuredClone(library));
    },
    sync: async () => {
      time += 1000;
      const result = await syncLibrary({
        adapter: remote.adapter,
        library: store,
        deviceId,
        base,
        saveBase: async (next) => {
          base = next;
        },
        now: time,
      });
      return result.status;
    },
  };
};

const ids = (items: readonly { id: string }[]) => items.map(({ id }) => id);

describe("syncLibrary", () => {
  test("two devices end up with the union of their libraries", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    a.edit((lib) => ({ ...lib, bookmarks: [bookmark("one", 1)] }));
    b.edit((lib) => ({ ...lib, bookmarks: [bookmark("two", 2)] }));

    await a.sync();
    await b.sync();
    await a.sync();

    expect(ids(a.library.bookmarks)).toEqual(["two", "one"]);
    expect(ids(b.library.bookmarks)).toEqual(["two", "one"]);
  });

  test("edits and deletes reach the other device", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    a.edit((lib) => ({
      ...lib,
      bookmarks: [bookmark("keep"), bookmark("drop")],
    }));
    await a.sync();
    await b.sync();

    b.edit((lib) => ({
      ...lib,
      bookmarks: [{ ...bookmark("keep"), title: "Edited" }],
    }));
    await b.sync();
    await a.sync();

    expect(a.library.bookmarks).toEqual([
      { ...bookmark("keep"), title: "Edited" },
    ]);
  });

  test("settles: a quiet round writes nothing", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    a.edit((lib) => ({ ...lib, bookmarks: [bookmark("one")] }));
    for (let round = 0; round < 3; round++) {
      await a.sync();
      await b.sync();
    }
    const writes = remote.writes.length;
    expect(await a.sync()).toBe("unchanged");
    expect(await b.sync()).toBe("unchanged");
    expect(remote.writes.length).toBe(writes);
  });

  test("media bytes travel with their item and leave with its delete", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    a.blobs.set("pic", new Blob(["pixels"]));
    a.edit((lib) => ({ ...lib, media: [media("pic")] }));

    await a.sync();
    await b.sync();
    expect(ids(b.library.media)).toEqual(["pic"]);
    expect(await b.blobs.get("pic")?.text()).toBe("pixels");

    b.edit((lib) => ({ ...lib, media: [] }));
    await b.sync();
    await a.sync();
    expect(a.library.media).toEqual([]);
    expect(remote.files.has("media-pic")).toBe(false);
  });

  test("an item waits until its bytes are in Drive", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    // Listed as stored, but the bytes are missing on its own device.
    a.edit((lib) => ({ ...lib, media: [media("pic")] }));
    await a.sync();
    await b.sync();
    expect(b.library.media).toEqual([]);

    a.blobs.set("pic", new Blob(["pixels"]));
    await a.sync();
    await b.sync();
    expect(ids(b.library.media)).toEqual(["pic"]);
    // The pending round did not turn into a delete on either side.
    expect(ids(a.library.media)).toEqual(["pic"]);
  });

  test("does not overwrite a change made during the round", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const store: LibraryStore = {
      read: async () => ({ bookmarks: [], media: [], tags: [] }),
      replace: async () => null,
      mediaBlobIds: async () => new Set(),
      readMediaBlob: async () => undefined,
      writeMediaBlob: async () => undefined,
    };
    a.edit((lib) => ({ ...lib, bookmarks: [bookmark("one")] }));
    await a.sync();
    const result = await syncLibrary({
      adapter: remote.adapter,
      library: store,
      deviceId: "b",
      base: null,
      saveBase: async () => undefined,
    });
    expect(result.status).toBe("retry");
  });

  test("reconnecting with a cleared library restores it from Drive", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    a.edit((lib) => ({ ...lib, bookmarks: [bookmark("one")] }));
    await a.sync();

    a.disconnect();
    a.edit(() => ({ bookmarks: [], media: [], tags: [] }));
    await a.sync();
    expect(ids(a.library.bookmarks)).toEqual(["one"]);
  });

  test("a round that fails after pulling still remembers the pull", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    a.edit((lib) => ({ ...lib, bookmarks: [bookmark("one")] }));
    await a.sync();

    remote.failing.stateWrites = true;
    const failure = await b.sync().catch((cause: Error) => cause.message);
    expect(failure).toBe("offline");
    expect(ids(b.library.bookmarks)).toEqual(["one"]);
    remote.failing.stateWrites = false;

    b.edit((lib) => ({ ...lib, bookmarks: [] }));
    await b.sync();
    await a.sync();
    expect(b.library.bookmarks).toEqual([]);
    expect(a.library.bookmarks).toEqual([]);
  });

  test("a failed state upload is retried even with no other devices", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    a.edit((lib) => ({ ...lib, bookmarks: [bookmark("one")] }));
    await a.sync();

    a.edit((lib) => ({ ...lib, tags: ["Custom"] }));
    remote.failing.stateWrites = true;
    await a.sync().catch(() => undefined);
    remote.failing.stateWrites = false;

    expect(await a.sync()).toBe("synced");
    const state = (await remote.files.get("state-a.json")?.blob.json()) as {
      tags: { value: string[] };
    };
    expect(state.tags.value).toEqual(["Custom"]);
  });

  test("a first sync keeps this device's custom tags, not removed defaults", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    a.edit(() => ({ bookmarks: [], media: [], tags: ["Web"] }));
    await a.sync();
    b.edit(() => ({ bookmarks: [], media: [], tags: ["design", "Unused"] }));
    await b.sync();
    expect(b.library.tags).toEqual(["Web", "Unused"]);
  });

  test("tags in use are kept whichever list wins", async () => {
    const remote = createRemote();
    const a = createDevice("a", remote);
    const b = createDevice("b", remote);
    a.edit(() => ({ bookmarks: [], media: [], tags: ["Design", "Web"] }));
    await a.sync();
    b.edit(() => ({
      bookmarks: [{ ...bookmark("one"), tags: ["Fonts"] }],
      media: [],
      tags: ["Fonts"],
    }));
    await b.sync();
    expect(b.library.tags).toEqual(["Design", "Web", "Fonts"]);
  });
});
