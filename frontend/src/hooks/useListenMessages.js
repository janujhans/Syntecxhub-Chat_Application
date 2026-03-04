import { useEffect } from "react";
import toast from "react-hot-toast";
import { useSocketContext } from "../context/SocketContext";
import useConversation from "../zustand/useConversation";
import notificationSound from "../assets/sounds/notification.mp3";
import { useAuthContext } from "../context/AuthContext";
import fetchWithRefresh from "../utils/FetchWithRefresh";
import { getChatPrefs } from "../utils/chatPrefs";

const useListenMessages = () => {
  const { socket } = useSocketContext();
  const { setMessages, selectedConversation } = useConversation();
  const { authUser } = useAuthContext();

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    const playSound = () => {
      const sound = new Audio(notificationSound);
      sound.play();
    };

    const showBrowserNotification = (title, body) => {
      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (Notification.permission === "granted") {
        new Notification(title, { body });
      }
    };

    const markDelivered = async (messageId) => {
      try {
        await fetchWithRefresh(`/messages/delivered/${messageId}`, {
          method: "PATCH",
        });
      } catch (error) {
        console.error("Failed to mark delivered:", error.message);
      }
    };

    const onNewMessage = (newMessage) => {
      newMessage.shouldShake = true;
      const isCurrentPrivateChat =
        !selectedConversation?.isGroup && selectedConversation?._id === newMessage.senderId;
      const senderPrefs = getChatPrefs()[newMessage.senderId] || {};
      if (senderPrefs.blocked) return;

      if (newMessage.senderId === authUser?._id) {
        return;
      }

      if (newMessage.senderId !== authUser?._id && !senderPrefs.muted) {
        playSound();
      }

      if (isCurrentPrivateChat) {
        setMessages((prevMessages) => [...prevMessages, newMessage]);
        if (newMessage._id) {
          markDelivered(newMessage._id);
        }
      } else {
        if (!senderPrefs.muted) {
          toast(`New message from ${newMessage.senderName || "User"}`);
          showBrowserNotification("New Message", `${newMessage.senderName || "User"}: ${newMessage.message}`);
        }
      }
    };

    const onNewGroupMessage = (newGroupMessage) => {
      newGroupMessage.shouldShake = true;
      const isCurrentGroup =
        selectedConversation?.isGroup &&
        selectedConversation.groupId === newGroupMessage.groupId;
      const groupPrefs = getChatPrefs()[`group-${newGroupMessage.groupId}`] || {};
      if (groupPrefs.archived) return;

      if (newGroupMessage.senderId !== authUser?._id && !groupPrefs.muted) {
        playSound();
      }

      if (isCurrentGroup) {
        if (newGroupMessage.senderId === authUser?._id) {
          return;
        }
        setMessages((prevMessages) => [...prevMessages, newGroupMessage]);
      } else if (newGroupMessage.senderId !== authUser?._id) {
        if (!groupPrefs.muted) {
          toast(`New group message in ${newGroupMessage.groupName || "group"}`);
          showBrowserNotification(
            "New Group Message",
            `${newGroupMessage.senderName || "User"}: ${newGroupMessage.message}`
          );
        }
      }
    };

    const onMessageStatusUpdated = ({ messageId, deliveredAt, seenAt }) => {
      setMessages((prevMessages) =>
        prevMessages.map((message) =>
          message._id === messageId
            ? {
                ...message,
                deliveredAt: deliveredAt || message.deliveredAt,
                seenAt: seenAt || message.seenAt,
              }
            : message
        )
      );
    };

    const onMessageSeenBulk = ({ messageIds, deliveredAt, seenAt }) => {
      const seenIdSet = new Set(messageIds || []);
      setMessages((prevMessages) =>
        prevMessages.map((message) =>
          seenIdSet.has(message._id)
            ? {
                ...message,
                deliveredAt: deliveredAt || message.deliveredAt,
                seenAt: seenAt || message.seenAt,
              }
            : message
        )
      );
    };

    const onMessageUpdated = (updatedMessage) => {
      setMessages((prevMessages) =>
        prevMessages.map((msg) => (msg._id === updatedMessage._id ? { ...msg, ...updatedMessage } : msg))
      );
    };

    const onMessageDeletedForEveryone = ({ messageId }) => {
      setMessages((prevMessages) =>
        prevMessages.map((msg) =>
          msg._id === messageId
            ? {
                ...msg,
                message: "",
                image: "",
                fileUrl: "",
                fileName: "",
                gifUrl: "",
                audioUrl: "",
                deletedForEveryone: true,
              }
            : msg
        )
      );
    };

    const onMessageDeletedForMe = ({ messageId }) => {
      setMessages((prevMessages) => prevMessages.filter((msg) => msg._id !== messageId));
    };

    socket?.on("newMessage", onNewMessage);
    socket?.on("newGroupMessage", onNewGroupMessage);
    socket?.on("messageStatusUpdated", onMessageStatusUpdated);
    socket?.on("messageSeenBulk", onMessageSeenBulk);
    socket?.on("messageUpdated", onMessageUpdated);
    socket?.on("messageDeletedForEveryone", onMessageDeletedForEveryone);
    socket?.on("messageDeletedForMe", onMessageDeletedForMe);

    return () => {
      socket?.off("newMessage", onNewMessage);
      socket?.off("newGroupMessage", onNewGroupMessage);
      socket?.off("messageStatusUpdated", onMessageStatusUpdated);
      socket?.off("messageSeenBulk", onMessageSeenBulk);
      socket?.off("messageUpdated", onMessageUpdated);
      socket?.off("messageDeletedForEveryone", onMessageDeletedForEveryone);
      socket?.off("messageDeletedForMe", onMessageDeletedForMe);
    };
  }, [socket, setMessages, selectedConversation, authUser?._id]);
};

export default useListenMessages;
