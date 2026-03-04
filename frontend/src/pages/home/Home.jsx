import { useEffect, useState } from "react";
import { FiMenu } from "react-icons/fi";
import MessageContainer from "../../components/message/MessageContainer";
import SidebarNav from "../../components/sidebar/SidebarNav";
import ChatListPanel from "../../components/sidebar/ChatListPanel";
import useConversation from "../../zustand/useConversation";

const Home = () => {
  const [activeSection, setActiveSection] = useState("chats");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobilePanelsOpen, setMobilePanelsOpen] = useState(true);
  const { selectedConversation } = useConversation();

  useEffect(() => {
    if (selectedConversation) {
      setMobilePanelsOpen(false);
    }
  }, [selectedConversation]);

  return (
    <div className="relative w-full max-w-[1400px] h-[calc(100vh-1rem)] sm:h-[calc(100vh-2rem)] md:h-[90vh] rounded-2xl overflow-hidden border border-base-300 backdrop-blur-sm flex flex-col md:flex-row dashboard-shell">
      <button
        type="button"
        className="md:hidden absolute top-3 left-3 z-40 btn btn-sm btn-primary gap-2"
        onClick={() => setMobilePanelsOpen((prev) => !prev)}
      >
        <FiMenu />
        {mobilePanelsOpen ? "Close" : "Chats"}
      </button>
      <SidebarNav
        activeSection={activeSection}
        setActiveSection={setActiveSection}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        mobilePanelsOpen={mobilePanelsOpen}
      />
      <ChatListPanel
        activeSection={activeSection}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        mobilePanelsOpen={mobilePanelsOpen}
        onConversationSelect={() => setMobilePanelsOpen(false)}
      />
      <MessageContainer
        mobilePanelsOpen={mobilePanelsOpen}
        onOpenMobilePanels={() => setMobilePanelsOpen(true)}
      />
    </div>
  );
};

export default Home;
