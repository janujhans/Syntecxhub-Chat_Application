export const funEmojis = [
  "\u{1F47E}",
  "\u2B50",
  "\u{1F31F}",
  "\u{1F389}",
  "\u{1F38A}",
  "\u{1F388}",
  "\u{1F381}",
  "\u{1F382}",
  "\u{1F3C6}",
  "\u{1F3C0}",
  "\u26BD",
  "\u{1F3BE}",
  "\u{1F3C8}",
  "\u{1F3AF}",
  "\u{1F680}",
  "\u{1F525}",
];

export const getRandomEmoji = () => funEmojis[Math.floor(Math.random() * funEmojis.length)];

export const skinTones = [
  { label: "Default", value: "" },
  { label: "Light", value: "\u{1F3FB}" },
  { label: "Medium-Light", value: "\u{1F3FC}" },
  { label: "Medium", value: "\u{1F3FD}" },
  { label: "Medium-Dark", value: "\u{1F3FE}" },
  { label: "Dark", value: "\u{1F3FF}" },
];

export const basePickerEmojis = [
  "\u{1F44D}",
  "\u{1F44F}",
  "\u{1F44B}",
  "\u{1F64F}",
  "\u270A",
  "\u{1F44A}",
  "\u{1F44C}",
  "\u{1F44E}",
  "\u{1F600}",
  "\u{1F602}",
  "\u{1F609}",
  "\u{1F60D}",
  "\u{1F62D}",
  "\u{1F631}",
  "\u{1F525}",
  "\u{1F389}",
];

const toneCapableEmojis = new Set([
  "\u{1F44D}",
  "\u{1F44F}",
  "\u{1F44B}",
  "\u{1F64F}",
  "\u270A",
  "\u{1F44A}",
  "\u{1F44C}",
  "\u{1F44E}",
]);

const EMOJI_USAGE_KEY = "chat-emoji-usage";
export const SKIN_TONE_KEY = "chat-skin-tone";

const removeToneModifier = (emoji) => emoji.replace(/[\u{1F3FB}-\u{1F3FF}]/gu, "");

export const applySkinTone = (emoji, toneModifier = "") => {
  const normalized = removeToneModifier(emoji);
  if (!toneModifier || !toneCapableEmojis.has(normalized)) {
    return normalized;
  }
  return `${normalized}${toneModifier}`;
};

export const getFrequentEmojis = (limit = 6) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(EMOJI_USAGE_KEY) || "{}");
    const sorted = Object.entries(parsed)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([emoji]) => emoji);
    return sorted;
  } catch {
    return [];
  }
};

export const trackEmojiUsage = (emoji) => {
  try {
    const parsed = JSON.parse(localStorage.getItem(EMOJI_USAGE_KEY) || "{}");
    parsed[emoji] = (parsed[emoji] || 0) + 1;
    localStorage.setItem(EMOJI_USAGE_KEY, JSON.stringify(parsed));
  } catch {
    // ignore localStorage issues
  }
};
