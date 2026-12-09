import { useLocation } from "wouter";
import {
  useGetCurrentUser,
  useListDrafts,
  getListDraftsQueryKey,
  deleteDraft,
  type Section,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { FileEdit, Trash2 } from "lucide-react";
import { SECTION_LABELS } from "@/lib/constants";
import { relTime, excerpt } from "@/lib/utils";
import { ReplyComposer } from "./PostDetailPane";
import { ListPanel } from "@/components/list/ListPanel";
import { EmptyState } from "@/components/list/EmptyState";
import type { ListViewProps } from "./list/types";

/** Saved post and comment drafts, with edit and discard actions. */
export function DraftsView({ onSelect, search, onSearchChange }: ListViewProps) {
  const { data: currentUserData } = useGetCurrentUser();
  const currentUser = currentUserData?.user;
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { data: drafts, isLoading, isFetching } = useListDrafts();

  return (
    <ListPanel
      title={null}
      search={search}
      onSearchChange={onSearchChange}
      isLoading={isLoading}
      isFetching={isFetching}
      itemCount={drafts?.length ?? 0}
    >
      <ul className="divide-y divide-border">
        {Array.isArray(drafts) && drafts.map((d) => {
          const isCommentDraft = !!d.postId;
          return (
            <li key={d.id} className="px-6 py-5 hover:bg-accent/30 transition-colors">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant={isCommentDraft ? "secondary" : "outline"} className="text-[10px] uppercase font-bold tracking-tight">
                  {isCommentDraft ? "Comment Draft" : (d.section ? SECTION_LABELS[d.section as Section] : "No Section")}
                </Badge>
                <span className="text-[11px] text-muted-foreground ml-auto">Saved {relTime(d.updatedAt)}</span>
              </div>

              {isCommentDraft && (
                <div className="text-[10px] text-muted-foreground mb-1 uppercase tracking-wider font-bold">
                  Draft for: <span className="text-primary underline cursor-pointer" onClick={() => onSelect(d.postId!)}>{d.postTitle}</span>
                </div>
              )}

              <h3 className="font-serif text-[17px] font-semibold leading-tight text-foreground mb-2">
                {d.title || (isCommentDraft ? "Comment Reply" : "(Untitled Draft)")}
              </h3>
              <p className="text-sm text-muted-foreground line-clamp-3 leading-relaxed mb-4 italic">
                {d.body ? excerpt(d.body, 150) : "No content yet..."}
              </p>
              <div className="flex items-center gap-3">
                {isCommentDraft ? (
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="default" className="h-8 gap-1.5">
                        <FileEdit className="w-3.5 h-3.5" />
                        Edit & Post
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-xl">
                      <DialogHeader>
                        <DialogTitle>Edit Comment Draft</DialogTitle>
                        <DialogDescription>
                          Continuing your reply to: {d.postTitle}
                        </DialogDescription>
                      </DialogHeader>
                      <div className="py-4">
                        <ReplyComposer
                          postId={d.postId!}
                          parentId={d.parentId ?? null}
                          isAnonymousMode={currentUser?.isAdmin ? false : d.isAnonymous}
                          initialBody={d.body ?? undefined}
                          draftId={d.id}
                          onDone={() => {
                            queryClient.invalidateQueries({ queryKey: getListDraftsQueryKey() });
                          }}
                        />
                      </div>
                    </DialogContent>
                  </Dialog>
                ) : (
                  <Button
                    size="sm"
                    variant="default"
                    className="h-8 gap-1.5"
                    onClick={() => setLocation(`/new?draftId=${d.id}`)}
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    Edit
                  </Button>
                )}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="sm" variant="ghost" className="h-8 gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-3.5 h-3.5" />
                      Discard
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Discard Draft?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This will permanently delete this draft. You cannot undo this action.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Keep Draft</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive hover:bg-destructive/90"
                        onClick={async () => {
                          await deleteDraft(d.id);
                          queryClient.invalidateQueries({ queryKey: getListDraftsQueryKey() });
                          toast({ title: "Draft discarded" });
                        }}
                      >
                        Discard
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </li>
          );
        })}
        {drafts?.length === 0 && <EmptyState message="No drafts saved" />}
      </ul>
    </ListPanel>
  );
}
