import { useEffect, useRef, useState } from "react";
import {
  BsEmojiSmile,
  BsMicFill,
  BsPaperclip,
  BsPauseFill,
  BsPlayFill,
  BsSend,
  BsStopFill,
} from "react-icons/bs";
import toast from "react-hot-toast";
import useSendMessage from "../../hooks/useSendMessage";
import useConversation from "../../zustand/useConversation";
import { useSocketContext } from "../../context/SocketContext";
import { useAuthContext } from "../../context/AuthContext";
import useMessageActions from "../../hooks/useMessageActions";
import {
  applySkinTone,
  basePickerEmojis,
  getFrequentEmojis,
  skinTones,
  SKIN_TONE_KEY,
  trackEmojiUsage,
} from "../../utils/emojis";

const MessageInput = () => {
  const ENTER_TO_SEND_KEY = "chat-enter-to-send";
  const [message, setMessage] = useState("");
  const [image, setImage] = useState("");
  const [fileData, setFileData] = useState("");
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("");
  const [gifUrl, setGifUrl] = useState("");
  const [audioData, setAudioData] = useState("");
  const [audioType, setAudioType] = useState("");
  const [audioPreviewUrl, setAudioPreviewUrl] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [transcript, setTranscript] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedSkinTone, setSelectedSkinTone] = useState(
    () => localStorage.getItem(SKIN_TONE_KEY) || ""
  );
  const [frequentEmojis, setFrequentEmojis] = useState(() => getFrequentEmojis());
  const [enterToSend, setEnterToSend] = useState(
    () => localStorage.getItem(ENTER_TO_SEND_KEY) !== "false"
  );
  const { loading, sendMessage } = useSendMessage();
  const { loading: actionLoading, editMessage } = useMessageActions();
  const { selectedConversation, replyingTo, setReplyingTo, editingMessage, setEditingMessage } =
    useConversation();
  const { socket } = useSocketContext();
  const { authUser } = useAuthContext();
  const typingTimeoutRef = useRef(null);
  const attachmentInputRef = useRef(null);
  const pickerRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const mediaStreamRef = useRef(null);
  const recordingTimerRef = useRef(null);
  const speechRecognitionRef = useRef(null);
  const recordingSecondsRef = useRef(0);

  useEffect(() => {
    if (editingMessage) {
      setMessage(editingMessage.message || "");
      setImage(editingMessage.image || "");
      setGifUrl(editingMessage.gifUrl || "");
      setFileData("");
      setFileName(editingMessage.fileName || "");
      setFileType(editingMessage.fileType || "");
    } else {
      setMessage("");
    }
  }, [editingMessage]);

  useEffect(() => {
    recordingSecondsRef.current = recordingSeconds;
  }, [recordingSeconds]);

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (speechRecognitionRef.current) {
        speechRecognitionRef.current.stop();
      }
      if (audioPreviewUrl) {
        URL.revokeObjectURL(audioPreviewUrl);
      }
    };
  }, [audioPreviewUrl]);

  useEffect(() => {
    const onClickOutside = (event) => {
      if (!pickerRef.current?.contains(event.target)) {
        setShowEmojiPicker(false);
      }
    };
    if (showEmojiPicker) {
      document.addEventListener("mousedown", onClickOutside);
    }
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [showEmojiPicker]);

  const resetComposer = () => {
    setMessage("");
    setImage("");
    setFileData("");
    setFileName("");
    setFileType("");
    setGifUrl("");
    setAudioData("");
    setAudioType("");
    setAudioDuration(0);
    setTranscript("");
    if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
    setAudioPreviewUrl("");
    setIsRecording(false);
    setIsRecordingPaused(false);
    setRecordingSeconds(0);
    setReplyingTo(null);
    setEditingMessage(null);
  };

  const readFileAsBase64 = (file, callback) => {
    const reader = new FileReader();
    reader.onloadend = () => callback(reader.result);
    reader.readAsDataURL(file);
  };

  const formatDuration = (totalSeconds) => {
    const safeSeconds = Math.max(0, Math.floor(totalSeconds || 0));
    const mm = String(Math.floor(safeSeconds / 60)).padStart(2, "0");
    const ss = String(safeSeconds % 60).padStart(2, "0");
    return `${mm}:${ss}`;
  };

  const emitTyping = () => {
    if (!socket || !selectedConversation || !authUser?._id) return;
    if (selectedConversation.isGroup) {
      socket.emit("typingGroup", {
        groupId: selectedConversation.groupId,
        fromUserId: authUser._id,
        fromUserName: authUser.fullName,
      });
      return;
    }

    socket.emit("typingPrivate", {
      userA: authUser._id,
      userB: selectedConversation._id,
      fromUserId: authUser._id,
      fromUserName: authUser.fullName,
    });
  };

  const emitStopTyping = () => {
    if (!socket || !selectedConversation || !authUser?._id) return;
    if (selectedConversation.isGroup) {
      socket.emit("stopTypingGroup", {
        groupId: selectedConversation.groupId,
        fromUserId: authUser._id,
      });
      return;
    }

    socket.emit("stopTypingPrivate", {
      userA: authUser._id,
      userB: selectedConversation._id,
      fromUserId: authUser._id,
    });
  };

  const handleInputChange = (value) => {
    setMessage(value);
    if (!value?.trim()) {
      emitStopTyping();
      return;
    }

    emitTyping();
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => emitStopTyping(), 1500);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const finalMessage = message.trim() || transcript.trim();
    const hasContent = finalMessage || image || fileData || fileName || gifUrl || audioData;
    if (!hasContent) return;

    if (editingMessage) {
      await editMessage(editingMessage._id, message.trim());
      resetComposer();
      emitStopTyping();
      return;
    }

    const response = await sendMessage({
      message: finalMessage,
      image,
      fileData,
      fileName,
      fileType,
      gifUrl: gifUrl.trim(),
      audioData,
      audioType,
      audioDuration,
      audioPreviewUrl,
      replyTo: replyingTo?._id || null,
    });
    if (response?.ok) {
      resetComposer();
      emitStopTyping();
    }
  };

  const handleEmojiSelect = (emoji) => {
    const finalEmoji = applySkinTone(emoji, selectedSkinTone);
    setMessage((prev) => `${prev}${prev ? " " : ""}${finalEmoji}`);
    trackEmojiUsage(finalEmoji);
    setFrequentEmojis(getFrequentEmojis());
  };

  const handleSkinToneChange = (event) => {
    const nextTone = event.target.value;
    setSelectedSkinTone(nextTone);
    localStorage.setItem(SKIN_TONE_KEY, nextTone);
  };

  const handleAttachmentSelect = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = [
      "image/",
      "video/",
      "application/pdf",
      "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-powerpoint",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/zip",
      "application/x-zip-compressed",
      "application/x-rar-compressed",
      "application/x-7z-compressed",
      "text/plain",
    ];
    const isAllowed = allowedTypes.some((type) =>
      type.endsWith("/") ? file.type.startsWith(type) : file.type === type
    );
    if (!isAllowed) {
      toast.error("Unsupported file. Use image, video, PDF, docs, or ZIP.");
      return;
    }

    const maxSizeInBytes = 20 * 1024 * 1024;
    if (file.size > maxSizeInBytes) {
      toast.error("Attachment exceeds 20MB limit");
      return;
    }

    setFileName(file.name);
    setFileType(file.type || "");
    readFileAsBase64(file, (data) => {
      setFileData(data);
      setImage("");
    });
  };

  const hasContent = Boolean(message.trim() || transcript.trim() || image || fileData || fileName || gifUrl);
  const hasVoiceNote = Boolean(audioData);

  const handleEnterKey = (event) => {
    if (event.key === "Enter" && !event.shiftKey && !enterToSend) {
      event.preventDefault();
    }
  };

  const handleToggleEnterToSend = () => {
    const next = !enterToSend;
    setEnterToSend(next);
    localStorage.setItem(ENTER_TO_SEND_KEY, String(next));
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      setAudioData("");
      setAudioType("");
      if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
      setAudioPreviewUrl("");
      setAudioDuration(0);
      setRecordingSeconds(0);
      setTranscript("");

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const type = recorder.mimeType || "audio/webm";
        const audioBlob = new Blob(audioChunksRef.current, { type });
        const objectUrl = URL.createObjectURL(audioBlob);
        if (audioPreviewUrl) URL.revokeObjectURL(audioPreviewUrl);
        setAudioPreviewUrl(objectUrl);
        setAudioType(type);
        setAudioDuration(recordingSecondsRef.current);

        const reader = new FileReader();
        reader.onloadend = () => {
          setAudioData(reader.result);
        };
        reader.readAsDataURL(audioBlob);

        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        if (recordingTimerRef.current) {
          clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        if (speechRecognitionRef.current) {
          speechRecognitionRef.current.stop();
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setIsRecordingPaused(false);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = "en-US";
        recognition.onresult = (event) => {
          let fullTranscript = "";
          for (let i = 0; i < event.results.length; i += 1) {
            fullTranscript += `${event.results[i][0].transcript} `;
          }
          setTranscript(fullTranscript.trim());
        };
        recognition.onerror = () => {};
        recognition.onend = () => {};
        speechRecognitionRef.current = recognition;
        try {
          recognition.start();
        } catch {
          // Ignore recognition start errors.
        }
      }
    } catch {
      toast.error("Microphone access denied or unavailable");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (speechRecognitionRef.current) {
      speechRecognitionRef.current.stop();
    }
    setIsRecording(false);
    setIsRecordingPaused(false);
  };

  const pauseOrResumeRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === "recording") {
      recorder.pause();
      setIsRecordingPaused(true);
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      if (speechRecognitionRef.current) {
        speechRecognitionRef.current.stop();
      }
      return;
    }

    if (recorder.state === "paused") {
      recorder.resume();
      setIsRecordingPaused(false);
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
      if (speechRecognitionRef.current) {
        try {
          speechRecognitionRef.current.start();
        } catch {
          // Ignore restart errors.
        }
      }
    }
  };

  return (
    <form className="px-4 my-3" onSubmit={handleSubmit}>
      {replyingTo ? (
        <div className="mb-2 text-xs bg-base-300 rounded p-2 flex justify-between items-center">
          <span className="truncate">Replying: {replyingTo.message || "Media message"}</span>
          <button type="button" className="btn btn-xs" onClick={() => setReplyingTo(null)}>
            Cancel
          </button>
        </div>
      ) : null}

      {editingMessage ? (
        <div className="mb-2 text-xs bg-warning/30 rounded p-2 flex justify-between items-center">
          <span className="truncate">Editing message</span>
          <button type="button" className="btn btn-xs" onClick={() => setEditingMessage(null)}>
            Cancel
          </button>
        </div>
      ) : null}

      {image ? <img src={image} alt="preview" className="w-20 h-20 object-cover rounded mb-2" /> : null}
      {fileName ? (
        <p className="text-xs mb-2 truncate">
          Attached: {fileName}
          {fileType ? ` (${fileType})` : ""}
        </p>
      ) : null}
      {gifUrl ? <p className="text-xs mb-2 truncate">GIF: {gifUrl}</p> : null}
      {isRecording ? (
        <p className="text-xs mb-2 text-error">
          {isRecordingPaused ? "Recording paused" : "Recording voice message..."} ({formatDuration(recordingSeconds)})
        </p>
      ) : null}
      {transcript ? <p className="text-xs mb-2 text-base-content/70">Transcript: {transcript}</p> : null}
      {hasVoiceNote ? (
        <div className="mb-2">
          <p className="text-xs mb-1">Voice message ready ({formatDuration(audioDuration)})</p>
          <audio controls src={audioPreviewUrl} className="w-1/3 min-w-[110px] h-8" />
        </div>
      ) : null}
      <div className="mb-2 flex justify-end">
        <button type="button" className="btn btn-ghost btn-xs" onClick={handleToggleEnterToSend}>
          Enter to send: {enterToSend ? "On" : "Off"}
        </button>
      </div>

      <div className="w-full relative flex items-center gap-2">
        {showEmojiPicker ? (
          <div
            ref={pickerRef}
            className="absolute bottom-12 left-0 z-30 w-72 bg-base-100 border border-base-300 rounded-lg p-3 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold">Emojis</span>
              <select
                className="select select-bordered select-xs"
                value={selectedSkinTone}
                onChange={handleSkinToneChange}
              >
                {skinTones.map((tone) => (
                  <option key={tone.label} value={tone.value}>
                    {tone.label}
                  </option>
                ))}
              </select>
            </div>

            {frequentEmojis.length > 0 ? (
              <div className="mb-2">
                <p className="text-[11px] text-base-content/70 mb-1">Frequently used</p>
                <div className="grid grid-cols-6 gap-1">
                  {frequentEmojis.map((emoji) => (
                    <button
                      key={`frequent-${emoji}`}
                      type="button"
                      className="btn btn-ghost btn-xs text-lg"
                      onClick={() => handleEmojiSelect(emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <p className="text-[11px] text-base-content/70 mb-1">All emojis</p>
              <div className="grid grid-cols-6 gap-1 max-h-32 overflow-y-auto">
                {basePickerEmojis.map((emoji) => (
                  <button
                    key={`base-${emoji}`}
                    type="button"
                    className="btn btn-ghost btn-xs text-lg"
                    onClick={() => handleEmojiSelect(emoji)}
                  >
                    {applySkinTone(emoji, selectedSkinTone)}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        <input
          type="text"
          className="border text-sm rounded-lg block w-full p-2.5 bg-base-100 border-base-300 text-base-content"
          placeholder="Send a message"
          value={message}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleEnterKey}
        />

        <button
          type="button"
          className="btn btn-xs"
          onClick={() => setShowEmojiPicker((prev) => !prev)}
          title="Add emoji"
        >
          <BsEmojiSmile />
        </button>

        <button
          type="button"
          className={`btn btn-xs ${isRecording ? "btn-error" : ""}`}
          onClick={isRecording ? stopRecording : startRecording}
          title={isRecording ? "Stop recording" : "Record voice message"}
        >
          {isRecording ? <BsStopFill /> : <BsMicFill />}
        </button>
        {isRecording ? (
          <button
            type="button"
            className="btn btn-xs"
            onClick={pauseOrResumeRecording}
            title={isRecordingPaused ? "Resume recording" : "Pause recording"}
          >
            {isRecordingPaused ? <BsPlayFill /> : <BsPauseFill />}
          </button>
        ) : null}

        <button
          type="button"
          className="btn btn-xs"
          onClick={() => attachmentInputRef.current?.click()}
          title="Attach image/video/document/zip"
        >
          <BsPaperclip />
        </button>
        <input
          ref={attachmentInputRef}
          type="file"
          accept="image/*,video/*,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx,.zip,.rar,.7z"
          className="hidden"
          onChange={handleAttachmentSelect}
        />

        <button
          type="button"
          className="btn btn-xs"
          onClick={() => {
            const url = window.prompt("Paste GIF URL");
            if (url) setGifUrl(url);
          }}
          title="Attach GIF URL"
        >
          GIF
        </button>

        <button
          type="submit"
          className="btn btn-sm"
          disabled={!(hasContent || hasVoiceNote) || loading || actionLoading || isRecording}
        >
          {loading || actionLoading ? <div className="loading loading-spinner loading-xs"></div> : <BsSend />}
        </button>
      </div>
    </form>
  );
};

export default MessageInput;
