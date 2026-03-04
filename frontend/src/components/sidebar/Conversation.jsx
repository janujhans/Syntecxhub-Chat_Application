import { useSocketContext } from "../../context/SocketContext";
import useConversation from "../../zustand/useConversation";

const Conversation = ({ conversation, lastIdx, emoji, prefs, onAction }) => {
  const { selectedConversation, setSelectedConversation } = useConversation();

  const isSelected = selectedConversation?._id === conversation._id;
  const { onlineUsers } = useSocketContext();
  const isOnline = onlineUsers.includes(conversation._id);

  return (
    <>
      <div
        className={`flex gap-2 items-center hover:bg-primary/20 rounded p-2 py-1 cursor-pointer
				${isSelected ? "bg-primary/30" : ""}
			`}
        onClick={() => setSelectedConversation(conversation)}
      >
        <div className={`avatar ${isOnline ? "online" : ""}`}>
          <div className="w-12 rounded-full">
            <img src={conversation.profilePic} alt="user avatar" />
          </div>
        </div>

        <div className="flex flex-col flex-1">
          <div className="flex gap-3 justify-between">
            <p className="font-bold text-base-content">{conversation.fullName}</p>
            <div className="flex items-center gap-1">
              {prefs?.pinned ? <span title="Pinned">📌</span> : null}
              {prefs?.muted ? <span title="Muted">🔕</span> : null}
              {conversation.unreadCount > 0 ? (
                <span className="badge badge-primary badge-sm">
                  {conversation.unreadCount}
                </span>
              ) : null}
              <span className="text-xl">{emoji}</span>
              <div className="dropdown dropdown-left">
                <div tabIndex={0} role="button" className="btn btn-ghost btn-xs px-1">
                  ⋮
                </div>
                <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-[1] w-40 p-2 shadow">
                  <li>
                    <button type="button" onClick={() => onAction?.("pin", conversation)}>
                      {prefs?.pinned ? "Unpin chat" : "Pin chat"}
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onAction?.("archive", conversation)}>
                      {prefs?.archived ? "Unarchive chat" : "Archive chat"}
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onAction?.("mute", conversation)}>
                      {prefs?.muted ? "Unmute notifications" : "Mute notifications"}
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onAction?.("block", conversation)}>
                      {prefs?.blocked ? "Unblock user" : "Block user"}
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => onAction?.("report", conversation)}>
                      Report user
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>

      {!lastIdx && <div className="divider my-0 py-0 h-1" />}
    </>
  );
};
export default Conversation;
