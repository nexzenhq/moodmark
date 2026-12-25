import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { applyDarkClass, readCachedDark, themeItem } from "@/lib/theme";

type ThemeContextValue = {
  dark: boolean;
  setDark: (dark: boolean) => void;
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const [dark, setDarkState] = useState(() => {
    const initial = readCachedDark();
    applyDarkClass(initial);
    return initial;
  });

  // oxlint-disable-next-line moodmark/no-unreasoned-state-sync -- loads the stored theme and follows its changes
  useEffect(() => {
    let alive = true;

    void themeItem.getValue().then((stored) => {
      if (!alive) return;
      const next = stored ?? readCachedDark();
      applyDarkClass(next);
      setDarkState(next);
      if (stored === null) void themeItem.setValue(next);
    });

    const unwatch = themeItem.watch((value) => {
      if (value == null) return;
      applyDarkClass(value);
      setDarkState(value);
    });

    return () => {
      alive = false;
      unwatch();
    };
  }, []);

  const value = useMemo<ThemeContextValue>(() => {
    const setDark = (next: boolean) => {
      applyDarkClass(next);
      setDarkState(next);
      void themeItem.setValue(next);
    };

    return {
      dark,
      setDark,
      toggle: () => setDark(!dark),
    };
  }, [dark]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
};
