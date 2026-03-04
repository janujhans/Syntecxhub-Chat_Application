import { useState } from "react";
import toast from "react-hot-toast";
import fetchWithRefresh from "../../utils/FetchWithRefresh";
import useConversation from "../../zustand/useConversation";
import useGetGroups from "../../hooks/useGetGroups";

const GroupRooms = () => {
  const { selectedConversation, setSelectedConversation } = useConversation();
  const { groups, setGroups, loading, refreshGroups } = useGetGroups();
  const [actionLoading, setActionLoading] = useState(false);

  const handleCreateGroup = async () => {
    const groupName = window.prompt("Enter group name");
    if (!groupName?.trim()) return;

    setActionLoading(true);
    try {
      const res = await fetchWithRefresh("/groups", {
        method: "POST",
        body: JSON.stringify({ name: groupName }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create group");
      }

      setGroups((prev) => [data, ...prev]);
      toast.success("Group created");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleJoinGroup = async () => {
    const groupId = window.prompt("Enter group ID to join");
    if (!groupId?.trim()) return;

    setActionLoading(true);
    try {
      const res = await fetchWithRefresh(`/groups/join/${groupId.trim()}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to join group");
      }

      await refreshGroups();
      toast.success("Joined group successfully");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-xs uppercase tracking-wide text-slate-300">Group Rooms</p>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="btn btn-xs btn-outline"
            disabled={actionLoading}
            onClick={handleCreateGroup}
          >
            Create
          </button>
          <button
            type="button"
            className="btn btn-xs btn-outline"
            disabled={actionLoading}
            onClick={handleJoinGroup}
          >
            Join
          </button>
        </div>
      </div>

      {groups.map((group, idx) => {
        const groupConversation = {
          _id: `group-${group._id}`,
          fullName: group.name,
          profilePic: "https://ui-avatars.com/api/?name=Group&background=0f172a&color=fff",
          isGroup: true,
          groupId: group._id,
        };
        const isSelected = selectedConversation?._id === groupConversation._id;

        return (
          <div key={group._id}>
            <div
              className={`flex gap-2 items-center hover:bg-sky-500 rounded p-2 py-1 cursor-pointer ${
                isSelected ? "bg-sky-500" : ""
              }`}
              onClick={() => setSelectedConversation(groupConversation)}
            >
              <div className="avatar">
                <div className="w-10 rounded-full">
                  <img src={groupConversation.profilePic} alt="group avatar" />
                </div>
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <p className="font-semibold text-gray-200 truncate">{group.name}</p>
                <p className="text-[10px] text-slate-300 truncate">ID: {group._id}</p>
              </div>
            </div>
            {idx !== groups.length - 1 && <div className="divider my-0 py-0 h-1" />}
          </div>
        );
      })}

      {(loading || actionLoading) && <span className="loading loading-spinner mx-auto block" />}
    </div>
  );
};

export default GroupRooms;
