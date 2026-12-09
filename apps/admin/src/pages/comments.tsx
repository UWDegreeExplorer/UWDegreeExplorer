import { useState } from "react";
import {
  useAdminListComments,
  useAdminDeleteComment,
  getAdminListCommentsQueryKey,
  AdminListCommentsStatus,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import { formatDistanceToNow, parseISO } from "date-fns";
import { Search, MessageCircle, Flag, Ghost, Trash2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge, SectionBadge } from "@/components/status-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function Comments() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<AdminListCommentsStatus>(AdminListCommentsStatus.all);
  const [deleteCommentId, setDeleteCommentId] = useState<number | null>(null);

  const { data, isLoading } = useAdminListComments({
    search: search || undefined,
    status: status !== AdminListCommentsStatus.all ? status : undefined,
    limit: 50
  });

  const deleteMutation = useAdminDeleteComment();

  const handleDelete = () => {
    if (!deleteCommentId) return;
    deleteMutation.mutate(
      { id: deleteCommentId.toString() },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAdminListCommentsQueryKey() });
          setDeleteCommentId(null);
          toast.success("Comment deleted successfully");
        },
        onError: () => {
          toast.error("Failed to delete comment");
          setDeleteCommentId(null);
        }
      }
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Comments</h1>
        <p className="text-muted-foreground">Moderate community replies and discussions.</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 items-center bg-card p-4 rounded-lg border shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search comment text..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <Select value={status} onValueChange={(val) => setStatus(val as AdminListCommentsStatus)}>
            <SelectTrigger className="w-[140px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="visible">Visible</SelectItem>
              <SelectItem value="flagged">Flagged</SelectItem>
              <SelectItem value="hidden">Hidden</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-md border bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-[40%]">Comment</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Context</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-10 w-full" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-16" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : data?.items && data.items.length > 0 ? (
              data.items.map((comment) => (
                <TableRow key={comment.id} className={`hover:bg-muted/30 transition-colors ${comment.status === 'hidden' ? 'opacity-60' : ''}`}>
                  <TableCell>
                    <div className="text-sm text-foreground/90 line-clamp-2">{comment.content}</div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1.5">
                      <span>{formatDistanceToNow(parseISO(comment.createdAt))} ago</span>
                      {comment.flagCount > 0 && (
                        <span className="flex items-center gap-1 text-amber-600 font-medium bg-amber-50 px-1.5 py-0.5 rounded">
                          <Flag className="h-3 w-3" /> {comment.flagCount} Flags
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {comment.anonymous ? (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <div className="bg-muted p-1 rounded-full"><Ghost className="h-3.5 w-3.5" /></div>
                        Anonymous
                      </div>
                    ) : (
                      <Link href={`/users/${comment.author.id}`} className="flex items-center gap-2 hover:text-primary transition-colors w-fit">
                        <Avatar className="h-6 w-6">
                          <AvatarImage src={comment.author.avatarUrl || undefined} />
                          <AvatarFallback className="text-[10px]">{comment.author.name.substring(0, 2)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{comment.author.name}</span>
                      </Link>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="space-y-1">
                      <SectionBadge section={comment.section} className="text-[10px]" />
                      <div className="text-xs">
                        <span className="text-muted-foreground">On: </span>
                        <Link href={`/posts/${comment.postId}`} className="hover:text-primary transition-colors underline decoration-dotted underline-offset-2 line-clamp-1">
                          {comment.postTitle}
                        </Link>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={comment.status} type="comment" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="text-muted-foreground hover:text-destructive hover:bg-destructive/10 -mr-2"
                      onClick={() => setDeleteCommentId(comment.id)}
                      title="Delete Comment"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-40 text-center text-muted-foreground">
                  <div className="flex flex-col items-center justify-center">
                    <MessageCircle className="h-8 w-8 mb-2 opacity-20" />
                    <p>No comments found matching your filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <AlertDialog open={!!deleteCommentId} onOpenChange={(open) => !open && setDeleteCommentId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Comment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this comment? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Comment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
