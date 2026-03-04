import {
  BsBoxArrowRight,
  BsChatFill,
  BsGearFill,
  BsPeopleFill,
  BsSearch,
} from "react-icons/bs";
import { useSocketContext } from "../../context/SocketContext";
import { useAuthContext } from "../../context/AuthContext";
import useLogout from "../../hooks/useLogout";

const SidebarNav = ({ activeSection, setActiveSection, searchQuery, setSearchQuery, mobilePanelsOpen }) => {
  const { authUser } = useAuthContext();
  const { onlineUsers } = useSocketContext();
  const { loading: logoutLoading, logout } = useLogout();

  const isOnline = onlineUsers.includes(authUser?._id);

  const navItems = [
    { id: "chats", label: "Chats", icon: BsChatFill },
    { id: "users", label: "Users", icon: BsPeopleFill },
    { id: "settings", label: "Settings", icon: BsGearFill },
  ];

  return (
    <aside
      className={`w-full md:w-24 border-b md:border-b-0 md:border-r border-base-300 p-3 flex md:flex-col gap-3 md:gap-4 bg-base-100/80 ${
        mobilePanelsOpen ? "flex" : "hidden md:flex"
      }`}
    >
      <div className="hidden md:flex flex-col items-center text-center gap-2">
        <div className={`avatar ${isOnline ? "online" : ""}`}>
          <div className="w-12 rounded-full ring ring-primary/30">
            <img src={authUser?.profilePic} alt="me" />
          </div>
        </div>
        <p className="text-xs font-semibold leading-tight line-clamp-2">{authUser?.fullName}</p>
        <p className={`text-[10px] ${isOnline ? "text-success" : "text-base-content/60"}`}>
          {isOnline ? "Online" : "Offline"}
        </p>
      </div>

      <div className="flex-1 flex md:flex-col gap-2 items-center md:items-stretch">
        <label className="input input-bordered input-sm flex items-center gap-2 w-full md:w-auto">
          <BsSearch className="text-base-content/60 text-lg" />
          <input
            type="text"
            className="grow md:hidden"
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </label>

        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveSection(item.id)}
              className={`btn btn-md md:btn-square justify-start md:justify-center gap-2 min-h-11 ${
                active ? "btn-primary" : "btn-ghost"
              }`}
              title={item.label}
            >
              <Icon className="text-xl" />
              <span className="md:hidden">{item.label}</span>
            </button>
          );
        })}
      </div>

      <button type="button" className="btn btn-md btn-ghost md:btn-square min-h-11" onClick={logout} disabled={logoutLoading}>
        {logoutLoading ? <span className="loading loading-spinner loading-xs" /> : <BsBoxArrowRight className="text-xl" />}
      </button>
    </aside>
  );
};

export default SidebarNav;
