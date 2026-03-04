import { useState } from "react";
import useConversation from "../zustand/useConversation";
import toast from "react-hot-toast";
import fetchWithRefresh from "../utils/FetchWithRefresh";
import { getChatPrefs } from "../utils/chatPrefs";
import { useAuthContext } from "../context/AuthContext";

const useSendMessage = () => {
	const [loading, setLoading] = useState(false);
	const { setMessages, selectedConversation } = useConversation();
  const { authUser } = useAuthContext();

	const sendMessage = async (payload) => {
		setLoading(true);
    const requestBody = typeof payload === "string" ? { message: payload } : payload;
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const optimisticMessage = {
      _id: tempId,
      senderId: authUser?._id,
      receiverId: selectedConversation?.isGroup ? undefined : selectedConversation?._id,
      chatType: selectedConversation?.isGroup ? "group" : "private",
      groupId: selectedConversation?.isGroup ? selectedConversation?.groupId : null,
      message: requestBody.message || "",
      image: requestBody.image || "",
      fileUrl: requestBody.fileData || "",
      fileName: requestBody.fileName || "",
      fileType: requestBody.fileType || "",
      gifUrl: requestBody.gifUrl || "",
      audioUrl: requestBody.audioPreviewUrl || "",
      audioDuration: Number(requestBody.audioDuration) || 0,
      replyTo: null,
      createdAt: new Date().toISOString(),
      pending: true,
    };

    setMessages((prevMessages) => [...prevMessages, optimisticMessage]);

		try {
      if (!selectedConversation?.isGroup) {
        const prefs = getChatPrefs()[selectedConversation?._id] || {};
        if (prefs.blocked) {
          throw new Error("You blocked this user. Unblock to send messages.");
        }
      }
      const endpoint = selectedConversation?.isGroup
        ? `/messages/group/send/${selectedConversation.groupId}`
        : `/messages/send/${selectedConversation._id}`;
      const res = await fetchWithRefresh(endpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestBody),
            });

			const data = await res.json();
			if (!res.ok || data.error) throw new Error(data.error || "Failed to send message");

			setMessages((prevMessages) =>
        prevMessages.map((message) => (message._id === tempId ? data : message))
      );
      return { ok: true, data };
		} catch (error) {
      setMessages((prevMessages) => prevMessages.filter((message) => message._id !== tempId));
			toast.error(error.message);
      return { ok: false, error };
		} finally {
			setLoading(false);
		}
	}; 

	return { sendMessage, loading };
};
export default useSendMessage;
