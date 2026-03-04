import User from "../models/user_model.js";
import Conversation from "../models/conversation_model.js";
import uploadProfileImage from "../utils/upload_profile_image.js";
import Message from "../models/message_model.js";

const getUnreadCountForUser = (conversation, userIdString) => {
  if (!conversation?.unreadCounts) return 0;
  if (typeof conversation.unreadCounts.get === "function") {
    return conversation.unreadCounts.get(userIdString) || 0;
  }
  return conversation.unreadCounts[userIdString] || 0;
};

export const getUsersForSidebar = async (req, res) => {
  try {
    const loggedInUserId = req.user._id;
    const loggedInUserIdString = loggedInUserId.toString();

    const filteredUsers = await User.find({
      _id: { $ne: loggedInUserId },
    }).select("fullName username email gender profilePic bio status lastSeenAt createdAt updatedAt");

    const conversations = await Conversation.find({
      participants: loggedInUserId,
    }).select("participants unreadCounts messages updatedAt");

    const lastMessageIds = conversations
      .map((conversation) =>
        Array.isArray(conversation.messages) && conversation.messages.length > 0
          ? conversation.messages[conversation.messages.length - 1]
          : null
      )
      .filter(Boolean);

    const lastMessages = await Message.find({ _id: { $in: lastMessageIds } }).select(
      "message image fileUrl gifUrl audioUrl createdAt"
    );

    const lastMessageById = {};
    lastMessages.forEach((message) => {
      lastMessageById[message._id.toString()] = message;
    });

    const buildPreview = (messageDoc) => {
      if (!messageDoc) return "";
      if (messageDoc.message) return messageDoc.message;
      if (messageDoc.audioUrl) return "Voice message";
      if (messageDoc.image) return "Photo";
      if (messageDoc.gifUrl) return "GIF";
      if (messageDoc.fileUrl) return "Attachment";
      return "New message";
    };

    const unreadByUserId = {};
    const metaByUserId = {};
    conversations.forEach((conversation) => {
      const otherParticipant = conversation.participants.find(
        (participantId) => participantId.toString() !== loggedInUserIdString
      );
      if (!otherParticipant) return;

      const count = getUnreadCountForUser(conversation, loggedInUserIdString);
      unreadByUserId[otherParticipant.toString()] = count;

      const lastMessageId =
        Array.isArray(conversation.messages) && conversation.messages.length > 0
          ? conversation.messages[conversation.messages.length - 1]?.toString()
          : null;
      const lastMessage = lastMessageId ? lastMessageById[lastMessageId] : null;

      metaByUserId[otherParticipant.toString()] = {
        lastMessagePreview: buildPreview(lastMessage),
        lastMessageAt: lastMessage?.createdAt || conversation.updatedAt || null,
      };
    });

    const usersWithUnread = filteredUsers
      .map((user) => {
        const userId = user._id.toString();
        return {
          ...user.toObject(),
          unreadCount: unreadByUserId[userId] || 0,
          lastMessagePreview: metaByUserId[userId]?.lastMessagePreview || "",
          lastMessageAt: metaByUserId[userId]?.lastMessageAt || null,
        };
      })
      .sort((a, b) => {
        const aTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
        const bTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
        return bTime - aTime;
      });

    res.status(200).json(usersWithUnread);
  } catch (error) {
    console.error("Error in getUsersForSidebar: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const userId = req.user._id;
    const { fullName, profilePic, bio, status, email, phoneNumber, username } = req.body;

    if (
      !fullName?.trim() &&
      !profilePic?.trim() &&
      typeof bio !== "string" &&
      typeof status !== "string" &&
      typeof email !== "string" &&
      typeof phoneNumber !== "string" &&
      !username?.trim()
    ) {
      return res.status(400).json({ error: "Provide at least one field to update" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const updates = {};
    if (fullName?.trim()) {
      updates.fullName = fullName.trim();
    }
    if (profilePic?.trim()) {
      if (profilePic.startsWith("data:image")) {
        updates.profilePic = await uploadProfileImage(profilePic);
      } else {
        updates.profilePic = profilePic.trim();
      }
    }
    if (typeof bio === "string") {
      updates.bio = bio.trim().slice(0, 180);
    }
    if (typeof status === "string") {
      updates.status = status.trim().slice(0, 120);
    }
    if (typeof phoneNumber === "string") {
      updates.phoneNumber = phoneNumber.trim();
    }
    if (typeof email === "string") {
      const normalizedEmail = email.trim().toLowerCase();
      if (!normalizedEmail || !emailRegex.test(normalizedEmail)) {
        return res.status(400).json({ error: "Invalid email address" });
      }
      const existingEmailUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: userId },
      });
      if (existingEmailUser) {
        return res.status(400).json({ error: "Email is already in use" });
      }
      updates.email = normalizedEmail;
    }
    if (username?.trim()) {
      const normalizedUsername = username.trim();
      const existingUsernameUser = await User.findOne({
        username: normalizedUsername,
        _id: { $ne: userId },
      });
      if (existingUsernameUser) {
        return res.status(400).json({ error: "Username is already taken" });
      }
      updates.username = normalizedUsername;
    }

    const updatedUser = await User.findByIdAndUpdate(userId, updates, {
      new: true,
    }).select(
      "_id fullName username email profilePic bio status phoneNumber recoveryEmail preferences security.twoFactorEnabled"
    );

    if (!updatedUser) {
      return res.status(404).json({ error: "User not found" });
    }

    res.status(200).json(updatedUser);
  } catch (error) {
    console.error("Error in updateProfile: ", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const checkUsernameAvailability = async (req, res) => {
  try {
    const username = (req.query.username || "").toString().trim();
    if (!username) {
      return res.status(400).json({ error: "username query parameter is required" });
    }

    const existingUser = await User.findOne({ username });
    const available = !existingUser || existingUser._id.toString() === req.user._id.toString();

    return res.status(200).json({ username, available });
  } catch (error) {
    console.error("Error in checkUsernameAvailability: ", error.message);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const getUserPreferences = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("preferences");
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    return res.status(200).json(user.preferences || {});
  } catch (error) {
    console.error("Error in getUserPreferences: ", error.message);
    return res.status(500).json({ error: "Internal server error" });
  }
};

export const updateUserPreferences = async (req, res) => {
  try {
    const allowedKeys = [
      "themeMode",
      "primaryColor",
      "bubbleColor",
      "wallpaperUrl",
      "fontSize",
      "bubbleStyle",
      "compactMode",
      "animationsEnabled",
      "reducedMotion",
      "highContrast",
    ];

    const updates = {};
    allowedKeys.forEach((key) => {
      if (key in req.body) {
        updates[`preferences.${key}`] = req.body[key];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ error: "No valid preference fields provided" });
    }

    const user = await User.findByIdAndUpdate(req.user._id, { $set: updates }, { new: true }).select(
      "preferences"
    );

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.status(200).json(user.preferences || {});
  } catch (error) {
    console.error("Error in updateUserPreferences: ", error.message);
    return res.status(500).json({ error: "Internal server error" });
  }
};
