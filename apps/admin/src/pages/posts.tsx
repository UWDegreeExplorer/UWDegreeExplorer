import { useState } from "react";
import {
  useAdminListPosts,
  AdminListPostsStatus,
  AdminListPostsSort,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { formatDistanceToNow, parseISO } from "date-fns";
import { Search, FileText, MessageSquare, Flag, EyeOff, ThumbsUp, Ghost } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, SectionBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export default function Posts() {
  const [search, setSearch] = useState("");
  const [section, setSection] = useState("all");
  const [status, setStatus] = useState<AdminListPostsStatus>(AdminListPostsStatus.all);
  const [sort, setSort] = useState<AdminListPostsSort>(AdminListPostsSort.newest);

  const { data, isLoading } = useAdminListPosts({
    search: search || undefined,
    section: section !== "all" ? section : undefined,
    status: status !== AdminListPostsStatus.all ? status : undefined,
    sort,
    limit: 50
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Posts</h1>
        <p className="text-muted-foreground">Browse and moderate community discussions.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-lg border shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search titles or content..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-3 w-full sm:w-auto flex-wrap">
          <Select value={section} onValueChange={setSection}>
            <SelectTrigger className="w-[130px]">
              <SelectValue placeholder="Section" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Sections</SelectItem>
              <SelectItem value="carpool">Carpool</SelectItem>
              <SelectItem value="academic">Academic</SelectItem>
              <SelectItem value="find_roommate">Find Roommate</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={status} onValueChange={(val) => setStatus(val as AdminListPostsStatus)}>
            <SelectTrigger className="w-[120px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="visible">Visible</SelectItem>
              <SelectItem value="flagged">Flagged</SelectItem>
              <SelectItem value="hidden">Hidden</SelectItem>
            </SelectContent>
          </Select>
          
          <Select value={sort} onValueChange={(val) => setSort(val as AdminListPostsSort)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="newest">Newest First</SelectItem>
              <SelectItem value="oldest">Oldest First</SelectItem>
              <SelectItem value="most_reported">Most Reported</SelectItem>
              <SelectItem value="most_commented">Most Commented</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[40%]">Post</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Stats</TableHead>
              <TableHead className="text-right">Age</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-10 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-20 ml-auto" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-5 w-16 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : data?.items && data.items.length > 0 ? (
              data.items.map((post) => (
                <TableRow key={post.id} className={`hover:bg-muted/30 cursor-pointer group transition-colors ${post.status === 'hidden' ? 'opacity-60' : ''}`}>
                  <TableCell>
                    <Link href={`/posts/${post.id}`} className="block">
                      <div className="font-medium text-foreground group-hover:text-primary transition-colors line-clamp-1">{post.title}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{post.content}</div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <SectionBadge section={post.section} label={post.sectionLabel} className="text-[10px]" />
                  </TableCell>
                  <TableCell>
                    {post.anonymous ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <div className="bg-muted p-1 rounded-full"><Ghost className="h-3.5 w-3.5" /></div>
                        Anonymous
                      </div>
                    ) : (
                      <Link href={`/users/${post.author.id}`} className="flex items-center gap-2 hover:text-primary transition-colors w-fit">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={post.author.avatarUrl || undefined} />
                          <AvatarFallback className="text-[10px]">{post.author.name.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{post.author.name}</span>
                      </Link>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={post.status} type="post" />
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1" title="Comments"><MessageSquare className="h-3 w-3" /> {post.commentCount}</span>
                      <span className="flex items-center gap-1" title="Likes"><ThumbsUp className="h-3 w-3" /> {post.likeCount}</span>
                      {post.flagCount > 0 && (
                        <span className="flex items-center gap-1 text-amber-600 font-medium" title="Flags"><Flag className="h-3 w-3" /> {post.flagCount}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground text-sm whitespace-nowrap">
                    {formatDistanceToNow(parseISO(post.createdAt))}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-40 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center">
                    <FileText className="h-8 w-8 mb-2 opacity-20" />
                    <p>No posts found matching your filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
