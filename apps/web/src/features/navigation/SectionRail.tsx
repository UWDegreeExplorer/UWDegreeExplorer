import type { ComponentType, ReactNode } from "react";
import { motion } from "framer-motion";
import {
  getGetUnreadMessageCountQueryKey,
  getGetUnreadNotificationCountQueryKey,
  useGetCurrentUser,
  useGetSectionStats,
  useGetUnreadMessageCount,
  useGetUnreadNotificationCount,
} from "@workspace/api-client-react";
import { FORUM_SECTIONS, isForumSection } from "@workspace/forum-sections";
import {
  Activity,
  BookOpen,
  Bookmark,
  Calculator,
  Calendar,
  FileEdit,
  FileText,
  GraduationCap,
  Heart,
  Home as HomeIcon,
  Inbox as InboxIcon,
  Layers,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PencilLine,
  User as UserIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type SectionFilter, SECTION_ICONS } from "@/lib/constants";
import { PERSONAL_SECTIONS } from "./sections";

type Icon = ComponentType<{ className?: string }>;

const ACADEMIC_ITEMS: { key: SectionFilter; label: string; icon: Icon }[] = [
  { key: "courses", label: "Course Explorer", icon: GraduationCap },
  { key: "degree", label: "Major Check Sheet", icon: GraduationCap },
  { key: "calendar", label: "Make Calendar", icon: Calendar },
  { key: "workload", label: "Workload Calculator", icon: Activity },
  { key: "grades", label: "Grade Calculator", icon: Calculator },
  { key: "breadth", label: "Breadth Constellation", icon: BookOpen },
];

const PERSONAL_ITEMS: { key: SectionFilter; label: string; icon: Icon; unread?: "messages" | "notifications" }[] = [
  { key: "messages", label: "Messages", icon: MessageSquare, unread: "messages" },
  { key: "my-posts", label: "My Activity", icon: FileText },
  { key: "bookmarks", label: "Bookmarks", icon: Bookmark },
  { key: "likes", label: "Likes", icon: Heart },
  { key: "drafts", label: "Drafts", icon: FileEdit },
  { key: "inbox", label: "Inbox", icon: InboxIcon, unread: "notifications" },
];

/** Unread badges notice new activity from other people, so they poll. */
const UNREAD_POLLING = { refetchInterval: 30 * 1000 } as const;

const itemTone = (active: boolean) =>
  active ? "bg-primary/10 text-primary" : "text-foreground/80 hover:bg-accent hover:text-foreground";

function GroupTitle({ children, hidden }: { children: ReactNode; hidden?: boolean }) {
  return (
    <div
      className={cn(
        "mt-4 px-3 py-2 text-[10px] font-bold text-muted-foreground uppercase tracking-widest overflow-hidden whitespace-nowrap",
        hidden && "text-center px-0 opacity-0",
      )}
    >
      {children}
    </div>
  );
}

/** A top-level entry; when the rail is collapsed it shows only its icon and expands the rail. */
function RailItem({
  icon: IconComponent,
  label,
  active,
  collapsed,
  onClick,
}: {
  icon: Icon;
  label: string;
  active: boolean;
  collapsed?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={collapsed ? label : ""}
      className={cn(
        "w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium transition-all relative group",
        collapsed && "justify-center h-10 w-10 mx-auto px-0",
        itemTone(active),
      )}
    >
      <IconComponent
        className={cn("w-5 h-5 shrink-0 transition-transform duration-200", !collapsed && "group-hover:scale-110")}
      />
      {!collapsed && (
        <motion.span initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} className="truncate">
          {label}
        </motion.span>
      )}
    </button>
  );
}

/** An entry inside an expanded group, with an optional count on the right. */
function GroupItem({
  icon: IconComponent,
  label,
  active,
  onClick,
  trailing,
}: {
  icon: Icon;
  label: string;
  active: boolean;
  onClick: () => void;
  trailing?: ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-between px-3 py-2 rounded-md text-sm font-medium transition-colors relative",
        itemTone(active),
      )}
    >
      <div className="flex items-center gap-2.5">
        <IconComponent className="w-4 h-4 shrink-0" />
        <span>{label}</span>
      </div>
      {trailing}
    </button>
  );
}

/** A collapsed group: one icon that expands the rail. */
function CollapsedGroup({
  icon: IconComponent,
  title,
  active,
  dot,
  onClick,
}: {
  icon: Icon;
  title: string;
  active: boolean;
  dot?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "w-full flex items-center justify-center h-10 w-10 mx-auto rounded-md text-sm font-medium transition-all relative",
        itemTone(active),
      )}
    >
      <IconComponent className="w-5 h-5 shrink-0" />
      {dot && (
        <span className="absolute top-1 right-1 h-2.5 w-2.5 rounded-full bg-emerald-500 border-2 border-background shadow-sm animate-pulse" />
      )}
    </button>
  );
}

