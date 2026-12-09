import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Search, ArrowUpDown, Loader2, Layers } from "lucide-react";

export type TypeFilter = "all" | "post" | "comment";
export type SortOrder = "newest" | "oldest";

/**
 * The frame every list view shares: title, search box, optional type and
 * sort menus, and the scrolling body with loading and refetch states.
 */
export function ListPanel({
  title,
  headerAction,
  search,
  onSearchChange,
  toolbar,
  isLoading,
  isFetching,
  itemCount,
  children,
}: {
  title: ReactNode;
  headerAction?: ReactNode;
  search: string;
  onSearchChange: (val: string) => void;
  /** Omit to hide the menus row. */
  toolbar?: {
    typeFilter?: { value: TypeFilter; onChange: (v: TypeFilter) => void };
    sortOrder: SortOrder;
    onSortChange: (v: SortOrder) => void;
  };
  isLoading: boolean;
  isFetching: boolean;
  /** Items currently shown; drives the loading spinner and refetch indicator. */
  itemCount: number;
  children: ReactNode;
}) {
  const typeFilter = toolbar?.typeFilter?.value;
  return (
    <div className="w-full h-full border-r border-border flex flex-col min-w-0 bg-background">
      <div className="px-6 py-5 border-b border-border bg-card/30 shrink-0">
        <div className="flex items-center justify-between mb-1">
          <h1 className="font-serif text-2xl font-medium tracking-tight">{title}</h1>
          {headerAction}
        </div>

        <div className="flex flex-col gap-3 mt-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search in this view..."
              className="w-full h-8 pl-8 pr-3 text-xs bg-muted/50 border border-transparent rounded-md focus:border-primary/30 focus:ring-0 outline-none transition-all"
            />
          </div>

          {toolbar && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              {toolbar.typeFilter && typeFilter && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="h-7 text-[10px] gap-1 px-2 border-dashed">
                      <Layers className="w-3 h-3" />
                      {typeFilter === "all" ? "All Types" : typeFilter.charAt(0).toUpperCase() + typeFilter.slice(1) + "s"}
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="text-xs">
                    <DropdownMenuItem onClick={() => toolbar.typeFilter!.onChange("all")}>All Types</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => toolbar.typeFilter!.onChange("post")}>Posts</DropdownMenuItem>
                    <DropdownMenuItem onClick={() => toolbar.typeFilter!.onChange("comment")}>Comments</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm" className="h-7 text-[10px] gap-1 px-2 border-dashed ml-auto">
                    <ArrowUpDown className="w-3 h-3" />
                    {toolbar.sortOrder === "newest" ? "Newest" : "Oldest"}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="text-xs">
                  <DropdownMenuItem onClick={() => toolbar.onSortChange("newest")}>Date (Newest to Oldest)</DropdownMenuItem>
                  <DropdownMenuItem onClick={() => toolbar.onSortChange("oldest")}>Date (Oldest to Newest)</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 relative">
        {/* Subtle background fetching indicator */}
        {isFetching && itemCount > 0 && (
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-primary/20 animate-pulse z-20" />
        )}
        {isLoading && itemCount === 0 ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="w-8 h-8 animate-spin text-primary/40" />
          </div>
        ) : (
          <div className={isFetching && itemCount > 0 ? "opacity-60 transition-opacity duration-300 pointer-events-auto" : "transition-opacity duration-300"}>
            {children}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
