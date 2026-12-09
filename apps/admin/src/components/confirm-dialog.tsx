import type { ReactNode } from "react";
import { toast } from "sonner";
import { useAdminDeleteComment } from "@workspace/api-client-react";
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

/** A destructive confirmation; `children` adds fields between text and buttons. */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  children?: ReactNode;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** Confirms and deletes one comment; `onDeleted` updates the caller's data. */
export function DeleteCommentDialog({
  commentId,
  onClose,
  onDeleted,
}: {
  commentId: number | null;
  onClose: () => void;
  onDeleted: (commentId: number) => void;
}) {
  const deleteComment = useAdminDeleteComment();
  const confirm = () => {
    if (!commentId) return;
    deleteComment.mutate(
      { id: String(commentId) },
      {
        onSuccess: () => {
          onDeleted(commentId);
          toast.success("Comment deleted");
        },
        onError: () => toast.error("Failed to delete comment"),
        onSettled: onClose,
      },
    );
  };
  return (
    <ConfirmDialog
      open={commentId != null}
      onOpenChange={(open) => !open && onClose()}
      title="Delete Comment"
      description="Are you sure you want to delete this comment? This action cannot be undone."
      confirmLabel="Delete Comment"
      onConfirm={confirm}
    />
  );
}
