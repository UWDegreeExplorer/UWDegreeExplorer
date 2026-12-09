import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: string;
  type: "user" | "post" | "comment";
  className?: string;
}

export function StatusBadge({ status, type, className }: StatusBadgeProps) {
  let variant: "default" | "secondary" | "destructive" | "outline" = "default";
  let displayStatus = status;

  if (type === "user") {
    if (status === "active") variant = "default";
    else if (status === "blocked") variant = "destructive";
  } else if (type === "post" || type === "comment") {
    if (status === "visible") variant = "default";
    else if (status === "hidden") variant = "secondary";
    else if (status === "flagged") {
      variant = "destructive";
      // To give a warning look
      return (
        <Badge variant="outline" className={cn("border-amber-500 text-amber-600 bg-amber-50", className)}>
          Flagged
        </Badge>
      );
    }
  }

  const customClasses = {
    default: "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100",
    destructive: "bg-red-50 text-red-700 border-red-200 hover:bg-red-100",
    secondary: "bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200",
  };

  return (
    <Badge 
      variant="outline" 
      className={cn("capitalize font-medium", customClasses[variant as keyof typeof customClasses], className)}
    >
      {displayStatus}
    </Badge>
  );
}

export function SectionBadge({ section, label, className }: { section: string, label?: string, className?: string }) {
  const sectionColors: Record<string, string> = {
    carpool: "bg-blue-50 text-blue-700 border-blue-200",
    academic: "bg-purple-50 text-purple-700 border-purple-200",
    find_roommate: "bg-orange-50 text-orange-700 border-orange-200",
    other: "bg-gray-50 text-gray-700 border-gray-200",
  };

  const colorClass = sectionColors[section] || sectionColors.other;

  return (
    <Badge variant="outline" className={cn(colorClass, className)}>
      {label || section}
    </Badge>
  );
}
