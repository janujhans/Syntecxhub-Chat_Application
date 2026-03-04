import { useEffect, useMemo, useState } from "react";
import { BiLogOut } from "react-icons/bi";
import toast from "react-hot-toast";
import Conversation from "./Conversation";
import useGetConversations from "../../hooks/useGetConversations";
import useGetGroups from "../../hooks/useGetGroups";
import useConversation from "../../zustand/useConversation";
import { useAuthContext } from "../../context/AuthContext";
import { useSocketContext } from "../../context/SocketContext";
import useLogout from "../../hooks/useLogout";
import fetchWithRefresh from "../../utils/FetchWithRefresh";
import { getChatPrefs, updateConversationPref } from "../../utils/chatPrefs";
import SettingsPanel from "./SettingsPanel";

const tabs = ["Chats", "Groups", "Requests", "Settings"];

const Sidebar = () => {
  const [activeTab, setActiveTab] = useState("Chats");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchType, setSearchType] = useState("chats");
  const [showArchived, setShowArchived] = useState(false);
  const [chatPrefs, setChatPrefs] = useState({});
  const { conversations, loading: conversationsLoading } = useGetConversations();
  const { groups, loading: groupsLoading, refreshGroups } = useGetGroups();
  const { selectedConversation, setSelectedConversation, messages } = useConversation();
  const { authUser } = useAuthContext();
  const { onlineUsers, socket } = useSocketContext();
  const { loading: logoutLoading, logout } = useLogout();

  useEffect(() => {
    setChatPrefs(getChatPrefs());
  }, []);

  const isOnline = socket?.connected && onlineUsers.includes(authUser?._id);

  const filteredConversations = useMemo(() => {
    if (searchType !== "chats") return conversations;
    let chatList = conversations.filter((conversation) => {
      const prefs = chatPrefs[conversation._id] || {};
      if (prefs.blocked) return false;
      if (!showArchived && prefs.archived) return false;
      return true;
    });

    chatList = chatList.sort((a, b) => {
      const aPinned = chatPrefs[a._id]?.pinned ? 1 : 0;
      const bPinned = chatPrefs[b._id]?.pinned ? 1 : 0;
      return bPinned - aPinned;
    });

    if (!searchQuery.trim()) return chatList;
    const q = searchQuery.toLowerCase();
    return chatList.filter(
      (conversation) =>
        conversation.fullName?.toLowerCase().includes(q) ||
        conversation.username?.toLowerCase().includes(q)
    );
  }, [conversations, searchQuery, searchType, chatPrefs, showArchived]);

  const filteredGroups = useMemo(() => {
    if (searchType !== "groups") return groups;
    if (!searchQuery.trim()) return groups;
    const q = searchQuery.toLowerCase();
    return groups.filter((group) => group.name?.toLowerCase().includes(q));
  }, [groups, searchQuery, searchType]);

  const matchedMessages = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return messages
      .filter((msg) => msg.message?.toLowerCase().includes(q))
      .slice(-20)
      .reverse();
  }, [messages, searchQuery]);

  const handleConversationAction = (action, conversation) => {
    const nextPrefs = updateConversationPref(conversation._id, (current) => {
      if (action === "pin") return { ...current, pinned: !current.pinned };
      if (action === "archive") return { ...current, archived: !current.archived };
      if (action === "mute") return { ...current, muted: !current.muted };
      if (action === "block") return { ...current, blocked: !current.blocked };
      if (action === "report") return { ...current, reported: true };
      return current;
    });
    setChatPrefs(nextPrefs);
    if (action === "report") toast.success(`Reported ${conversation.fullName}`);
  };

  const renderChatTab = () => (
    <div className="flex-1 overflow-y-auto pr-1">
      {filteredConversations.map((conversation, idx) => (
        <Conversation
          key={conversation._id}
          conversation={conversation}
          emoji="💬"
          lastIdx={idx === filteredConversations.length - 1}
          prefs={chatPrefs[conversation._id]}
          onAction={handleConversationAction}
        />
      ))}
      {conversationsLoading ? <span className="loading loading-spinner mx-auto block" /> : null}
      {!conversationsLoading && filteredConversations.length === 0 ? (
        <p className="text-sm text-base-content/70 p-2">No chats found</p>
      ) : null}
    </div>
  );

  const renderGroupsTab = () => (
    <div className="flex-1 overflow-y-auto pr-1">
      <div className="flex gap-2 mb-2">
        <button
          type="button"
          className="btn btn-xs btn-outline"
          onClick={async () => {
            const groupName = window.prompt("Enter group name");
            if (!groupName?.trim()) return;
            const groupDescription = window.prompt("Enter group description (optional)", "");
            if (groupDescription === null) return;
            const groupProfilePic = window.prompt(
              "Enter group profile picture URL (optional)",
              "https://ui-avatars.com/api/?name=Group&background=0f172a&color=fff"
            );
            if (groupProfilePic === null) return;
            try {
              const res = await fetchWithRefresh("/groups", {
                method: "POST",
                body: JSON.stringify({
                  name: groupName,
                  description: groupDescription,
                  profilePic: groupProfilePic,
                }),
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || "Failed to create group");
              toast.success("Group created");
              await refreshGroups();
            } catch (error) {
              toast.error(error.message);
            }
          }}
        >
          Create
        </button>
        <button
          type="button"
          className="btn btn-xs btn-outline"
          onClick={async () => {
            const groupId = window.prompt("Enter group ID to join");
            if (!groupId?.trim()) return;
            try {
              const res = await fetchWithRefresh(`/groups/join/${groupId.trim()}`, {
                method: "POST",
              });
              const data = await res.json();
              if (!res.ok) throw new Error(data.error || "Failed to join group");
              toast.success("Joined group");
              await refreshGroups();
            } catch (error) {
              toast.error(error.message);
            }
          }}
        >
          Join
        </button>
      </div>

      {filteredGroups.map((group, idx) => {
        const groupConversation = {
          _id: `group-${group._id}`,
          fullName: group.name,
          profilePic:
            group.profilePic ||
            "https://ui-avatars.com/api/?name=Group&background=0f172a&color=fff",
          description: group.description || "",
          isGroup: true,
          groupId: group._id,
        };
        const isSelected = selectedConversation?._id === groupConversation._id;

        return (
          <div key={group._id}>
            <div
              className={`flex gap-2 items-center hover:bg-primary/20 rounded p-2 py-1 cursor-pointer ${
                isSelected ? "bg-primary/30" : ""
              }`}
              onClick={() => setSelectedConversation(groupConversation)}
            >
              <div className="avatar">
                <div className="w-10 rounded-full">
                  <img src={groupConversation.profilePic} alt="group avatar" />
                </div>
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <p className="font-semibold text-base-content truncate">{group.name}</p>
                {group.description ? (
                  <p className="text-[10px] text-base-content/70 truncate">{group.description}</p>
                ) : null}
                <p className="text-[10px] text-base-content/70 truncate">ID: {group._id}</p>
              </div>
            </div>
            {idx !== filteredGroups.length - 1 && <div className="divider my-0 py-0 h-1" />}
          </div>
        );
      })}

      {groupsLoading ? <span className="loading loading-spinner mx-auto block" /> : null}
      {!groupsLoading && filteredGroups.length === 0 ? (
        <p className="text-sm text-base-content/70 p-2">No groups found</p>
      ) : null}
    </div>
  );

  const renderRequestsTab = () => (
    <div className="flex-1 overflow-y-auto">
      <p className="text-sm text-base-content/70 p-2">Requests feature is optional and currently empty.</p>
    </div>
  );

  const renderSettingsTab = () => (
    <SettingsPanel />
  );

  return (
    <div className="w-full md:w-80 border-b md:border-b-0 md:border-r border-base-300 p-3 md:p-4 flex flex-col max-h-[45vh] md:max-h-none">
      <div className="flex items-center gap-3 mb-3">
        <div className={`avatar ${isOnline ? "online" : ""}`}>
          <div className="w-12 rounded-full">
            <img src={authUser?.profilePic} alt="my profile" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-base-content truncate">{authUser?.fullName}</p>
          <p className="text-xs text-base-content/70 truncate">@{authUser?.username}</p>
          <p className={`text-[11px] ${isOnline ? "text-success" : "text-base-content/60"}`}>
            {isOnline ? "Online" : "Offline"}
          </p>
        </div>
        <button type="button" className="btn btn-xs btn-outline" onClick={() => setActiveTab("Settings")}>
          Edit
        </button>
        <button type="button" className="btn btn-sm btn-ghost p-1" onClick={logout} disabled={logoutLoading}>
          {logoutLoading ? <span className="loading loading-spinner loading-xs" /> : <BiLogOut className="w-5 h-5" />}
        </button>
      </div>

      <div className="flex items-center gap-2 mb-2">
        <select
          className="select select-bordered select-sm w-28"
          value={searchType}
          onChange={(e) => setSearchType(e.target.value)}
        >
          <option value="chats">Chats</option>
          <option value="groups">Groups</option>
          <option value="messages">Messages</option>
        </select>
        <input
          type="text"
          className="input input-bordered input-sm flex-1"
          placeholder={`Search ${searchType}`}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {searchType === "messages" && searchQuery.trim() ? (
        <div className="mb-2 max-h-24 overflow-y-auto border border-base-300 rounded-md p-2">
          {matchedMessages.length > 0 ? (
            matchedMessages.map((msg) => (
              <p key={msg._id} className="text-xs text-base-content/80 truncate">
                {msg.message}
              </p>
            ))
          ) : (
            <p className="text-xs text-base-content/60">No message matches in current chat.</p>
          )}
        </div>
      ) : null}

      <div className="tabs tabs-boxed mb-2">
        {tabs.map((tab) => (
          <button
            key={tab}
            type="button"
            className={`tab tab-sm ${activeTab === tab ? "tab-active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      {activeTab === "Chats" && renderChatTab()}
      {activeTab === "Groups" && renderGroupsTab()}
      {activeTab === "Requests" && renderRequestsTab()}
      {activeTab === "Settings" && renderSettingsTab()}
    </div>
  );
};

export default Sidebar;
