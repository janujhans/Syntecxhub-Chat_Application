import Conversation from "../models/conversation_model.js";
import Message from "../models/message_model.js";
import Group from "../models/group_model.js";
import User from "../models/user_model.js";
import { io } from "../socket/socket.js";
import { getGroupRoomId, getPrivateRoomId } from "../utils/room.js";
import uploadMedia from "../utils/upload_media.js";

const ALLOWED_ATTACHMENT_MIME_PREFIXES = [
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

const extractMimeFromDataUrl = (dataUrl = "") => {
  const match = /^data:([^;]+);base64,/.exec(dataUrl);
  return match?.[1]?.toLowerCase() || "";
};

const isAllowedAttachmentType = (mimeType = "") =>
  ALLOWED_ATTACHMENT_MIME_PREFIXES.some((allowed) =>
    allowed.endsWith("/") ? mimeType.startsWith(allowed) : mimeType === allowed
  );

const getUnreadCountForUser = (conversation, userIdString) => {
  if (!conversation?.unreadCounts) return 0;
  if (typeof conversation.unreadCounts.get === "function") {
    return conversation.unreadCounts.get(userIdString) || 0;
  }
  return conversation.unreadCounts[userIdString] || 0;
};

const enrichMessage = async (messageDoc) => {
  if (!messageDoc) return null;
  const payload = messageDoc.toObject ? messageDoc.toObject() : messageDoc;
  const sender = await User.findById(payload.senderId).select("fullName");
  return {
    ...payload,
    senderName: sender?.fullName || "User",
  };
};

export const sendMessage = async (req, res) => {
  try {
    const { message, image, fileData, fileName, fileType, gifUrl, audioData, audioType, audioDuration, replyTo } =
      req.body;
    const { id: receiverId } = req.params;
    const senderId = req.user._id;
    const trimmedMessage = message?.trim() || "";
    let uploadedImage = image || "";
    let uploadedFileUrl = "";
    let uploadedFileName = fileName || "";
    let uploadedFileType = fileType || "";
    let uploadedAudioUrl = "";
    const parsedAudioDuration = Math.max(0, Number(audioDuration) || 0);
    const trimmedGifUrl = gifUrl?.trim() || "";

    if (image?.startsWith?.("data:")) {
      const uploaded = await uploadMedia(image, "chat_images");
      uploadedImage = uploaded.url;
    }

    if (fileData?.startsWith?.("data:")) {
      const resolvedMimeType = (uploadedFileType || extractMimeFromDataUrl(fileData)).toLowerCase();
      if (!isAllowedAttachmentType(resolvedMimeType)) {
        return res.status(400).json({
          error: "Unsupported attachment type. Allowed: images, videos, pdf, docs, zip.",
        });
      }
      const uploadedFile = await uploadMedia(fileData, "chat_files");
      uploadedFileUrl = uploadedFile.url;
      uploadedFileName = uploadedFileName || uploadedFile.originalFilename;
      uploadedFileType = uploadedFileType || resolvedMimeType || uploadedFile.format;
    }

    if (audioData?.startsWith?.("data:")) {
      const resolvedAudioType = (audioType || extractMimeFromDataUrl(audioData)).toLowerCase();
      if (!resolvedAudioType.startsWith("audio/")) {
        return res.status(400).json({ error: "Unsupported audio format" });
      }
      const uploadedAudio = await uploadMedia(audioData, "chat_audio");
      uploadedAudioUrl = uploadedAudio.url;
    }

    if (!trimmedMessage && !uploadedImage && !uploadedFileUrl && !trimmedGifUrl && !uploadedAudioUrl) {
      return res.status(400).json({ error: "Message, image, file, GIF, or audio is required" });
    }

    let conversation = await Conversation.findOne({
      participants: { $all: [senderId, receiverId] },
    });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [senderId, receiverId],
      });
    }

    if (!conversation.unreadCounts) {
      conversation.unreadCounts = new Map();
    }
    const receiverUnreadCount = getUnreadCountForUser(conversation, receiverId.toString());
    conversation.unreadCounts.set(receiverId.toString(), receiverUnreadCount + 1);

    const newMessage = new Message({
      senderId,
      receiverId,
      message: trimmedMessage,
      image: uploadedImage,
      fileUrl: uploadedFileUrl,
      fileName: uploadedFileName,
      fileType: uploadedFileType,
      gifUrl: trimmedGifUrl,
      audioUrl: uploadedAudioUrl,
      audioDuration: parsedAudioDuration,
      replyTo: replyTo || null,
      chatType: "private",
      roomId: getPrivateRoomId(senderId, receiverId),
      seen: false,
    });

    if (newMessage) {
      conversation.messages.push(newMessage._id);
    }

    // await conversation.save();
    // await newMessage.save();

    // this will run in parallel
    await Promise.all([conversation.save(), newMessage.save()]);

    const populatedMessage = await Message.findById(newMessage._id).populate(
      "replyTo",
      "message senderId image fileUrl fileName gifUrl audioUrl"
    );
    const messagePayload = await enrichMessage(populatedMessage);

    io.to(newMessage.roomId).emit("newMessage", messagePayload);
    io.to(`user:${receiverId}`).emit("unreadCountUpdated", {
      fromUserId: senderId.toString(),
      count: receiverUnreadCount + 1,
    });

    res.status(201).json(messagePayload);
  } catch (error) {
    console.log("Error in sendMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const sendGroupMessage = async (req, res) => {
  try {
    const { message, image, fileData, fileName, fileType, gifUrl, audioData, audioType, audioDuration, replyTo } =
      req.body;
    const { groupId } = req.params;
    const senderId = req.user._id;
    const trimmedMessage = message?.trim() || "";
    let uploadedImage = image || "";
    let uploadedFileUrl = "";
    let uploadedFileName = fileName || "";
    let uploadedFileType = fileType || "";
    let uploadedAudioUrl = "";
    const parsedAudioDuration = Math.max(0, Number(audioDuration) || 0);
    const trimmedGifUrl = gifUrl?.trim() || "";

    if (image?.startsWith?.("data:")) {
      const uploaded = await uploadMedia(image, "chat_images");
      uploadedImage = uploaded.url;
    }

    if (fileData?.startsWith?.("data:")) {
      const resolvedMimeType = (uploadedFileType || extractMimeFromDataUrl(fileData)).toLowerCase();
      if (!isAllowedAttachmentType(resolvedMimeType)) {
        return res.status(400).json({
          error: "Unsupported attachment type. Allowed: images, videos, pdf, docs, zip.",
        });
      }
      const uploadedFile = await uploadMedia(fileData, "chat_files");
      uploadedFileUrl = uploadedFile.url;
      uploadedFileName = uploadedFileName || uploadedFile.originalFilename;
      uploadedFileType = uploadedFileType || resolvedMimeType || uploadedFile.format;
    }

    if (audioData?.startsWith?.("data:")) {
      const resolvedAudioType = (audioType || extractMimeFromDataUrl(audioData)).toLowerCase();
      if (!resolvedAudioType.startsWith("audio/")) {
        return res.status(400).json({ error: "Unsupported audio format" });
      }
      const uploadedAudio = await uploadMedia(audioData, "chat_audio");
      uploadedAudioUrl = uploadedAudio.url;
    }

    if (!trimmedMessage && !uploadedImage && !uploadedFileUrl && !trimmedGifUrl && !uploadedAudioUrl) {
      return res.status(400).json({ error: "Message, image, file, GIF, or audio is required" });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    const isMember = group.members.some((member) => member.toString() === senderId.toString());
    if (!isMember) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    const roomId = getGroupRoomId(groupId);
    const newMessage = await Message.create({
      senderId,
      message: trimmedMessage,
      image: uploadedImage,
      fileUrl: uploadedFileUrl,
      fileName: uploadedFileName,
      fileType: uploadedFileType,
      gifUrl: trimmedGifUrl,
      audioUrl: uploadedAudioUrl,
      audioDuration: parsedAudioDuration,
      replyTo: replyTo || null,
      chatType: "group",
      groupId,
      roomId,
      seen: false,
    });

    const populatedMessage = await Message.findById(newMessage._id).populate(
      "replyTo",
      "message senderId image fileUrl fileName gifUrl audioUrl"
    );
    const sender = await User.findById(senderId).select("fullName");
    const messagePayload = {
      ...populatedMessage.toObject(),
      senderName: sender?.fullName || "User",
      groupName: group.name,
    };

    io.to(roomId).emit("newGroupMessage", messagePayload);
    res.status(201).json(messagePayload);
  } catch (error) {
    console.log("Error in sendGroupMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id: userToChatId } = req.params;
    const senderId = req.user._id;
    const { before, limit = 25 } = req.query;
    const numericLimit = Math.min(Number(limit) || 25, 100);

    const conversation = await Conversation.findOne({
      participants: { $all: [senderId, userToChatId] },
    }).populate({
      path: "messages",
      options: { sort: { createdAt: 1 } },
      populate: {
        path: "replyTo",
        select: "message senderId image fileUrl fileName gifUrl audioUrl",
      },
    });
    // populate method will replace the message ids with the actual message objects
    // ation = await Conversation.findOne({
    //     participants: [senderId, userToChatId]
    // }).populate("messages");

    if (!conversation) {
      return res.status(200).json({ messages: [], hasMore: false, nextCursor: null });
    }

    const visibleMessages = conversation.messages.filter((msg) => {
      if (msg.deletedForEveryone) return true;
      return !msg.deletedFor?.some((userId) => userId.toString() === senderId.toString());
    });

    const sortedByNewest = [...visibleMessages].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const filteredByCursor = before
      ? sortedByNewest.filter((msg) => new Date(msg.createdAt) < new Date(before))
      : sortedByNewest;
    const pageNewestFirst = filteredByCursor.slice(0, numericLimit);
    const messages = pageNewestFirst.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const hasMore = filteredByCursor.length > numericLimit;
    const nextCursor = messages.length > 0 ? messages[0].createdAt : null;

    const unseenMessages = messages.filter(
      (msg) =>
        (msg.chatType === "private" || !msg.chatType) &&
        msg.receiverId?.toString() === senderId.toString() &&
        !msg.seenAt
    );

    if (unseenMessages.length > 0) {
      const seenAt = new Date();
      const unseenIds = unseenMessages.map((msg) => msg._id);
      await Message.updateMany(
        { _id: { $in: unseenIds } },
        { $set: { deliveredAt: seenAt, seenAt, seen: true } }
      );

      unseenMessages.forEach((messageDoc) => {
        messageDoc.deliveredAt = seenAt;
        messageDoc.seenAt = seenAt;
        messageDoc.seen = true;
      });

      io.to(getPrivateRoomId(senderId, userToChatId)).emit("messageSeenBulk", {
        messageIds: unseenIds.map((id) => id.toString()),
        deliveredAt: seenAt,
        seenAt,
      });
    }

    const unreadCount = getUnreadCountForUser(conversation, senderId.toString());
    if (unreadCount > 0) {
      conversation.unreadCounts.set(senderId.toString(), 0);
      await conversation.save();
      io.to(`user:${senderId}`).emit("unreadCountUpdated", {
        fromUserId: userToChatId.toString(),
        count: 0,
      });
    }

    const enrichedMessages = await Promise.all(messages.map((msg) => enrichMessage(msg)));
    res.status(200).json({
      messages: enrichedMessages,
      hasMore,
      nextCursor,
    });
  } catch (error) {
    console.log("Error in getMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user._id;
    const { before, limit = 25 } = req.query;
    const numericLimit = Math.min(Number(limit) || 25, 100);
    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    const isMember = group.members.some((member) => member.toString() === userId.toString());
    if (!isMember) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    const messages = await Message.find({
      chatType: "group",
      groupId,
    })
      .populate("replyTo", "message senderId image fileUrl fileName gifUrl audioUrl")
      .sort({ createdAt: 1 });

    const visibleMessages = messages.filter((msg) => {
      if (msg.deletedForEveryone) return true;
      return !msg.deletedFor?.some((deletedUserId) => deletedUserId.toString() === userId.toString());
    });
    const sortedByNewest = [...visibleMessages].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    const filteredByCursor = before
      ? sortedByNewest.filter((msg) => new Date(msg.createdAt) < new Date(before))
      : sortedByNewest;
    const pageNewestFirst = filteredByCursor.slice(0, numericLimit);
    const pageMessages = pageNewestFirst.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    const hasMore = filteredByCursor.length > numericLimit;
    const nextCursor = pageMessages.length > 0 ? pageMessages[0].createdAt : null;

    const enrichedMessages = await Promise.all(pageMessages.map((msg) => enrichMessage(msg)));
    res.status(200).json({
      messages: enrichedMessages,
      hasMore,
      nextCursor,
    });
  } catch (error) {
    console.log("Error in getGroupMessages controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const markMessageDelivered = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (message.chatType !== "private") {
      return res.status(400).json({ error: "Delivered status is only for private messages" });
    }

    if (message.receiverId?.toString() !== userId.toString()) {
      return res.status(403).json({ error: "You are not allowed to mark this message delivered" });
    }

    if (!message.deliveredAt) {
      message.deliveredAt = new Date();
      await message.save();
    }

    io.to(message.roomId).emit("messageStatusUpdated", {
      messageId: message._id.toString(),
      deliveredAt: message.deliveredAt,
      seenAt: message.seenAt,
    });

    res.status(200).json({ message: "Message marked delivered" });
  } catch (error) {
    console.log("Error in markMessageDelivered controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const editMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { message } = req.body;
    const userId = req.user._id;
    const trimmedMessage = message?.trim();

    if (!trimmedMessage) {
      return res.status(400).json({ error: "Edited message cannot be empty" });
    }

    const targetMessage = await Message.findById(messageId);
    if (!targetMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (targetMessage.senderId.toString() !== userId.toString()) {
      return res.status(403).json({ error: "You can edit only your own messages" });
    }

    targetMessage.message = trimmedMessage;
    targetMessage.edited = true;
    targetMessage.editedAt = new Date();
    await targetMessage.save();

    const populated = await Message.findById(targetMessage._id).populate(
      "replyTo",
      "message senderId image fileUrl fileName gifUrl audioUrl"
    );
    const payload = await enrichMessage(populated);
    io.to(targetMessage.roomId).emit("messageUpdated", payload);

    res.status(200).json(payload);
  } catch (error) {
    console.log("Error in editMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { mode } = req.query; // me | everyone
    const userId = req.user._id;

    const targetMessage = await Message.findById(messageId);
    if (!targetMessage) {
      return res.status(404).json({ error: "Message not found" });
    }

    if (mode === "everyone") {
      if (targetMessage.senderId.toString() !== userId.toString()) {
        return res.status(403).json({ error: "You can delete for everyone only your messages" });
      }
      targetMessage.deletedForEveryone = true;
      targetMessage.message = "";
      targetMessage.image = "";
      targetMessage.fileUrl = "";
      targetMessage.fileName = "";
      targetMessage.fileType = "";
      targetMessage.gifUrl = "";
      targetMessage.audioUrl = "";
      targetMessage.audioDuration = 0;
      await targetMessage.save();

      io.to(targetMessage.roomId).emit("messageDeletedForEveryone", {
        messageId: targetMessage._id.toString(),
      });
      return res.status(200).json({ message: "Message deleted for everyone" });
    }

    const alreadyDeleted = targetMessage.deletedFor?.some(
      (deletedUserId) => deletedUserId.toString() === userId.toString()
    );
    if (!alreadyDeleted) {
      targetMessage.deletedFor.push(userId);
      await targetMessage.save();
    }

    io.to(`user:${userId}`).emit("messageDeletedForMe", {
      messageId: targetMessage._id.toString(),
    });
    res.status(200).json({ message: "Message deleted for you" });
  } catch (error) {
    console.log("Error in deleteMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const forwardMessage = async (req, res) => {
  try {
    const { messageId } = req.params;
    const { targetUserId, targetGroupId } = req.body;
    const senderId = req.user._id;

    const originalMessage = await Message.findById(messageId);
    if (!originalMessage) {
      return res.status(404).json({ error: "Original message not found" });
    }

    if (!targetUserId && !targetGroupId) {
      return res.status(400).json({ error: "Provide targetUserId or targetGroupId" });
    }

    if (targetUserId) {
      let conversation = await Conversation.findOne({
        participants: { $all: [senderId, targetUserId] },
      });
      if (!conversation) {
        conversation = await Conversation.create({ participants: [senderId, targetUserId] });
      }

      if (!conversation.unreadCounts) {
        conversation.unreadCounts = new Map();
      }
      const receiverUnreadCount = getUnreadCountForUser(conversation, targetUserId.toString());
      conversation.unreadCounts.set(targetUserId.toString(), receiverUnreadCount + 1);

      const forwarded = await Message.create({
        senderId,
        receiverId: targetUserId,
        message: originalMessage.message,
        image: originalMessage.image,
        fileUrl: originalMessage.fileUrl,
        fileName: originalMessage.fileName,
        fileType: originalMessage.fileType,
        gifUrl: originalMessage.gifUrl,
        audioUrl: originalMessage.audioUrl,
        audioDuration: originalMessage.audioDuration || 0,
        replyTo: originalMessage.replyTo || originalMessage._id,
        chatType: "private",
        roomId: getPrivateRoomId(senderId, targetUserId),
      });
      conversation.messages.push(forwarded._id);
      await conversation.save();

      const populated = await Message.findById(forwarded._id).populate(
        "replyTo",
        "message senderId image fileUrl fileName gifUrl audioUrl"
      );
      const payload = await enrichMessage(populated);
      io.to(forwarded.roomId).emit("newMessage", payload);
      io.to(`user:${targetUserId}`).emit("unreadCountUpdated", {
        fromUserId: senderId.toString(),
        count: receiverUnreadCount + 1,
      });
      return res.status(201).json(payload);
    }

    const group = await Group.findById(targetGroupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }
    const isMember = group.members.some((member) => member.toString() === senderId.toString());
    if (!isMember) {
      return res.status(403).json({ error: "You are not a member of this group" });
    }

    const roomId = getGroupRoomId(targetGroupId);
      const forwarded = await Message.create({
      senderId,
      message: originalMessage.message,
      image: originalMessage.image,
      fileUrl: originalMessage.fileUrl,
      fileName: originalMessage.fileName,
      fileType: originalMessage.fileType,
        gifUrl: originalMessage.gifUrl,
        audioUrl: originalMessage.audioUrl,
        audioDuration: originalMessage.audioDuration || 0,
      replyTo: originalMessage.replyTo || originalMessage._id,
      chatType: "group",
      groupId: targetGroupId,
      roomId,
    });
    const populated = await Message.findById(forwarded._id).populate(
      "replyTo",
      "message senderId image fileUrl fileName gifUrl audioUrl"
    );
    const payload = {
      ...(await enrichMessage(populated)),
      groupName: group.name,
    };
    io.to(roomId).emit("newGroupMessage", payload);
    return res.status(201).json(payload);
  } catch (error) {
    console.log("Error in forwardMessage controller: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
