import { useState } from "react";
import toast from "react-hot-toast";
import fetchWithRefresh from "../utils/FetchWithRefresh";
import useConversation from "../zustand/useConversation";

const useMessageActions = () => {
  const [loading, setLoading] = useState(false);
  const { setMessages } = useConversation();

  const editMessage = async (messageId, messageText) => {
    setLoading(true);
    try {
      const res = await fetchWithRefresh(`/messages/${messageId}`, {
        method: "PATCH",
        body: JSON.stringify({ message: messageText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to edit message");

      setMessages((prev) =>
        prev.map((msg) => (msg._id === messageId ? { ...msg, ...data } : msg))
      );
      toast.success("Message edited");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const deleteMessage = async (messageId, mode = "me") => {
    setLoading(true);
    try {
      const res = await fetchWithRefresh(`/messages/${messageId}?mode=${mode}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete message");

      if (mode === "everyone") {
        setMessages((prev) =>
          prev.map((msg) =>
            msg._id === messageId
              ? {
                  ...msg,
                  message: "",
                  image: "",
                  fileUrl: "",
                  fileName: "",
                  gifUrl: "",
                  deletedForEveryone: true,
                }
              : msg
          )
        );
      } else {
        setMessages((prev) => prev.filter((msg) => msg._id !== messageId));
      }
      toast.success(mode === "everyone" ? "Deleted for everyone" : "Deleted for you");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const forwardMessage = async (messageId, targetUserId, targetGroupId) => {
    setLoading(true);
    try {
      const res = await fetchWithRefresh(`/messages/forward/${messageId}`, {
        method: "POST",
        body: JSON.stringify({ targetUserId, targetGroupId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to forward message");
      toast.success("Message forwarded");
      return data;
    } catch (error) {
      toast.error(error.message);
      return null;
    } finally {
      setLoading(false);
    }
  };

  return { loading, editMessage, deleteMessage, forwardMessage };
};

export default useMessageActions;
