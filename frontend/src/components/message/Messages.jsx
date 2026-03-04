import { useEffect, useRef } from "react";
import useGetMessages from "../../hooks/useGetMessages";
import MessageSkeleton from "../skeletons/MessageSkeleton.jsx";
import Message from "./Message";
import useListenMessages from "../../hooks/useListenMessages.js";
import { useAuthContext } from "../../context/AuthContext";

const Messages = () => {
  const { messages, loading, loadingMore, hasMore, loadMoreMessages } = useGetMessages();
  useListenMessages();
  const { authUser } = useAuthContext();
  const containerRef = useRef(null);
  const lastMessageRef = useRef(null);
  const prevLengthRef = useRef(0);

  useEffect(() => {
    const previousLength = prevLengthRef.current;
    const listContainer = containerRef.current;
    if (!listContainer) return;

    const isInitialLoad = previousLength === 0 && messages.length > 0;
    const appendedNewMessage = messages.length > previousLength;
    const newestMessage = messages[messages.length - 1];
    const fromMe = newestMessage?.senderId === authUser?._id;
    const optimisticPending = Boolean(newestMessage?.pending);
    const nearBottom =
      listContainer.scrollHeight - (listContainer.scrollTop + listContainer.clientHeight) < 140;

    if (isInitialLoad || (appendedNewMessage && (nearBottom || fromMe || optimisticPending))) {
      lastMessageRef.current?.scrollIntoView({ behavior: "smooth" });
    }

    prevLengthRef.current = messages.length;
  }, [messages, authUser?._id]);

  const handleScroll = () => {
    const listContainer = containerRef.current;
    if (!listContainer) return;
    if (listContainer.scrollTop < 40 && hasMore && !loadingMore) {
      const previousHeight = listContainer.scrollHeight;
      loadMoreMessages().then(() => {
        requestAnimationFrame(() => {
          const newHeight = listContainer.scrollHeight;
          listContainer.scrollTop = newHeight - previousHeight + listContainer.scrollTop;
        });
      });
    }
  };

  return (
    <div ref={containerRef} onScroll={handleScroll} className="px-4 flex-1 overflow-auto chat-area-bg">
      {loadingMore ? <MessageSkeleton /> : null}

      {!loading &&
        messages.length > 0 &&
        messages.map((message, idx) => (
          <div key={message._id} ref={idx === messages.length - 1 ? lastMessageRef : null} className="fade-in">
            <Message message={message} />
          </div>
        ))}

      {loading && [...Array(3)].map((_, idx) => <MessageSkeleton key={idx} />)}
      {!loading && messages.length === 0 && (
        <p className="text-center">Send a message to start the conversation</p>
      )}
    </div>
  );
};
export default Messages;
