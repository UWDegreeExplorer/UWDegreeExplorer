import { useState } from "react";
import { useParams, Link } from "wouter";
import {
  useAdminGetUser,
  useAdminBlockUser,
  useAdminUnblockUser,
  getAdminGetUserQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format, parseISO, formatDistanceToNow } from "date-fns";
import { ArrowLeft, ShieldAlert, ShieldCheck, Mail, Calendar, Clock, AlertTriangle, MessageSquare, FileText } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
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
import { Textarea } from "@/components/ui/textarea";

export default function UserDetail() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [blockDialogOpen, setBlockDialogOpen] = useState(false);
  const [blockReason, setBlockReason] = useState("");

  const { data, isLoading } = useAdminGetUser(id!, {
    query: { enabled: !!id, queryKey: getAdminGetUserQueryKey(id!) }
  });

  const blockMutation = useAdminBlockUser();
  const unblockMutation = useAdminUnblockUser();

  const handleBlock = () => {
    if (!id) return;
    blockMutation.mutate(
      { id: id!, params: { reason: blockReason } },
      {
        onSuccess: (updatedUser) => {
          queryClient.setQueryData(getAdminGetUserQueryKey(id!), (old: any) => 
            old ? { ...old, user: updatedUser } : old
          );
          setBlockDialogOpen(false);
          toast.success("User blocked successfully");
        },
        onError: () => {
          toast.error("Failed to block user");
        }
      }
    );
  };

  const handleUnblock = () => {
    if (!id) return;
    unblockMutation.mutate(
      { id: id! },
      {
        onSuccess: (updatedUser) => {
          queryClient.setQueryData(getAdminGetUserQueryKey(id!), (old: any) => 
            old ? { ...old, user: updatedUser } : old
          );
          toast.success("User unblocked successfully");
        },
        onError: () => {
          toast.error("Failed to unblock user");
        }
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Card>
          <CardContent className="p-6">
            <div className="flex gap-6">
              <Skeleton className="h-24 w-24 rounded-full" />
              <div className="space-y-3 flex-1">
                <Skeleton className="h-8 w-1/3" />
                <Skeleton className="h-4 w-1/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!data) {
    return <div>User not found</div>;
  }

  const { user, recentPosts, recentComments } = data;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/users" className="text-muted-foreground hover:text-foreground inline-flex items-center gap-2 text-sm font-medium mb-4 transition-colors">
          <ArrowLeft className="h-4 w-4" />
          Back to Users
        </Link>
      </div>

      <Card className="overflow-hidden border-t-4 border-t-primary shadow-sm">
        <CardContent className="p-6 sm:p-8">
          <div className="flex flex-col md:flex-row gap-6 md:gap-8 justify-between items-start md:items-center">
            <div className="flex items-center gap-6">
              <Avatar className="h-20 w-20 sm:h-24 sm:w-24 ring-4 ring-background shadow-sm">
                <AvatarImage src={user.avatarUrl || undefined} />
                <AvatarFallback className="text-2xl">{user.name.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-foreground">{user.name}</h1>
                  <StatusBadge status={user.status} type="user" />
                  {user.role === "admin" && (
                    <span className="bg-destructive/10 text-destructive text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                      <ShieldAlert className="h-3 w-3" /> Admin
                    </span>
                  )}
                  {user.role === "moderator" && (
                    <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                      <ShieldCheck className="h-3 w-3" /> Mod
                    </span>
                  )}
                </div>
                <p className="text-muted-foreground">{user.handle}</p>
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mt-3">
                  <div className="flex items-center gap-1.5"><Mail className="h-4 w-4" /> {user.email}</div>
                  <div className="flex items-center gap-1.5"><Calendar className="h-4 w-4" /> Joined {format(parseISO(user.joinedAt), "MMM d, yyyy")}</div>
                  {user.lastSeenAt && (
                    <div className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Last seen {formatDistanceToNow(parseISO(user.lastSeenAt))} ago</div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2 min-w-[140px]">
              {user.status === "active" ? (
                <Button 
                  variant="destructive" 
                  onClick={() => setBlockDialogOpen(true)}
                  disabled={user.role === "admin"}
                >
                  Block User
                </Button>
              ) : (
                <Button variant="outline" onClick={handleUnblock}>
                  Unblock User
                </Button>
              )}
            </div>
          </div>

          {user.status === "blocked" && user.blockedReason && (
            <div className="mt-6 bg-destructive/5 border border-destructive/20 rounded-md p-4 flex items-start gap-3 text-destructive-foreground">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm text-destructive">Blocked Reason</p>
                <p className="text-sm mt-1">{user.blockedReason}</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4 mt-8 pt-8 border-t">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground font-medium">Total Posts</p>
              <p className="text-2xl font-semibold">{user.postCount}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground font-medium">Total Comments</p>
              <p className="text-2xl font-semibold">{user.commentCount}</p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground font-medium">Flags Received</p>
              <p className={`text-2xl font-semibold ${user.flagCount > 0 ? "text-amber-600" : ""}`}>
                {user.flagCount}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-muted-foreground" />
              Recent Posts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentPosts.length > 0 ? (
              <div className="space-y-4">
                {recentPosts.map(post => (
                  <div key={post.id} className="flex flex-col gap-2 pb-4 border-b last:border-0 last:pb-0">
                    <div className="flex justify-between items-start gap-4">
                      <Link href={`/posts/${post.id}`} className="font-medium hover:text-primary transition-colors line-clamp-1">
                        {post.title}
                      </Link>
                      <StatusBadge status={post.status} type="post" className="shrink-0 text-[10px] px-1.5 h-5" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <SectionBadge section={post.section} label={post.sectionLabel} className="text-[10px] h-5" />
                      <span>•</span>
                      <span>{formatDistanceToNow(parseISO(post.createdAt))} ago</span>
                      <span>•</span>
                      <span className="flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {post.commentCount}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground text-sm">
                No recent posts
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-sm">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <MessageSquare className="h-5 w-5 text-muted-foreground" />
              Recent Comments
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentComments.length > 0 ? (
              <div className="space-y-4">
                {recentComments.map(comment => (
                  <div key={comment.id} className="flex flex-col gap-2 pb-4 border-b last:border-0 last:pb-0">
                    <div className="flex justify-between items-start gap-4">
                      <p className="text-sm line-clamp-2 text-foreground/90">{comment.content}</p>
                      <StatusBadge status={comment.status} type="comment" className="shrink-0 text-[10px] px-1.5 h-5" />
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>On: <Link href={`/posts/${comment.postId}`} className="hover:text-primary transition-colors underline decoration-dotted underline-offset-2">{comment.postTitle}</Link></span>
                      <span>•</span>
                      <span>{formatDistanceToNow(parseISO(comment.createdAt))} ago</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground text-sm">
                No recent comments
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <AlertDialog open={blockDialogOpen} onOpenChange={setBlockDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Block User</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to block {user.name}? They will no longer be able to post or comment.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="my-4">
            <label className="text-sm font-medium mb-1 block">Reason (Optional)</label>
            <Textarea 
              placeholder="e.g. Repeated spam in Carpool section" 
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              className="resize-none"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleBlock} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Block User
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
