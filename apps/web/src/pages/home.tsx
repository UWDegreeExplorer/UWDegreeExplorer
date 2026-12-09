import { useState, type ReactNode } from "react";
import { MessageSquare } from "lucide-react";
import { useGetCurrentUser } from "@workspace/api-client-react";
import { WelcomePane, PostDetailPane } from "@/features/forum";
import {
  Header,
  SectionRail,
  ListPane,
  DesktopShell,
  TabletShell,
  MobileShell,
  PERSONAL_SECTIONS,
  TOOL_PAGES,
  useBreakpoint,
  useSectionNavigation,
  type ShellContent,
} from "@/features/navigation";
import { ConversationList, MessagePanel } from "@/features/messaging";
import { LoginRequired } from "@/components/shared/LoginRequired";
import { Sheet, SheetContent } from "@/components/ui/sheet";

function SelectConversationPlaceholder() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center p-8 opacity-40">
      <MessageSquare className="w-12 h-12 mb-4" />
      <h3 className="font-serif text-xl font-medium">Select a conversation</h3>
      <p className="text-sm max-w-xs mt-2">
        Pick a conversation from the list to start messaging with other community members.
      </p>
    </div>
  );
}

export default function Home() {
  const { data: userData } = useGetCurrentUser();
  const currentUser = userData?.user;
  const breakpoint = useBreakpoint();
  const { activeSection, setActiveSection, selectSection, selectedPostId, selectPost, goHome } = useSectionNavigation();
  const [search, setSearch] = useState("");
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const onSelectSection = (section: Parameters<typeof selectSection>[0]) => {
    selectSection(section);
    setSearch("");
    setSidebarOpen(false);
  };

  const openConversation = (id: string) => {
    setActiveSection("messages");
    setSelectedConversationId(id);
  };

  const personal = PERSONAL_SECTIONS[activeSection];
  const tool = TOOL_PAGES[activeSection];
  let content: ShellContent;

  if (!currentUser && personal) {
    content = {
      kind: "page",
      overflow: "hidden",
      centered: true,
      node: (
        <LoginRequired
          title={personal.title}
          description={`Access your ${activeSection.replace("-", " ")} and keep track of your contributions. Sign in to see your personalized content.`}
          icon={personal.icon}
        />
      ),
    };
  } else if (tool) {
    content = { kind: "page", overflow: tool.overflow, node: <tool.Component /> };
  } else if (activeSection === "messages" && !(breakpoint === "mobile" && selectedPostId)) {
    content = {
      kind: "split",
      list: <ConversationList selectedId={selectedConversationId} onSelect={setSelectedConversationId} />,
      detail: selectedConversationId ? (
        <MessagePanel
          conversationId={selectedConversationId}
          onBack={breakpoint === "mobile" ? () => setSelectedConversationId(null) : undefined}
        />
      ) : null,
      placeholder: <SelectConversationPlaceholder />,
    };
  } else {
    content = {
      kind: "split",
      list: (
        <ListPane
          section={activeSection}
          selectedId={selectedPostId}
          search={search}
          onSearchChange={setSearch}
          onSelect={selectPost}
          onSelectConversation={openConversation}
        />
      ),
      detail: selectedPostId ? <PostDetailPane postId={selectedPostId} onOpenConversation={openConversation} /> : null,
      placeholder: <WelcomePane />,
      mobileBack: { label: "Feed", onBack: goHome },
    };
  }

  let shell: ReactNode;
  if (breakpoint === "desktop") {
    shell = (
      <DesktopShell
        content={content}
        renderRail={({ isCollapsed, onToggle }) => (
          <SectionRail active={activeSection} isCollapsed={isCollapsed} onToggle={onToggle} onSelect={onSelectSection} />
        )}
      />
    );
  } else if (breakpoint === "tablet") {
    shell = <TabletShell content={content} />;
  } else {
    shell = <MobileShell content={content} onHome={goHome} />;
  }

  return (
    <div className="h-screen flex flex-col bg-background overflow-hidden">
      <Header
        showMenuButton={breakpoint !== "desktop"}
        onMenuClick={() => setSidebarOpen(true)}
        onSelectSection={onSelectSection}
      />
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="p-0 w-72 border-none">
          <SectionRail active={activeSection} hideToggle onSelect={onSelectSection} />
        </SheetContent>
      </Sheet>
      <div className="flex-1 overflow-hidden relative">{shell}</div>
    </div>
  );
}
