import express from "express";
import {
  sendMessage,
  getMessages,
  sendGroupMessage,
  getGroupMessages,
  markMessageDelivered,
  editMessage,
  deleteMessage,
  forwardMessage,
} from "../controllers/message_controller.js";
import protectRoute from "../middleware/protectRoute.js";
const router = express.Router();

router.post("/send/:id", protectRoute, sendMessage);
router.get("/:id", protectRoute, getMessages);
router.post("/group/send/:groupId", protectRoute, sendGroupMessage);
router.get("/group/:groupId", protectRoute, getGroupMessages);
router.patch("/delivered/:messageId", protectRoute, markMessageDelivered);
router.patch("/:messageId", protectRoute, editMessage);
router.delete("/:messageId", protectRoute, deleteMessage);
router.post("/forward/:messageId", protectRoute, forwardMessage);


export default router;
