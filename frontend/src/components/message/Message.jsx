import { useEffect, useMemo, useRef, useState } from "react";
import { useAuthContext } from "../../context/AuthContext";
import { extractTime } from "../../utils/extractTime";
import useConversation from "../../zustand/useConversation";
import useMessageActions from "../../hooks/useMessageActions";

const Message = ({ message }) => {
  const { authUser } = useAuthContext();
  const { selectedConversation, setReplyingTo, setEditingMessage } = useConversation();
  const { deleteMessage, forwardMessage } = useMessageActions();
  const fromMe = message.senderId === authUser._id;
  const formattedTime = extractTime(message.createdAt);
  const chatClassName = fromMe ? "chat-end" : "chat-start";
  const profilePic = fromMe ? authUser.profilePic : selectedConversation?.profilePic;
  const bubbleBgColor = fromMe ? "my-message-bubble" : "";
  const isPrivateMessage = !selectedConversation?.isGroup;
  const shakeClass = message.shouldShake ? "shake" : "";
  const pendingClass = message.pending ? "opacity-70" : "";
  const normalizedFileType = (message.fileType || "").toLowerCase();
  const isVideoAttachment = normalizedFileType.startsWith("video/");
  const isImageAttachment = normalizedFileType.startsWith("image/");
  const audioRef = useRef(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [audioDuration, setAudioDuration] = useState(Number(message.audioDuration) || 0);

  const formattedAudioDuration = useMemo(() => {
    const seconds = Math.max(0, Math.floor(audioDuration || 0));
    const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
    const ss = String(seconds % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  }, [audioDuration]);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.playbackRate = playbackRate;
  }, [playbackRate]);

  useEffect(() => {
    const knownDuration = Number(message.audioDuration) || 0;
    if (knownDuration > 0) {
      setAudioDuration(knownDuration);
      return;
    }
    if (!message.audioUrl) return;

    const probeAudio = new Audio(message.audioUrl);
    const onLoadedMetadata = () => {
      if (Number.isFinite(probeAudio.duration)) {
        setAudioDuration(probeAudio.duration);
      }
    };
    probeAudio.addEventListener("loadedmetadata", onLoadedMetadata);
    return () => {
      probeAudio.removeEventListener("loadedmetadata", onLoadedMetadata);
    };
  }, [message.audioDuration, message.audioUrl]);

  const renderMessageStatus = () => {
    if (!fromMe || !isPrivateMessage) return null;
    const singleCheck = "\u2713";
    const doubleCheck = "\u2713\u2713";

    if (message.seenAt) {
      return <span className="text-blue-500">{doubleCheck} Seen</span>;
    }
    if (message.deliveredAt) {
      return <span>{doubleCheck} Delivered</span>;
    }
    return <span>{singleCheck} Sent</span>;
  };

  const handleForward = async () => {
    if (selectedConversation?.isGroup) {
      const targetGroupId = window.prompt("Forward to Group ID");
      if (!targetGroupId?.trim()) return;
      await forwardMessage(message._id, null, targetGroupId.trim());
      return;
    }
    const targetUserId = window.prompt("Forward to User ID");
    if (!targetUserId?.trim()) return;
    await forwardMessage(message._id, targetUserId.trim(), null);
  };

  return (
    <div className={`chat ${chatClassName}`}>
      <div className="chat-image avatar">
        <div className="w-10 rounded-full">
          <img alt="chat avatar" src={profilePic} />
        </div>
      </div>
      <div className={`chat-bubble ${bubbleBgColor} ${shakeClass} ${pendingClass} pb-2 space-y-1 max-w-[85%] md:max-w-[33%]`}>
        {message.deletedForEveryone ? (
          <p className="italic opacity-70">Message deleted</p>
        ) : (
          <>
            {message.replyTo ? (
              <div className="text-[11px] p-1 rounded bg-black/20 truncate">
                Reply: {message.replyTo.message || "Media message"}
              </div>
            ) : null}

            {message.message ? <p>{message.message}</p> : null}
            {message.image ? <img src={message.image} alt="sent" className="max-w-[72px] md:max-w-[80px] rounded" /> : null}
            {message.gifUrl ? <img src={message.gifUrl} alt="gif" className="max-w-[72px] md:max-w-[80px] rounded" /> : null}
            {message.fileUrl ? (
              <div className="space-y-1">
                {isImageAttachment ? (
                  <img src={message.fileUrl} alt={message.fileName || "attachment"} className="max-w-[72px] md:max-w-[80px] rounded" />
                ) : null}
                {isVideoAttachment ? (
                  <video src={message.fileUrl} controls className="max-w-[72px] md:max-w-[80px] rounded" />
                ) : null}
                <a
                  href={message.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline text-sm break-all block"
                >
                  {message.fileName || "Open attachment"}
                </a>
              </div>
            ) : null}
            {message.audioUrl ? (
              <div className="space-y-1">
                <audio ref={audioRef} controls src={message.audioUrl} className="w-[72px] md:w-[80px] h-8" />
                <div className="flex flex-col items-start gap-1 text-[10px]">
                  <span>{formattedAudioDuration}</span>
                  <label className="flex items-center gap-1">
                    <span>x</span>
                    <select
                      className="select select-bordered select-xs h-6 min-h-0"
                      value={String(playbackRate)}
                      onChange={(e) => setPlaybackRate(Number(e.target.value))}
                    >
                      <option value="1">1x</option>
                      <option value="1.5">1.5x</option>
                      <option value="2">2x</option>
                    </select>
                  </label>
                </div>
              </div>
            ) : null}

            {message.edited ? <span className="text-[10px] opacity-70">(edited)</span> : null}
          </>
        )}
      </div>

      <div className="chat-footer opacity-50 text-xs flex gap-1 items-center">
        {formattedTime}
        {message.pending ? <span>Sending...</span> : null}
        {renderMessageStatus()}
        <div className="dropdown dropdown-top">
          <div tabIndex={0} role="button" className="btn btn-ghost btn-xs px-1">
            ⋮
          </div>
          <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box z-[1] w-40 p-2 shadow">
            <li>
              <button type="button" onClick={() => setReplyingTo(message)}>
                Reply
              </button>
            </li>
            <li>
              <button type="button" onClick={handleForward}>
                Forward
              </button>
            </li>
            {fromMe ? (
              <li>
                <button type="button" onClick={() => setEditingMessage(message)}>
                  Edit
                </button>
              </li>
            ) : null}
            <li>
              <button type="button" onClick={() => deleteMessage(message._id, "me")}>
                Delete for me
              </button>
            </li>
            {fromMe ? (
              <li>
                <button type="button" onClick={() => deleteMessage(message._id, "everyone")}>
                  Delete for everyone
                </button>
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Message;
