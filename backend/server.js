import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";
import cors from "cors";
import { app, server } from "./socket/socket.js";
import messageRoutes from "./routes/message_routes.js";
import authRoutes from "./routes/auth_routes.js";
import userRoutes from "./routes/user_routes.js";
import groupRoutes from "./routes/group_routes.js";
import connectDB from "./db/connect.js";

const __dirname = path.resolve();
const currentFileDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(currentFileDir, ".env") });

const PORT = process.env.PORT || 5000;

app.use(express.json({ limit: "10mb" })); // to parse json data
app.use(cookieParser());

const allowedOriginRegexes = [
  /^https:\/\/chat-app-1-ioju\.onrender\.com$/,
  /^http:\/\/localhost:\d+$/,
  /^http:\/\/127\.0\.0\.1:\d+$/,
];

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    const isAllowed = allowedOriginRegexes.some((regex) => regex.test(origin));
    if (isAllowed) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },
  methods: "GET, POST, PATCH, DELETE, PUT, OPTIONS",
  credentials: true,
};

app.use(cors(corsOptions));

app.use("/api/messages", messageRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/groups", groupRoutes);
app.use(express.static(path.join(__dirname, "/frontend/dist")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "frontend", "dist", "index.html"));
});

server.listen(PORT, () => {
  connectDB();
  console.log(`Server Running on port ${PORT}`);
});
