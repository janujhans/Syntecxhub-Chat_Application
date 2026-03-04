import User from "../models/user_model.js";
import bcrypt from "bcryptjs";
import generate_tokens_and_cookies from "../utils/generate_token.js";
import asyncHandler from "express-async-handler";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import uploadProfileImage from "../utils/upload_profile_image.js";
import Conversation from "../models/conversation_model.js";
import Message from "../models/message_model.js";
import Group from "../models/group_model.js";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

const getDefaultAvatarUrl = (fullName) => {
  const encodedName = encodeURIComponent(fullName || "User");
  return `https://ui-avatars.com/api/?name=${encodedName}&background=0D8ABC&color=fff`;
};

const getClientIp = (req) =>
  (req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "")
    .toString()
    .split(",")[0]
    .trim();

const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  username: user.username,
  email: user.email,
  phoneNumber: user.phoneNumber || "",
  bio: user.bio || "",
  status: user.status || "",
  profilePic: user.profilePic,
  recoveryEmail: user.recoveryEmail || "",
  twoFactorEnabled: Boolean(user.security?.twoFactorEnabled),
  preferences: user.preferences || {},
});

const appendSessionAndActivity = (user, req, sessionId) => {
  const userAgent = req.get("user-agent") || "Unknown device";
  const ip = getClientIp(req);

  if (!user.security) user.security = {};
  if (!Array.isArray(user.security.sessions)) user.security.sessions = [];
  if (!Array.isArray(user.security.loginActivity)) user.security.loginActivity = [];

  user.security.sessions.push({
    sessionId,
    userAgent,
    ip,
    createdAt: new Date(),
    lastActiveAt: new Date(),
    revokedAt: null,
  });
  user.security.loginActivity.push({
    sessionId,
    userAgent,
    ip,
    loggedInAt: new Date(),
  });

  user.security.sessions = user.security.sessions.slice(-10);
  user.security.loginActivity = user.security.loginActivity.slice(-30);
};

