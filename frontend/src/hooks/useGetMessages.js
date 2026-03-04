import { useEffect, useState } from "react";
import useConversation from "../zustand/useConversation";
import toast from "react-hot-toast";
import fetchWithRefresh from "../utils/FetchWithRefresh";

const useGetMessages = () => {
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const { messages, setMessages, selectedConversation } = useConversation();

  const buildEndpoint = (before = null) => {
    const base = selectedConversation?.isGroup
      ? `/messages/group/${selectedConversation.groupId}`
      : `/messages/${selectedConversation._id}`;
    const params = new URLSearchParams({ limit: "25" });
    if (before) params.set("before", before);
    return `${base}?${params.toString()}`;
  };

  const getInitialMessages = async () => {
    setLoading(true);
    try {
      const res = await fetchWithRefresh(buildEndpoint());
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Failed to fetch messages");
      setMessages(data.messages || []);
      setHasMore(Boolean(data.hasMore));
      setNextCursor(data.nextCursor || null);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadMoreMessages = async () => {
    if (!hasMore || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await fetchWithRefresh(buildEndpoint(nextCursor));
      const data = await res.json();
      if (!res.ok || data.error) throw new Error(data.error || "Failed to fetch older messages");

      const olderMessages = data.messages || [];
      setMessages((prevMessages) => [...olderMessages, ...prevMessages]);
      setHasMore(Boolean(data.hasMore));
      setNextCursor(data.nextCursor || null);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    if (selectedConversation?._id) getInitialMessages();
  }, [selectedConversation?._id, selectedConversation?.groupId]);

  return { messages, loading, loadingMore, hasMore, loadMoreMessages };
};
export default useGetMessages;
