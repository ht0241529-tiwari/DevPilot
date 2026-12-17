import { formatDistanceToNow } from "date-fns";
import { FolderGit2, GitBranch, Plus, RotateCcw } from "lucide-react";
import { IndexStatusBadge } from "@/components/dashboard/repo-status";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { useChatSessions, useCreateChatSession, } from "@/hooks/use-chat";
import { useStartIndexing } from "@/hooks/use-repos";
import { cn } from "@/lib/utils";
export function ChatSidebar({ repo, sessionId, onSelectSession, }) {
    const ready = repo.indexStatus === "READY";
    const sessionsQuery = useChatSessions(repo.id, ready);
    const createSession = useCreateChatSession(repo.id);
    const reindex = useStartIndexing();
    return (<aside className="flex min-h-[240px] w-full flex-col border-b bg-sidebar/30 md:min-h-0 md:w-72 md:border-r md:border-b-0">
      <div className="space-y-4 p-4">
        <div className="flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border bg-background text-primary shadow-sm"><FolderGit2 className="size-4" /></div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <p className="truncate text-sm font-semibold" title={repo.fullName}>{repo.fullName}</p>
            <div className="flex flex-wrap items-center gap-2">
              <IndexStatusBadge status={repo.indexStatus}/>
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><GitBranch className="size-3" />{repo.defaultBranch}</span>
              {repo.isPrivate && (<span className="rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground">Private</span>)}
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button size="sm" className="h-9 flex-1 rounded-lg" disabled={!ready || createSession.isPending} onClick={() => createSession.mutate("New chat", {
            onSuccess: (session) => onSelectSession(session.id),
        })}>
            <Plus data-icon="inline-start"/>
            New chat
          </Button>
          <Button size="icon-sm" variant="outline" className="rounded-lg bg-background" disabled={reindex.isPending || repo.indexStatus === "INDEXING"} onClick={() => reindex.mutate(repo.id)} aria-label="Re-index repository" title="Re-index repository">
            <RotateCcw />
          </Button>
        </div>
      </div>

      <Separator className="opacity-70" />

      <div className="flex items-center justify-between px-4 pb-2 pt-4">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Chat history</span>
        {sessionsQuery.data && <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] tabular-nums text-muted-foreground">{sessionsQuery.data.length}</span>}
      </div>

      <ScrollArea className="min-h-0 flex-1">
        <div className="space-y-1 px-2 pb-4">
          {!ready && (<p className="px-2 text-xs text-muted-foreground">
              Sessions unlock after indexing completes.
            </p>)}

          {sessionsQuery.isLoading &&
            Array.from({ length: 3 }).map((_, i) => (<Skeleton key={i} className="h-12 rounded-xl"/>))}

          {sessionsQuery.data?.map((session) => (<button key={session.id} type="button" onClick={() => onSelectSession(session.id)} className={cn("w-full rounded-lg border border-transparent px-3 py-2.5 text-left transition-colors hover:bg-muted/80", sessionId === session.id && "border-primary/15 bg-primary/5 shadow-sm")}>
              <p className="truncate text-sm font-medium">{session.title}</p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(session.createdAt), {
                addSuffix: true,
            })}
              </p>
            </button>))}

          {ready && sessionsQuery.isSuccess && sessionsQuery.data.length === 0 && (<p className="px-2 text-xs text-muted-foreground">
              No chats yet. Start one to begin.
            </p>)}
        </div>
      </ScrollArea>
    </aside>);
}
