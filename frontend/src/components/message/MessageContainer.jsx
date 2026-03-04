import { useEffect, useRef, useState } from "react";
import useConversation from "../../zustand/useConversation";
import MessageInput from "./MessageInput";
import Messages from "./Messages";
import { TiMessages } from "react-icons/ti";
import { useAuthContext } from "../../context/AuthContext";
import { useSocketContext } from "../../context/SocketContext";
import { BsThreeDotsVertical } from "react-icons/bs";
import { FiMenu } from "react-icons/fi";
import toast from "react-hot-toast";
import { useAppearance } from "../../context/AppearanceContext";

const CHAT_WALLPAPER_OPTIONS = [
  { label: "Sky Lines", url: "https://images.unsplash.com/photo-1469474968028-56623f02e42e?auto=format&fit=crop&w=1400&q=80" },
  { label: "Blue Waves", url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1400&q=80" },
  { label: "Sunset Glow", url: "https://images.unsplash.com/photo-1493244040629-496f6d136cc3?auto=format&fit=crop&w=1400&q=80" },
  { label: "Night City", url: "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1400&q=80" },
  { label: "Forest Mist", url: "https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1400&q=80" },
  { label: "Calm Lake", url: "https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1400&q=80" },
  { label: "Mountains", url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1400&q=80" },
];

const MessageContainer = ({ mobilePanelsOpen, onOpenMobilePanels }) => {
  const { selectedConversation, setSelectedConversation } = useConversation();
  const { authUser } = useAuthContext();
  const { socket, onlineUsers } = useSocketContext();
  const { savePrefs } = useAppearance();
  const previousConversationRef = useRef(null);
  const [typingText, setTypingText] = useState("");
  const typingTimeoutRef = useRef(null);

  const handleWallpaperSelect = async (wallpaper) => {
    try {
      await savePrefs({ wallpaperUrl: wallpaper.url });
      toast.success(`Wallpaper updated: ${wallpaper.label}`);
    } catch (error) {
      toast.error(error?.message || "Failed to update wallpaper");
    }
  };

  useEffect(() => {
    const previousConversation = previousConversationRef.current;
    if (socket && authUser?._id && previousConversation) {
      if (previousConversation.isGroup) {
        socket.emit("leaveGroupRoom", { groupId: previousConversation.groupId });
      } else {
        socket.emit("leavePrivateRoom", {
          userA: authUser._id,
          userB: previousConversation._id,
        });
      }
    }

    if (socket && authUser?._id && selectedConversation) {
      if (selectedConversation.isGroup) {
        socket.emit("joinGroupRoom", { groupId: selectedConversation.groupId });
      } else {
        socket.emit("joinPrivateRoom", {
          userA: authUser._id,
          userB: selectedConversation._id,
        });
      }
    }

    previousConversationRef.current = selectedConversation;
  }, [selectedConversation, socket, authUser?._id]);

  useEffect(() => {
    const clearTyping = () => {
      setTypingText("");
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };

    const setTypingWithTimeout = (text) => {
      setTypingText(text);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      typingTimeoutRef.current = setTimeout(() => setTypingText(""), 2200);
    };

    const onTypingPrivate = ({ fromUserId, fromUserName }) => {
      if (
        !selectedConversation?.isGroup &&
        selectedConversation?._id === fromUserId &&
        fromUserId !== authUser?._id
      ) {
        setTypingWithTimeout(`${fromUserName || "User"} is typing...`);
      }
    };

    const onStopTypingPrivate = ({ fromUserId }) => {
      if (!selectedConversation?.isGroup && selectedConversation?._id === fromUserId) {
        clearTyping();
      }
    };

    const onTypingGroup = ({ groupId, fromUserId, fromUserName }) => {
      if (
        selectedConversation?.isGroup &&
        selectedConversation.groupId === groupId &&
        fromUserId !== authUser?._id
      ) {
        setTypingWithTimeout(`${fromUserName || "User"} is typing...`);
      }
    };

    const onStopTypingGroup = ({ groupId }) => {
      if (selectedConversation?.isGroup && selectedConversation.groupId === groupId) {
        clearTyping();
      }
    };

    socket?.on("typingPrivate", onTypingPrivate);
    socket?.on("stopTypingPrivate", onStopTypingPrivate);
    socket?.on("typingGroup", onTypingGroup);
    socket?.on("stopTypingGroup", onStopTypingGroup);

    return () => {
      socket?.off("typingPrivate", onTypingPrivate);
      socket?.off("stopTypingPrivate", onStopTypingPrivate);
      socket?.off("typingGroup", onTypingGroup);
      socket?.off("stopTypingGroup", onStopTypingGroup);
      clearTyping();
    };
  }, [socket, selectedConversation, authUser?._id]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (socket && authUser?._id && previousConversationRef.current) {
        const previousConversation = previousConversationRef.current;
        if (previousConversation.isGroup) {
          socket.emit("leaveGroupRoom", { groupId: previousConversation.groupId });
        } else {
          socket.emit("leavePrivateRoom", {
            userA: authUser._id,
            userB: previousConversation._id,
          });
        }
      }
      setSelectedConversation(null);
    };
  }, [setSelectedConversation, socket, authUser?._id]);

  return (
    <div className={`flex-1 min-h-0 flex-col ${mobilePanelsOpen ? "hidden md:flex" : "flex"}`}>
      {!selectedConversation ? (
        <NoChatSelected />
      ) : (
        <>
          <div className="bg-base-300 px-4 py-3 border-b border-base-300">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  className="md:hidden btn btn-sm btn-ghost btn-square"
                  onClick={onOpenMobilePanels}
                >
                  <FiMenu />
                </button>
                <div
                  className={`avatar ${
                    !selectedConversation?.isGroup && onlineUsers.includes(selectedConversation?._id)
                      ? "online"
                      : ""
                  }`}
                >
                  <div className="w-10 rounded-full">
                    <img
                      src={
                        selectedConversation?.profilePic ||
                        "https://ui-avatars.com/api/?name=User&background=0f172a&color=fff"
                      }
                      alt={selectedConversation.fullName}
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="font-semibold truncate">{selectedConversation.fullName}</p>
                  {selectedConversation?.isGroup ? (
                    <p className="text-xs text-base-content/70 truncate">
                      {selectedConversation?.description || "Group conversation"}
                    </p>
                  ) : (
                    <p className="text-xs text-base-content/70 truncate">
                      {onlineUsers.includes(selectedConversation?._id)
                        ? "Online"
                        : selectedConversation?.lastSeenAt
                        ? `Last seen ${new Date(selectedConversation.lastSeenAt).toLocaleString()}`
                        : "Offline"}
                    </p>
                  )}
                </div>
              </div>

              <div className="dropdown dropdown-end">
                <button type="button" className="btn btn-md md:btn-sm btn-ghost btn-square min-h-11">
                  <BsThreeDotsVertical />
                </button>
                <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-[1] w-64 p-2 shadow">
                  <li>
                    <button type="button" onClick={() => toast.success("Profile option opened")}>
                      View profile
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => toast.success("Clear chat can be added here")}>
                      Clear chat
                    </button>
                  </li>
                  <li className="menu-title mt-1 px-3">
                    <span>Select chat wallpaper</span>
                  </li>
                  {CHAT_WALLPAPER_OPTIONS.map((wallpaper) => (
                    <li key={wallpaper.label}>
                      <button type="button" onClick={() => handleWallpaperSelect(wallpaper)}>
                        {wallpaper.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            {typingText ? (
              <p className="text-xs text-primary mt-1">{typingText}</p>
            ) : null}
          </div>
          <Messages />
          <MessageInput />
        </>
      )}
    </div>
  );
};

export default MessageContainer;

const NoChatSelected = () => {
  const { authUser } = useAuthContext();
  return (
    <div className="flex items-center justify-center w-full h-full">
      <div className="px-4 text-center sm:text-lg md:text-xl text-base-content font-semibold flex flex-col items-center gap-2">
        <p>Welcome {authUser.fullName}</p>
        <p>Select a chat to start messaging</p>
        <TiMessages className="text-3xl md:text-6xl text-center" />
      </div>
    </div>
  );
};
