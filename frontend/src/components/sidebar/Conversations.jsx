import useGetConversations from "../../hooks/useGetConversations";
import { getRandomEmoji } from "../../utils/emojis";
import Conversation from "./Conversation";
import { useEffect } from "react";
import { useSocketContext } from "../../context/SocketContext";
import { useAuthContext } from "../../context/AuthContext";
import useConversation from "../../zustand/useConversation";

const Conversations = () => {
	const { loading, conversations, setConversations } = useGetConversations();
  const { socket } = useSocketContext();
  const { authUser } = useAuthContext();
  const { selectedConversation } = useConversation();

  useEffect(() => {
    const onUnreadCountUpdated = ({ fromUserId, count }) => {
      setConversations((prevConversations) =>
        prevConversations.map((conversation) =>
          conversation._id === fromUserId
            ? { ...conversation, unreadCount: count }
            : conversation
        )
      );
    };

    socket?.on("unreadCountUpdated", onUnreadCountUpdated);
    return () => socket?.off("unreadCountUpdated", onUnreadCountUpdated);
  }, [socket, setConversations, authUser?._id]);

  useEffect(() => {
    if (!selectedConversation || selectedConversation.isGroup) return;
    setConversations((prevConversations) =>
      prevConversations.map((conversation) =>
        conversation._id === selectedConversation._id
          ? { ...conversation, unreadCount: 0 }
          : conversation
      )
    );
  }, [selectedConversation, setConversations]);

	return (
		<div className='py-2 flex flex-col overflow-auto'>
			{conversations.map((conversation, idx) => (
				<Conversation
					key={conversation._id}
					conversation={conversation}
					emoji={getRandomEmoji()}
					lastIdx={idx === conversations.length - 1}
				/>
			))}

			{loading ? <span className='loading loading-spinner mx-auto'></span> : null}
		</div>
	);
};
export default Conversations;