function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-bold text-white shadow-sm animate-pulse">
      {count}
    </span>
  );
}

export function SectionRail({
  active,
  onSelect,
  isCollapsed,
  onToggle,
  hideToggle = false,
}: {
  active: SectionFilter;
  onSelect: (s: SectionFilter) => void;
  isCollapsed?: boolean;
  onToggle?: () => void;
  hideToggle?: boolean;
}) {
  const { data: userData } = useGetCurrentUser();
  const currentUser = userData?.user;
  const { data: stats } = useGetSectionStats();
  const unread = {
    notifications:
      useGetUnreadNotificationCount({
        query: { queryKey: getGetUnreadNotificationCountQueryKey(), ...UNREAD_POLLING },
      }).data?.count ?? 0,
    messages:
      useGetUnreadMessageCount({ query: { queryKey: getGetUnreadMessageCountQueryKey(), ...UNREAD_POLLING } }).data
        ?.count ?? 0,
  };
  const expand = () => onToggle?.();
  const selectOrExpand = (s: SectionFilter) => (isCollapsed ? expand() : onSelect(s));

  return (
    <motion.aside
      layout
      className="border-r border-sidebar-border bg-sidebar flex flex-col h-full overflow-hidden"
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      <div className={cn("flex items-center p-4 h-16", isCollapsed ? "justify-center" : "justify-between")}>
        {!isCollapsed && (
          <Button
            size="sm"
            className="flex-1 mr-2 justify-start gap-2.5 shadow-sm overflow-hidden whitespace-nowrap"
            onClick={() => {
              window.location.href = currentUser ? "/new" : "/login";
            }}
          >
            <PencilLine className="w-4 h-4 shrink-0" />
            <span>New Post</span>
          </Button>
        )}
        {!hideToggle && onToggle && (
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 shrink-0 text-muted-foreground hover:text-primary transition-colors"
            onClick={expand}
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </Button>
        )}
      </div>

      <nav className="flex-1 px-3 space-y-2 overflow-y-auto pt-2 scrollbar-hide">
        <RailItem
          icon={HomeIcon}
          label="All Discussions"
          active={active === "all"}
          collapsed={isCollapsed}
          onClick={() => selectOrExpand("all")}
        />

        {isCollapsed ? (
          <CollapsedGroup icon={Layers} title="Sections" active={isForumSection(active)} onClick={expand} />
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1">
            <GroupTitle>Sections</GroupTitle>
            {FORUM_SECTIONS.map(({ key, label }) => {
              const count = Array.isArray(stats) ? (stats.find((st) => st.section === key)?.postCount ?? 0) : 0;
              return (
                <GroupItem
                  key={key}
                  icon={SECTION_ICONS[key]}
                  label={label}
                  active={active === key}
                  onClick={() => onSelect(key)}
                  trailing={
                    count > 0 && (
                      <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded-full font-bold text-muted-foreground">
                        {count}
                      </span>
                    )
                  }
                />
              );
            })}
          </motion.div>
        )}

        <div className="space-y-1">
          <GroupTitle hidden={isCollapsed}>Academic</GroupTitle>
          {ACADEMIC_ITEMS.map((item) => (
            <RailItem
              key={item.key}
              icon={item.icon}
              label={item.label}
              active={active === item.key}
              collapsed={isCollapsed}
              onClick={() => selectOrExpand(item.key)}
            />
          ))}
        </div>

        {isCollapsed ? (
          <CollapsedGroup
            icon={UserIcon}
            title="Personal"
            active={active in PERSONAL_SECTIONS}
            dot={unread.notifications > 0 || unread.messages > 0}
            onClick={expand}
          />
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1">
            <GroupTitle>Personal</GroupTitle>
            {PERSONAL_ITEMS.map((item) => (
              <GroupItem
                key={item.key}
                icon={item.icon}
                label={item.label}
                active={active === item.key}
                onClick={() => onSelect(item.key)}
                trailing={item.unread && <UnreadBadge count={unread[item.unread]} />}
              />
            ))}
          </motion.div>
        )}
      </nav>

      {!isCollapsed && (
        <div className="p-4 border-t border-border">
          <p className="text-xs text-muted-foreground leading-relaxed">
            The ultimate degree planning tool. Sign in to unlock course tracking, personalized planners, and more.
          </p>
        </div>
      )}
    </motion.aside>
  );
}
