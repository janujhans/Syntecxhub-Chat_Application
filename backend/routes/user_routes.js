import express from "express";
import protectRoute from "../middleware/protectRoute.js";
import {
  getUsersForSidebar,
  updateProfile,
  checkUsernameAvailability,
  getUserPreferences,
  updateUserPreferences,
} from "../controllers/user_controller.js";

const router = express.Router();

router.get("/", protectRoute, getUsersForSidebar);
router.put("/profile", protectRoute, updateProfile);
router.get("/username-availability", protectRoute, checkUsernameAvailability);
router.get("/preferences", protectRoute, getUserPreferences);
router.put("/preferences", protectRoute, updateUserPreferences);

export default router;