export const signup = async (req, res) => {
  try {
    const {
      fullName,
      username,
      email,
      password,
      confirmPassword,
      gender,
      profileImage,
    } = req.body;

    if (!fullName || !username || !email || !password || !confirmPassword || !gender) {
      return res.status(400).json({ message: "Please fill in all required fields" });
    }

    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: "Please enter a valid email address" });
    }

    if (!strongPasswordRegex.test(password)) {
      return res.status(400).json({
        message:
          "Password must be at least 8 characters and include uppercase, lowercase, number, and special character",
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const normalizedUsername = username.trim();
    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({
      $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
    });

    if (existingUser) {
      return res.status(400).json({ message: "Username or email already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let uploadedProfileUrl = "";
    if (profileImage) {
      uploadedProfileUrl = await uploadProfileImage(profileImage);
    }

    const newUser = new User({
      fullName: fullName.trim(),
      username: normalizedUsername,
      email: normalizedEmail,
      password: hashedPassword,
      gender,
      profilePic: uploadedProfileUrl || getDefaultAvatarUrl(fullName),
    });

    const sessionId = crypto.randomUUID();
    appendSessionAndActivity(newUser, req, sessionId);
    await newUser.save();

    const { accessToken } = generate_tokens_and_cookies(newUser._id, res, {
      tokenVersion: newUser.security?.tokenVersion || 0,
      sessionId,
    });

    res.status(201).json({
      ...sanitizeUser(newUser),
      token: accessToken,
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: error.message || "Something went wrong" });
  }
};

export const refresh = asyncHandler(async (req, res) => {
  const cookie = req.cookies?.refreshToken;

  if (!cookie) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const refreshSecret = process.env.REFRESH_TOKEN_SECRET || process.env.JWT_SECRET;
    const decoded = jwt.verify(cookie, refreshSecret);
    const user = await User.findById(decoded.userId).select("-password");

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    if ((decoded.tokenVersion || 0) !== (user.security?.tokenVersion || 0)) {
      return res.status(401).json({ error: "Session expired" });
    }

    const sessionId = decoded.sessionId || "";
    if (sessionId) {
      const session = user.security?.sessions?.find((item) => item.sessionId === sessionId);
      if (!session || session.revokedAt) {
        return res.status(401).json({ error: "Session revoked" });
      }
      session.lastActiveAt = new Date();
      await user.save();
    }

    const accessToken = jwt.sign(
      {
        userId: user._id,
        tokenVersion: user.security?.tokenVersion || 0,
        sessionId,
      },
      process.env.ACCESS_TOKEN_SECRET,
      {
      expiresIn: "7d",
      }
    );

    res.json({ accessToken });
  } catch (error) {
    console.error(error);
    res.status(401).json({ error: "Unauthorized" });
  }
});

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Please provide username/email and password" });
    }

    const normalizedIdentifier = username.trim();
    const user = await User.findOne({
      $or: [{ username: normalizedIdentifier }, { email: normalizedIdentifier.toLowerCase() }],
    });

    const isPasswordCorrect = await bcrypt.compare(password, user?.password || "");

    if (!user || !isPasswordCorrect) {
      return res.status(400).json({ error: "Invalid username/email or password" });
    }

    const sessionId = crypto.randomUUID();
    appendSessionAndActivity(user, req, sessionId);
    await user.save();

    const { accessToken } = generate_tokens_and_cookies(user._id, res, {
      tokenVersion: user.security?.tokenVersion || 0,
      sessionId,
    });

    res.status(200).json({
      ...sanitizeUser(user),
      token: accessToken,
    });
  } catch (error) {
    console.log("Error in login controller", error.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

export const logout = async (req, res) => {
  try {
    const authHeader = req.headers.authorization || "";
    if (authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1];
      try {
        const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
        if (decoded?.userId && decoded?.sessionId) {
          await User.updateOne(
            { _id: decoded.userId, "security.sessions.sessionId": decoded.sessionId },
            { $set: { "security.sessions.$.revokedAt": new Date() } }
          );
        }
      } catch {
        // Ignore token decode errors on logout.
      }
    }
    res.cookie("refreshToken", "", { maxAge: 0 });
    res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.log("Error in logout controller", error.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

export const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const { currentPassword, newPassword, confirmPassword } = req.body;
  if (!currentPassword || !newPassword || !confirmPassword) {
    return res.status(400).json({ error: "All password fields are required" });
  }

  const validCurrent = await bcrypt.compare(currentPassword, user.password);
  if (!validCurrent) {
    return res.status(400).json({ error: "Current password is incorrect" });
  }
  if (!strongPasswordRegex.test(newPassword)) {
    return res.status(400).json({
      error:
        "New password must be at least 8 chars with uppercase, lowercase, number, special char",
    });
  }
  if (newPassword !== confirmPassword) {
    return res.status(400).json({ error: "Passwords do not match" });
  }

  const salt = await bcrypt.genSalt(10);
  user.password = await bcrypt.hash(newPassword, salt);
  user.security.tokenVersion = (user.security.tokenVersion || 0) + 1;
  user.security.sessions = [];
  await user.save();

  res.cookie("refreshToken", "", { maxAge: 0 });
  return res.status(200).json({ message: "Password changed. Logged out from all devices." });
});

export const getSecuritySettings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const sessions = (user.security?.sessions || []).map((session) => ({
    sessionId: session.sessionId,
    userAgent: session.userAgent,
    ip: session.ip,
    createdAt: session.createdAt,
    lastActiveAt: session.lastActiveAt,
    revokedAt: session.revokedAt,
  }));

  const loginActivity = (user.security?.loginActivity || []).map((item) => ({
    sessionId: item.sessionId,
    userAgent: item.userAgent,
    ip: item.ip,
    loggedInAt: item.loggedInAt,
  }));

  return res.status(200).json({
    twoFactorEnabled: Boolean(user.security?.twoFactorEnabled),
    recoveryEmail: user.recoveryEmail || "",
    sessions: sessions.reverse(),
    loginActivity: loginActivity.reverse(),
  });
});

export const updateSecuritySettings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const { twoFactorEnabled, recoveryEmail } = req.body;
  if (typeof twoFactorEnabled === "boolean") {
    user.security.twoFactorEnabled = twoFactorEnabled;
  }
  if (typeof recoveryEmail === "string") {
    const normalizedRecoveryEmail = recoveryEmail.trim().toLowerCase();
    if (normalizedRecoveryEmail && !emailRegex.test(normalizedRecoveryEmail)) {
      return res.status(400).json({ error: "Invalid recovery email" });
    }
    user.recoveryEmail = normalizedRecoveryEmail;
  }

  await user.save();
  return res.status(200).json({
    message: "Security settings updated",
    twoFactorEnabled: Boolean(user.security?.twoFactorEnabled),
    recoveryEmail: user.recoveryEmail || "",
  });
});

export const logoutAllDevices = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  user.security.tokenVersion = (user.security.tokenVersion || 0) + 1;
  user.security.sessions = [];
  await user.save();

  res.cookie("refreshToken", "", { maxAge: 0 });
  return res.status(200).json({ message: "Logged out from all devices" });
});

export const revokeSession = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const user = await User.findById(req.user._id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const matchedSession = user.security?.sessions?.find((session) => session.sessionId === sessionId);
  if (!matchedSession) {
    return res.status(404).json({ error: "Session not found" });
  }

  matchedSession.revokedAt = new Date();
  await user.save();

  return res.status(200).json({ message: "Session revoked" });
});

export const deleteAccount = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { password } = req.body;

  const user = await User.findById(userId);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  const isPasswordCorrect = await bcrypt.compare(password || "", user.password || "");
  if (!isPasswordCorrect) {
    return res.status(400).json({ error: "Password is incorrect" });
  }

  await Conversation.deleteMany({ participants: userId });
  await Message.deleteMany({ $or: [{ senderId: userId }, { receiverId: userId }] });
  await Group.updateMany({ members: userId }, { $pull: { members: userId } });
  await Group.deleteMany({ createdBy: userId });
  await User.findByIdAndDelete(userId);

  res.cookie("refreshToken", "", { maxAge: 0 });
  return res.status(200).json({ message: "Account deleted successfully" });
});

export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: "No account found with this email" });
    }

    return res.status(200).json({
      message:
        "Password reset request accepted. Integrate email provider to send reset links.",
    });
  } catch (error) {
    console.log("Error in forgotPassword controller", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
