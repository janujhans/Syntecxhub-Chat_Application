import { useAppearance } from "../../context/AppearanceContext";

const modeLabel = {
  light: "Light",
  dark: "Dark",
  system: "System",
  custom: "Custom",
};

const modeOrder = ["light", "dark", "system", "custom"];

const ThemeToggle = () => {
  const { prefs, savePrefs } = useAppearance();

  const handleToggle = async () => {
    const currentIndex = modeOrder.indexOf(prefs.themeMode);
    const nextMode = modeOrder[(currentIndex + 1) % modeOrder.length];
    try {
      await savePrefs({ themeMode: nextMode });
    } catch {
      // Keep current mode when save fails.
    }
  };

  return (
    <button
      type="button"
      className="btn btn-sm btn-outline"
      onClick={handleToggle}
      aria-label="Cycle theme mode"
      title="Cycle theme: Light, Dark, System, Custom"
    >
      {modeLabel[prefs.themeMode] || "Theme"}
    </button>
  );
};

export default ThemeToggle;
