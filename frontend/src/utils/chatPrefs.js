const STORAGE_KEY = "chat-conversation-prefs";

export const getChatPrefs = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
};

export const setChatPrefs = (prefs) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
};

export const updateConversationPref = (conversationId, updater) => {
  const prefs = getChatPrefs();
  const current = prefs[conversationId] || {
    pinned: false,
    archived: false,
    muted: false,
    blocked: false,
    reported: false,
  };
  prefs[conversationId] = updater(current);
  setChatPrefs(prefs);
  return prefs;
};
