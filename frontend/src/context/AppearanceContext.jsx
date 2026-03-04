import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuthContext } from "./AuthContext";
import fetchWithRefresh from "../utils/FetchWithRefresh";

const STORAGE_KEY = "chat-appearance";

const defaultPrefs = {
  themeMode: "custom",
  primaryColor: "#e11d48",
  bubbleColor: "#f43f5e",
  wallpaperUrl: "",
  fontSize: "md",
  bubbleStyle: "rounded",
  compactMode: false,
  animationsEnabled: true,
  reducedMotion: false,
  highContrast: false,
};

const AppearanceContext = createContext({
  prefs: defaultPrefs,
  setPrefsLocal: () => {},
  savePrefs: async () => {},
});

const getSystemTheme = () =>
  window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

const resolveTheme = (themeMode) => {
  if (themeMode === "system") return getSystemTheme();
  if (themeMode === "custom") return "rose";
  return themeMode;
};

const applyAppearance = (prefs) => {
  const root = document.documentElement;
  const body = document.body;
  const finalPrefs = { ...defaultPrefs, ...(prefs || {}) };

  root.setAttribute("data-theme", resolveTheme(finalPrefs.themeMode));
  root.style.setProperty("--app-primary", finalPrefs.primaryColor);
  root.style.setProperty("--chat-bubble-color", finalPrefs.bubbleColor);
  root.setAttribute("data-font-size", finalPrefs.fontSize);
  root.setAttribute("data-bubble-style", finalPrefs.bubbleStyle);
  root.classList.toggle("compact-mode", Boolean(finalPrefs.compactMode));
  root.classList.toggle("reduced-motion", Boolean(finalPrefs.reducedMotion));
  root.classList.toggle("high-contrast", Boolean(finalPrefs.highContrast));
  root.classList.toggle("animations-off", !Boolean(finalPrefs.animationsEnabled));

  const wallpaper = finalPrefs.wallpaperUrl?.trim() || "/chat%20Ui.gif";
  body.style.setProperty("--chat-wallpaper-url", `url("${wallpaper}")`);
};

const getStoredPrefs = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return defaultPrefs;
    return { ...defaultPrefs, ...JSON.parse(stored) };
  } catch {
    return defaultPrefs;
  }
};

export const AppearanceProvider = ({ children }) => {
  const [prefs, setPrefs] = useState(getStoredPrefs);
  const { authUser } = useAuthContext();

  useEffect(() => {
    applyAppearance(prefs);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    if (!authUser?._id) return;
    const sync = async () => {
      try {
        const res = await fetchWithRefresh("/users/preferences");
        if (!res.ok) return;
        const data = await res.json();
        const merged = { ...defaultPrefs, ...data };
        setPrefs(merged);
      } catch {
        // keep local preferences when sync fails
      }
    };
    sync();
  }, [authUser?._id]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystemThemeChange = () => {
      if (prefs.themeMode === "system") {
        applyAppearance(prefs);
      }
    };
    media.addEventListener("change", onSystemThemeChange);
    return () => media.removeEventListener("change", onSystemThemeChange);
  }, [prefs]);

  const value = useMemo(
    () => ({
      prefs,
      setPrefsLocal: (next) => setPrefs((prev) => ({ ...prev, ...next })),
      savePrefs: async (next) => {
        const merged = { ...prefs, ...next };
        setPrefs(merged);
        if (!authUser?._id) return merged;
        const res = await fetchWithRefresh("/users/preferences", {
          method: "PUT",
          body: JSON.stringify(next),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || "Failed to save appearance settings");
        }
        return res.json();
      },
    }),
    [prefs, authUser?._id]
  );

  return <AppearanceContext.Provider value={value}>{children}</AppearanceContext.Provider>;
};

export const useAppearance = () => useContext(AppearanceContext);
