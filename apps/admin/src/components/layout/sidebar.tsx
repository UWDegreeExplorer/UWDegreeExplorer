import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Users, 
  MessageSquare, 
  MessageCircle, 
  Library, 
  Settings,
  GraduationCap,
  AlertTriangle
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/users", label: "Users", icon: Users },
  { href: "/posts", label: "Posts", icon: MessageSquare },
  { href: "/comments", label: "Comments", icon: MessageCircle },
  { href: "/reports", label: "Reports", icon: AlertTriangle },
  { href: "/sections", label: "Sections", icon: Library },
];

export function Sidebar() {
  const [location] = useLocation();

  return (
    <div className="w-64 border-r bg-sidebar flex flex-col h-full flex-shrink-0">
      <div className="p-6 flex items-center gap-3">
        <div className="bg-primary text-primary-foreground p-2 rounded-md">
          <GraduationCap className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-bold text-sidebar-foreground leading-none">Campus Forum</h1>
          <p className="text-xs text-sidebar-foreground/60 mt-1">Admin Console</p>
        </div>
      </div>
      <nav className="flex-1 px-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors text-sm font-medium",
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground" 
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t">
        <div className="flex items-center gap-3 px-3 py-2 rounded-md text-sidebar-foreground/70 text-sm font-medium hover:bg-sidebar-accent/50 transition-colors cursor-not-allowed opacity-50">
          <Settings className="h-4 w-4" />
          Settings
        </div>
      </div>
    </div>
  );
}
