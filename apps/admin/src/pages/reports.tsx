import { useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow, parseISO } from "date-fns";
import { AlertTriangle, Trash2, CheckCircle, ExternalLink, User } from "lucide-react";
import { toast } from "sonner";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useAdminListReports,
  useAdminDismissReport,
  useAdminDeletePost,
  useAdminDeleteComment,
  getAdminListReportsQueryKey,
} from "@workspace/api-client-react";

export default function Reports() {
  const queryClient = useQueryClient();
  const { data: reports, isLoading } = useAdminListReports();
  const refresh = () => queryClient.invalidateQueries({ queryKey: getAdminListReportsQueryKey() });

  const dismiss = useAdminDismissReport();
  const deletePost = useAdminDeletePost();
  const deleteComment = useAdminDeleteComment();

  const dismissMutation = {
    isPending: dismiss.isPending,
    mutate: (id: number) =>
      dismiss.mutate({ id }, { onSuccess: () => { refresh(); toast.success("Report dismissed"); } }),
  };

  const deleteTargetMutation = useMutation({
    mutationFn: async ({ type, id }: { type: string; id: number }) => {
      if (type === "post") await deletePost.mutateAsync({ id: String(id) });
      else await deleteComment.mutateAsync({ id: String(id) });
      return true;
    },
    onSuccess: () => {
      refresh();
      toast.success("Content deleted and reports resolved");
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold tracking-tight">Moderation Reports</h2>
        </div>
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Moderation Reports</h2>
      </div>

      <div className="rounded-md border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Target</TableHead>
              <TableHead>Reporter</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {reports?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No pending reports. Great job!
                </TableCell>
              </TableRow>
            ) : (
              reports?.map((report: any) => (
                <TableRow key={report.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Badge variant="outline" className="w-fit">
                        {report.targetType.toUpperCase()}
                      </Badge>
                      <span className="text-sm font-medium line-clamp-1">
                        {report.targetType === "post" 
                          ? report.post?.title 
                          : report.comment?.body}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span>{report.reporter.displayName}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1 max-w-[200px]">
                      <span className="text-sm font-semibold">{report.reason}</span>
                      {report.details && (
                        <span className="text-xs text-muted-foreground line-clamp-2">
                          {report.details}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge 
                      variant={report.status === "pending" ? "destructive" : "secondary"}
                    >
                      {report.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {formatDistanceToNow(parseISO(report.createdAt), { addSuffix: true })}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="icon"
                        title="Dismiss"
                        onClick={() => dismissMutation.mutate(report.id)}
                        disabled={report.status !== "pending"}
                      >
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="destructive"
                        size="icon"
                        title="Delete Content"
                        onClick={() => {
                          if (confirm(`Are you sure you want to delete this ${report.targetType}?`)) {
                            deleteTargetMutation.mutate({ 
                              type: report.targetType, 
                              id: report.targetId 
                            });
                          }
                        }}
                        disabled={report.status !== "pending"}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
