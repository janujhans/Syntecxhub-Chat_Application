import { create } from "zustand";

const useConversation = create((set) => ({
  selectedConversation: null,
  setSelectedConversation: (selectedConversation) =>
    set({ selectedConversation }),
  messages: [],
  setMessages: (messagesOrUpdater) =>
    set((state) => ({
      messages:
        typeof messagesOrUpdater === "function"
          ? messagesOrUpdater(state.messages)
          : messagesOrUpdater,
    })),
  replyingTo: null,
  setReplyingTo: (replyingTo) => set({ replyingTo }),
  editingMessage: null,
  setEditingMessage: (editingMessage) => set({ editingMessage }),
}));

export default useConversation;
