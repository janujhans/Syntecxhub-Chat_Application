import express from "express";
import protectRoute from "../middleware/protectRoute.js";
const router = express.Router();

import {
  signup,
  login,
  logout,
  refresh,
  forgotPassword,
  changePassword,
  getSecuritySettings,
  updateSecuritySettings,
  logoutAllDevices,
  revokeSession,
  deleteAccount,
} from "../controllers/auth_controller.js";

router.post("/signup", signup);

router.post("/login", login);

router.post("/logout", logout);
router.post("/forgot-password", forgotPassword);
router.put("/change-password", protectRoute, changePassword);
router.get("/security", protectRoute, getSecuritySettings);
router.put("/security", protectRoute, updateSecuritySettings);
router.post("/logout-all", protectRoute, logoutAllDevices);
router.delete("/sessions/:sessionId", protectRoute, revokeSession);
router.delete("/delete-account", protectRoute, deleteAccount);

router.get("/refresh", refresh);



export default router;
