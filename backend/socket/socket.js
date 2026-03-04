import { Server } from "socket.io";
import http from "http";
import express from "express";
import { getGroupRoomId, getPrivateRoomId } from "../utils/room.js";
import User from "../models/user_model.js";

const app = express();

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: [
      /^https:\/\/chat-app-1-ioju\.onrender\.com$/,
      /^http:\/\/localhost:\d+$/,
      /^http:\/\/127\.0\.0\.1:\d+$/,
    ],
    methods: ["GET", "POST"],
    credentials: true,
  },
});

const userSocketMap = {}; // {userId: Set<socketId>}

io.on("connection", (socket) => {
  console.log("a user connected", socket.id);

  const userId = socket.handshake.query.userId;
  if (userId && userId !== "undefined") {
    if (!userSocketMap[userId]) {
      userSocketMap[userId] = new Set();
    }
    userSocketMap[userId].add(socket.id);
    socket.join(`user:${userId}`);
    User.findByIdAndUpdate(userId, { $set: { lastSeenAt: new Date() } }).catch(() => {});
  }

  // io.emit() is used to send events to all the connected clients
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("joinPrivateRoom", ({ userA, userB }) => {
    if (!userA || !userB) return;
    const roomId = getPrivateRoomId(userA, userB);
    socket.join(roomId);
  });

  socket.on("leavePrivateRoom", ({ userA, userB }) => {
    if (!userA || !userB) return;
    const roomId = getPrivateRoomId(userA, userB);
    socket.leave(roomId);
  });

  socket.on("joinGroupRoom", ({ groupId }) => {
    if (!groupId) return;
    socket.join(getGroupRoomId(groupId));
  });

  socket.on("leaveGroupRoom", ({ groupId }) => {
    if (!groupId) return;
    socket.leave(getGroupRoomId(groupId));
  });

  socket.on("typingPrivate", ({ userA, userB, fromUserId, fromUserName }) => {
    if (!userA || !userB || !fromUserId) return;
    const roomId = getPrivateRoomId(userA, userB);
    io.to(roomId).emit("typingPrivate", { fromUserId, fromUserName });
  });

  socket.on("stopTypingPrivate", ({ userA, userB, fromUserId }) => {
    if (!userA || !userB || !fromUserId) return;
    const roomId = getPrivateRoomId(userA, userB);
    io.to(roomId).emit("stopTypingPrivate", { fromUserId });
  });

  socket.on("typingGroup", ({ groupId, fromUserId, fromUserName }) => {
    if (!groupId || !fromUserId) return;
    io.to(getGroupRoomId(groupId)).emit("typingGroup", { groupId, fromUserId, fromUserName });
  });

  socket.on("stopTypingGroup", ({ groupId, fromUserId }) => {
    if (!groupId || !fromUserId) return;
    io.to(getGroupRoomId(groupId)).emit("stopTypingGroup", { groupId, fromUserId });
  });

  socket.on("webrtc:offer", ({ toUserId, offer, fromUserId }) => {
    if (!toUserId || !offer || !fromUserId) return;
    io.to(`user:${toUserId}`).emit("webrtc:offer", { fromUserId, offer });
  });

  socket.on("webrtc:answer", ({ toUserId, answer, fromUserId }) => {
    if (!toUserId || !answer || !fromUserId) return;
    io.to(`user:${toUserId}`).emit("webrtc:answer", { fromUserId, answer });
  });

  socket.on("webrtc:ice-candidate", ({ toUserId, candidate, fromUserId }) => {
    if (!toUserId || !candidate || !fromUserId) return;
    io.to(`user:${toUserId}`).emit("webrtc:ice-candidate", { fromUserId, candidate });
  });

  socket.on("webrtc:end-call", ({ toUserId, fromUserId }) => {
    if (!toUserId || !fromUserId) return;
    io.to(`user:${toUserId}`).emit("webrtc:end-call", { fromUserId });
  });

  // socket.on() is used to listen to the events. can be used both on client and server side
  socket.on("disconnect", () => {
    console.log("user disconnected", socket.id);
    if (userId && userSocketMap[userId]) {
      userSocketMap[userId].delete(socket.id);
      if (userSocketMap[userId].size === 0) {
        delete userSocketMap[userId];
        User.findByIdAndUpdate(userId, { $set: { lastSeenAt: new Date() } }).catch(() => {});
      }
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { app, io, server };
