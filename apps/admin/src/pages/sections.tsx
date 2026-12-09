import {
  useAdminListSections,
  useAdminGetSectionStats,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { Library, MessageSquare, FileText, ArrowRight, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SectionBadge } from "@/components/status-badge";

export default function Sections() {
  const { data: sections, isLoading: sectionsLoading } = useAdminListSections();
  const { data: stats, isLoading: statsLoading } = useAdminGetSectionStats();

  const isLoading = sectionsLoading || statsLoading;

  // Merge sections with their stats
  const enrichedSections = (sections || []).map(section => {
    const stat = (stats || []).find(s => s.section === section.slug);
    return {
      ...section,
      stats: stat || { postCount: 0, commentCount: 0, activeToday: 0 }
    };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Sections</h1>
        <p className="text-muted-foreground">Overview of content across forum categories.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="shadow-sm">
              <CardHeader className="pb-2">
                <Skeleton className="h-6 w-24 mb-2" />
                <Skeleton className="h-4 w-40" />
              </CardHeader>
              <CardContent className="pb-4">
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="space-y-1">
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-3 w-12" />
                  </div>
                  <div className="space-y-1">
                    <Skeleton className="h-8 w-16" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-4 border-t bg-muted/20">
                <Skeleton className="h-4 w-full" />
              </CardFooter>
            </Card>
          ))
        ) : enrichedSections && enrichedSections.length > 0 ? (
          enrichedSections.map((section) => (
            <Card key={section.slug} className="shadow-sm hover:shadow-md transition-shadow group flex flex-col">
              <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                  <SectionBadge section={section.slug} label={section.label} className="text-sm px-2.5 py-0.5" />
                  {section.stats.activeToday > 0 && (
                    <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
                      <Activity className="h-3 w-3" />
                      {section.stats.activeToday} active today
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="pb-4 flex-1">
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <FileText className="h-4 w-4" />
                      <span className="text-xs font-medium uppercase tracking-wider">Posts</span>
                    </div>
                    <div className="text-2xl font-semibold text-foreground">
                      {section.stats.postCount.toLocaleString()}
                    </div>
                  </div>
                  <div className="bg-muted/30 p-3 rounded-lg border border-border/50">
                    <div className="flex items-center gap-2 text-muted-foreground mb-1">
                      <MessageSquare className="h-4 w-4" />
                      <span className="text-xs font-medium uppercase tracking-wider">Comments</span>
                    </div>
                    <div className="text-2xl font-semibold text-foreground">
                      {section.stats.commentCount.toLocaleString()}
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="pt-0 pb-0">
                <Link 
                  href={`/posts?section=${section.slug}`}
                  className="w-full py-4 border-t flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground group-hover:text-primary transition-colors"
                >
                  Browse {section.label} Posts
                  <ArrowRight className="h-4 w-4 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all" />
                </Link>
              </CardFooter>
            </Card>
          ))
        ) : (
          <div className="col-span-full py-12 text-center text-muted-foreground bg-card border rounded-lg border-dashed">
            <Library className="h-8 w-8 mx-auto mb-3 opacity-20" />
            <p>No sections found.</p>
          </div>
        )}
      </div>
    </div>
  );
}
