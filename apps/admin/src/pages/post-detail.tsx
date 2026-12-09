import { useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import {
  useAdminGetPost,
  getAdminGetPostQueryKey,
  useAdminHidePost,
  useAdminRestorePost,
  useAdminDeletePost,
  useAdminDeleteComment,
  getAdminListPostsQueryKey,
  getAdminGetStatsOverviewQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, parseISO, formatDistanceToNow } from "date-fns";
import { ArrowLeft, Flag, Ghost, MessageSquare, ThumbsUp, Trash2, EyeOff, Eye } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { StatusBadge, SectionBadge } from "@/components/status-badge";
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
import { Separator } from "@/components/ui/separator";

export default function PostDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteCommentId, setDeleteCommentId] = useState<number | null>(null);

  const { data, isLoading } = useAdminGetPost(id!, {
    query: { enabled: !!id, queryKey: getAdminGetPostQueryKey(id!) }
  });

  const hideMutation = useAdminHidePost();
  const restoreMutation = useAdminRestorePost();
  const deleteMutation = useAdminDeletePost();
  const deleteCommentMutation = useAdminDeleteComment();

  const handleHide = () => {
    if (!id) return;
    hideMutation.mutate(
      { id: id! },
      {
        onSuccess: (updatedPost) => {
          queryClient.setQueryData(getAdminGetPostQueryKey(id!), (old: any) => 
            old ? { ...old, post: updatedPost } : old
          );
          queryClient.invalidateQueries({ queryKey: getAdminListPostsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getAdminGetStatsOverviewQueryKey() });
          toast.success("Post hidden successfully");
        },
        onError: () => toast.error("Failed to hide post")
      }
    );
  };

  const handleRestore = () => {
    if (!id) return;
    restoreMutation.mutate(
      { id: id! },
      {
        onSuccess: (updatedPost) => {
          queryClient.setQueryData(getAdminGetPostQueryKey(id!), (old: any) => 
            old ? { ...old, post: updatedPost } : old
          );
          queryClient.invalidateQueries({ queryKey: getAdminListPostsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getAdminGetStatsOverviewQueryKey() });
          toast.success("Post restored successfully");
        },
        onError: () => toast.error("Failed to restore post")
      }
    );
  };

  const handleDelete = () => {
    if (!id) return;
    deleteMutation.mutate(
      { id: id! },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getAdminListPostsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getAdminGetStatsOverviewQueryKey() });
          toast.success("Post deleted permanently");
          setLocation("/posts");
        },
        onError: () => toast.error("Failed to delete post")
      }
    );
  };

  const handleDeleteComment = () => {
    if (!deleteCommentId || !id) return;
    deleteCommentMutation.mutate(
      { id: String(deleteCommentId) },
      {
        onSuccess: () => {
          // Remove comment from local cache
          queryClient.setQueryData(getAdminGetPostQueryKey(id!), (old: any) => {
            if (!old) return old;
            return {
              ...old,
              post: { ...old.post, commentCount: old.post.commentCount - 1 },
              comments: old.comments.filter((c: any) => c.id !== deleteCommentId)
            };
          });
          setDeleteCommentId(null);
          toast.success("Comment deleted");
        },
        onError: () => {
          toast.error("Failed to delete comment");
          setDeleteCommentId(null);
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Card>
          <CardHeader>
            <Skeleton className="h-8 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/4" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-2/3" />
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return <div>Post not found</div>;
  }

  const { post, comments } = data;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <Link href="/posts" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm font-medium transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Posts
        </Link>
        <div className="flex items-center gap-2">
          {post.status === "hidden" ? (
            <Button variant="outline" onClick={handleRestore} className="gap-2">
              <Eye className="h-4 w-4" /> Restore
            </Button>
          ) : (
            <Button variant="secondary" onClick={handleHide} className="gap-2">
              <EyeOff className="h-4 w-4" /> Hide
            </Button>
          )}
          <Button variant="destructive" onClick={() => setDeleteDialogOpen(true)} className="gap-2">
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <Card className={`overflow-hidden shadow-sm transition-opacity ${post.status === 'hidden' ? 'opacity-70' : ''}`}>
        <CardHeader className="pb-4">
          <div className="flex justify-between items-start gap-4 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              <SectionBadge section={post.section} label={post.sectionLabel} />
              <StatusBadge status={post.status} type="post" />
              {post.flagCount > 0 && (
                <span className="text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1.5">
                  <Flag className="h-3 w-3" /> {post.flagCount} Flags
                </span>
              )}
            </div>
            <span className="text-sm text-muted-foreground">
              {format(parseISO(post.createdAt), "MMM d, yyyy 'at' h:mm a")}
            </span>
          </div>
          
          <CardTitle className="text-2xl tracking-tight leading-tight mb-4">{post.title}</CardTitle>
          
          <div className="flex items-center gap-3">
            {post.anonymous ? (
              <div className="flex items-center gap-2 text-muted-foreground">
                <Avatar className="h-10 w-10 border border-dashed border-muted-foreground/30 bg-muted/50">
                  <Ghost className="h-5 w-5 m-auto opacity-50" />
                </Avatar>
                <div>
                  <div className="font-medium text-foreground">Anonymous</div>
                  <div className="text-xs">Hidden identity</div>
                </div>
              </div>
            ) : (
              <Link href={`/users/${post.author.id}`} className="flex items-center gap-3 group">
                <Avatar className="h-10 w-10 ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                  <AvatarImage src={post.author.avatarUrl || undefined} />
                  <AvatarFallback>{post.author.name.substring(0, 2)}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-medium text-foreground group-hover:text-primary transition-colors">{post.author.name}</div>
                  <div className="text-xs text-muted-foreground">{post.author.handle}</div>
                </div>
              </Link>
            )}
          </div>
        </CardHeader>
        
        <Separator />
        
        <CardContent className="pt-6 pb-8">
          <div className="prose prose-sm md:prose-base dark:prose-invert max-w-none prose-p:leading-relaxed whitespace-pre-wrap text-foreground/90">
            {post.content}
          </div>
        </CardContent>
        
        <CardFooter className="bg-muted/20 border-t py-4 flex justify-between items-center text-sm text-muted-foreground">
          <div className="flex gap-6">
            <span className="flex items-center gap-2"><ThumbsUp className="h-4 w-4" /> {post.likeCount} Likes</span>
            <span className="flex items-center gap-2"><MessageSquare className="h-4 w-4" /> {post.commentCount} Comments</span>
          </div>
        </CardFooter>
      </Card>

      <div className="space-y-4 pt-4">
        <h3 className="text-lg font-bold flex items-center gap-2">
          <MessageSquare className="h-5 w-5" /> Comments ({comments.length})
        </h3>
        
        {comments.length > 0 ? (
          <div className="space-y-4">
            {comments.map((comment) => (
              <div key={comment.id} className={`p-4 rounded-lg border bg-card shadow-sm flex gap-4 ${comment.status === 'hidden' ? 'opacity-60' : ''}`}>
                {comment.anonymous ? (
                  <Avatar className="h-8 w-8 shrink-0 bg-muted border-dashed border">
                    <Ghost className="h-4 w-4 m-auto opacity-50" />
                  </Avatar>
                ) : (
                  <Link href={`/users/${comment.author.id}`}>
                    <Avatar className="h-8 w-8 shrink-0 hover:ring-2 ring-primary/20 transition-all">
                      <AvatarImage src={comment.author.avatarUrl || undefined} />
                      <AvatarFallback>{comment.author.name.substring(0, 2)}</AvatarFallback>
                    </Avatar>
                  </Link>
                )}
                
                <div className="flex-1 space-y-2">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-2 text-sm">
                      {comment.anonymous ? (
                        <span className="font-medium">Anonymous</span>
                      ) : (
                        <Link href={`/users/${comment.author.id}`} className="font-medium hover:text-primary transition-colors">
                          {comment.author.name}
                        </Link>
                      )}
                      <span className="text-muted-foreground text-xs">• {formatDistanceToNow(parseISO(comment.createdAt))} ago</span>
                      
                      {comment.flagCount > 0 && (
                        <span className="text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[10px] font-medium ml-2">
                          {comment.flagCount} Flags
                        </span>
                      )}
                    </div>
                    
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteCommentId(comment.id)}
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                  
                  <div className="text-sm text-foreground/90 whitespace-pre-wrap">
                    {comment.content}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-12 border rounded-lg bg-card text-muted-foreground shadow-sm">
            <MessageSquare className="h-8 w-8 mx-auto mb-3 opacity-20" />
            <p>No comments on this post yet.</p>
          </div>
        )}
      </div>

      {/* Delete Post Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Post</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to permanently delete this post? This action cannot be undone and all associated comments will be removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Comment Dialog */}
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
            <AlertDialogAction onClick={handleDeleteComment} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Comment
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
