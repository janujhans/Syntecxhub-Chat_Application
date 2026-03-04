import express from "express";
import protectRoute from "../middleware/protectRoute.js";
import {
  createGroup,
  joinGroup,
  getMyGroups,
  getAllGroups,
  updateGroup,
} from "../controllers/group_controller.js";

const router = express.Router();

router.post("/", protectRoute, createGroup);
router.post("/join/:groupId", protectRoute, joinGroup);
router.get("/my", protectRoute, getMyGroups);
router.get("/", protectRoute, getAllGroups);
router.patch("/:groupId", protectRoute, updateGroup);

export default router;
