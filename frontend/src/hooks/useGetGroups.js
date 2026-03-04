import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import fetchWithRefresh from "../utils/FetchWithRefresh";

const useGetGroups = () => {
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState([]);

  const getGroups = async () => {
    setLoading(true);
    try {
      const res = await fetchWithRefresh("/groups/my", { method: "GET" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load groups");
      }
      setGroups(data);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getGroups();
  }, []);

  return { loading, groups, setGroups, refreshGroups: getGroups };
};

export default useGetGroups;
