import { map, type MapStore } from "nanostores";

/** A board's eye menu: which parts it shows, each on or off. */
export type DisplayOptions = Record<string, boolean>;

type PersistedDisplayConfig<T extends DisplayOptions> = {
  defaults: T;
  load: () => Promise<Record<string, unknown> | null>;
  save: (display: T) => Promise<void>;
};

/**
 * One map: the options are read and shown together, as one unit.
 *
 * The choices persist between visits. A toggle made before the saved
 * choices load wins over them; every change after that is saved.
 */
export const createPersistedDisplay = <T extends DisplayOptions>({
  defaults,
  load,
  save,
}: PersistedDisplayConfig<T>): MapStore<T> => {
  const store = map<T>(defaults);
  let loaded = false;

  void load()
    .then((saved) => {
      if (loaded || !saved) return;
      const next = { ...defaults };
      for (const key of Object.keys(next) as (keyof T)[]) {
        const value = saved[key as string];
        if (typeof value === "boolean") next[key] = value as T[keyof T];
      }
      store.set(next);
    })
    .catch((cause) => console.error("Could not load display options.", cause))
    .finally(() => {
      loaded = true;
    });

  store.listen((display) => {
    if (!loaded) loaded = true;
    void save(display).catch((cause) =>
      console.error("Could not save display options.", cause),
    );
  });

  return store;
};

export const toggleDisplayOption = <T extends DisplayOptions>(
  store: MapStore<T>,
  key: keyof T,
) => {
  const display = store.get();
  store.set({ ...display, [key]: !display[key] });
};
