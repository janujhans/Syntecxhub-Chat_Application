import { useEffect, useMemo, useState } from "react";
import useGetConversations from "../../hooks/useGetConversations";
import useConversation from "../../zustand/useConversation";
import { useAuthContext } from "../../context/AuthContext";
import { useSocketContext } from "../../context/SocketContext";
import SettingsPanel from "./SettingsPanel";

const formatChatTime = (dateValue) => {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
};

const messagePreviewText = (msg) => {
  if (!msg) return "";
  if (msg.message) return msg.message;
  if (msg.audioUrl) return "Voice message";
  if (msg.image) return "Photo";
  if (msg.gifUrl) return "GIF";
  if (msg.fileUrl) return "Attachment";
  return "New message";
};

const ChatListPanel = ({
  activeSection,
  searchQuery,
  setSearchQuery,
  mobilePanelsOpen,
  onConversationSelect,
}) => {
  const { conversations, setConversations, loading } = useGetConversations();
  const { selectedConversation, setSelectedConversation } = useConversation();
  const { authUser } = useAuthContext();
  const { onlineUsers, socket } = useSocketContext();
  const [sortKey, setSortKey] = useState(0);

  useEffect(() => {
    const onUnreadCountUpdated = ({ fromUserId, count }) => {
      setConversations((prev) =>
        prev.map((conversation) =>
          conversation._id === fromUserId ? { ...conversation, unreadCount: count } : conversation
        )
      );
    };

    const onNewMessage = (newMessage) => {
      const otherUserId =
        newMessage.senderId === authUser?._id ? newMessage.receiverId : newMessage.senderId;
      if (!otherUserId) return;

      setConversations((prev) => {
        const updated = prev.map((conversation) => {
          if (conversation._id !== otherUserId) return conversation;
          const nextUnread =
            newMessage.senderId !== authUser?._id &&
            selectedConversation?._id !== otherUserId &&
            !selectedConversation?.isGroup
              ? (conversation.unreadCount || 0) + 1
              : conversation.unreadCount || 0;

          return {
            ...conversation,
            lastMessagePreview: messagePreviewText(newMessage),
            lastMessageAt: newMessage.createdAt || new Date().toISOString(),
            unreadCount: nextUnread,
          };
        });

        const sorted = [...updated].sort((a, b) => {
          const aTs = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
          const bTs = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
          return bTs - aTs;
        });
        return sorted;
      });
      setSortKey((prev) => prev + 1);
    };

    socket?.on("unreadCountUpdated", onUnreadCountUpdated);
    socket?.on("newMessage", onNewMessage);

    return () => {
      socket?.off("unreadCountUpdated", onUnreadCountUpdated);
      socket?.off("newMessage", onNewMessage);
    };
  }, [socket, setConversations, authUser?._id, selectedConversation]);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const source = [...conversations].sort((a, b) => {
      const aTs = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
      const bTs = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
      return bTs - aTs;
    });

    if (!q) return source;
    return source.filter(
      (conversation) =>
        conversation.fullName?.toLowerCase().includes(q) ||
        conversation.username?.toLowerCase().includes(q) ||
        conversation.lastMessagePreview?.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery, sortKey]);

  if (activeSection === "settings") {
    return (
      <section
        className={`w-full md:w-96 border-b md:border-b-0 md:border-r border-base-300 min-h-0 bg-base-100/70 ${
          mobilePanelsOpen ? "flex" : "hidden md:flex"
        }`}
      >
        <SettingsPanel />
      </section>
    );
  }

  return (
    <section
      className={`w-full md:w-96 border-b md:border-b-0 md:border-r border-base-300 min-h-0 flex-col bg-base-100/70 ${
        mobilePanelsOpen ? "flex" : "hidden md:flex"
      }`}
    >
      <div className="p-3 border-b border-base-300">
        <p className="font-semibold text-base-content">Recent Chats</p>
        <input
          type="text"
          className="input input-bordered input-sm w-full mt-2"
          placeholder="Search chats"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="flex-1 overflow-y-auto">
        {loading ? <span className="loading loading-spinner mx-auto block mt-4" /> : null}
        {!loading && filteredConversations.length === 0 ? (
          <p className="text-sm text-base-content/70 p-4">No chats found</p>
        ) : null}

        {filteredConversations.map((conversation) => {
          const isSelected = selectedConversation?._id === conversation._id;
          const isOnline = onlineUsers.includes(conversation._id);
          return (
            <button
              key={conversation._id}
              type="button"
              onClick={() => {
                setSelectedConversation(conversation);
                onConversationSelect?.(conversation);
                setConversations((prev) =>
                  prev.map((c) => (c._id === conversation._id ? { ...c, unreadCount: 0 } : c))
                );
              }}
              className={`w-full p-3 md:p-3.5 border-b border-base-300/60 text-left transition min-h-16 ${
                isSelected ? "bg-primary/15" : "hover:bg-base-200/70"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`avatar ${isOnline ? "online" : ""}`}>
                  <div className="w-12 rounded-full">
                    <img src={conversation.profilePic} alt={conversation.fullName} />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold truncate">{conversation.fullName}</p>
                    <span className="text-[11px] text-base-content/60">
                      {formatChatTime(conversation.lastMessageAt)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-0.5">
                    <p className="text-xs text-base-content/70 truncate">
                      {conversation.lastMessagePreview || "No messages yet"}
                    </p>
                    {conversation.unreadCount > 0 ? (
                      <span className="badge badge-primary badge-sm">{conversation.unreadCount}</span>
                    ) : null}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default ChatListPanel;
