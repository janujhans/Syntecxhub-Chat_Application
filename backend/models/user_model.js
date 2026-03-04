import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 1,
    },
    gender: {
      type: String,
      required: true,
      enum: ["male", "female"],
    },
    profilePic: {
      type: String,
      default: "",
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
    },
    bio: {
      type: String,
      default: "",
      trim: true,
      maxlength: 180,
    },
    status: {
      type: String,
      default: "",
      trim: true,
      maxlength: 120,
    },
    phoneNumber: {
      type: String,
      default: "",
      trim: true,
    },
    recoveryEmail: {
      type: String,
      default: "",
      trim: true,
      lowercase: true,
    },
    security: {
      twoFactorEnabled: {
        type: Boolean,
        default: false,
      },
      tokenVersion: {
        type: Number,
        default: 0,
      },
      sessions: [
        {
          sessionId: {
            type: String,
            required: true,
          },
          userAgent: {
            type: String,
            default: "",
          },
          ip: {
            type: String,
            default: "",
          },
          createdAt: {
            type: Date,
            default: Date.now,
          },
          lastActiveAt: {
            type: Date,
            default: Date.now,
          },
          revokedAt: {
            type: Date,
            default: null,
          },
        },
      ],
      loginActivity: [
        {
          sessionId: {
            type: String,
            default: "",
          },
          userAgent: {
            type: String,
            default: "",
          },
          ip: {
            type: String,
            default: "",
          },
          loggedInAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
    },
    preferences: {
      themeMode: {
        type: String,
        enum: ["light", "dark", "system", "custom"],
        default: "system",
      },
      primaryColor: {
        type: String,
        default: "#2563eb",
      },
      bubbleColor: {
        type: String,
        default: "#3b82f6",
      },
      wallpaperUrl: {
        type: String,
        default: "",
      },
      fontSize: {
        type: String,
        enum: ["sm", "md", "lg"],
        default: "md",
      },
      bubbleStyle: {
        type: String,
        enum: ["rounded", "square"],
        default: "rounded",
      },
      compactMode: {
        type: Boolean,
        default: false,
      },
      animationsEnabled: {
        type: Boolean,
        default: true,
      },
      reducedMotion: {
        type: Boolean,
        default: false,
      },
      highContrast: {
        type: Boolean,
        default: false,
      },
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;
