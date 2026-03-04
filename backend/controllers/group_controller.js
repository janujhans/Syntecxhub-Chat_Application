import Group from "../models/group_model.js";

export const createGroup = async (req, res) => {
  try {
    const { name, profilePic, description } = req.body;
    const userId = req.user._id;

    if (!name?.trim()) {
      return res.status(400).json({ error: "Group name is required" });
    }

    const group = await Group.create({
      name: name.trim(),
      profilePic: profilePic?.trim() || "https://ui-avatars.com/api/?name=Group&background=0f172a&color=fff",
      description: description?.trim() || "",
      createdBy: userId,
      members: [userId],
    });

    res.status(201).json(group);
  } catch (error) {
    console.error("Error in createGroup:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const joinGroup = async (req, res) => {
  try {
    const userId = req.user._id;
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    if (!group.members.some((member) => member.toString() === userId.toString())) {
      group.members.push(userId);
      await group.save();
    }

    res.status(200).json(group);
  } catch (error) {
    console.error("Error in joinGroup:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getMyGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Group.find({ members: userId }).sort({ updatedAt: -1 });
    res.status(200).json(groups);
  } catch (error) {
    console.error("Error in getMyGroups:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getAllGroups = async (req, res) => {
  try {
    const groups = await Group.find({}).sort({ updatedAt: -1 });
    res.status(200).json(groups);
  } catch (error) {
    console.error("Error in getAllGroups:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const updateGroup = async (req, res) => {
  try {
    const userId = req.user._id;
    const { groupId } = req.params;
    const { name, profilePic, description } = req.body;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ error: "Group not found" });
    }

    const isMember = group.members.some((member) => member.toString() === userId.toString());
    if (!isMember) {
      return res.status(403).json({ error: "Only group members can update group details" });
    }

    if (typeof name === "string" && name.trim()) {
      group.name = name.trim();
    }
    if (typeof profilePic === "string") {
      group.profilePic = profilePic.trim();
    }
    if (typeof description === "string") {
      group.description = description.trim();
    }

    await group.save();
    res.status(200).json(group);
  } catch (error) {
    console.error("Error in updateGroup:", error.message);
    res.status(500).json({ error: "Internal server error" });
  }
};
