import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FolderGit2, LoaderCircle } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { RepoCard } from "@/components/dashboard/repo-card";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useRefreshRepos, useRepos } from "@/hooks/use-repos";
export function RepoDashboard() {
    const reposQuery = useRepos();
    const repos = reposQuery.data ?? [];
    const refresh = useRefreshRepos();
    const initialSyncStarted = useRef(false);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("ALL");
    const [visibility, setVisibility] = useState("all");
    useEffect(() => {
        if (!reposQuery.isSuccess || repos.length > 0 || initialSyncStarted.current) {
            return;
        }
        initialSyncStarted.current = true;
        refresh.mutate();
    }, [reposQuery.isSuccess, repos.length, refresh]);
    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return repos.filter((repo) => {
            if (status !== "ALL" && repo.indexStatus !== status)
                return false;
            if (visibility === "private" && !repo.isPrivate)
                return false;
            if (visibility === "public" && repo.isPrivate)
                return false;
            if (!q)
                return true;
            return (repo.fullName.toLowerCase().includes(q) ||
                (repo.description ?? "").toLowerCase().includes(q) ||
                (repo.language ?? "").toLowerCase().includes(q));
        });
    }, [repos, search, status, visibility]);
    const readyCount = repos.filter((r) => r.indexStatus === "READY").length;
    const indexingCount = repos.filter((r) => r.indexStatus === "INDEXING").length;
    const failedCount = repos.filter((r) => r.indexStatus === "FAILED").length;
    const workspaceStats = [
        { label: "Repositories", value: repos.length, icon: FolderGit2, tone: "text-foreground bg-muted" },
        { label: "Ready to chat", value: readyCount, icon: CheckCircle2, tone: "text-emerald-700 bg-emerald-500/10 dark:text-emerald-300" },
        { label: "Indexing", value: indexingCount, icon: LoaderCircle, tone: "text-primary bg-primary/10" },
        { label: "Needs attention", value: failedCount, icon: AlertTriangle, tone: failedCount ? "text-destructive bg-destructive/10" : "text-muted-foreground bg-muted" },
    ];
    return (<div className="flex min-h-full flex-col">
      <DashboardHeader search={search} onSearchChange={setSearch} visibility={visibility} onVisibilityChange={setVisibility} status={status} onStatusChange={setStatus} totalCount={repos.length} readyCount={readyCount} onSync={() => refresh.mutate()} isSyncing={refresh.isPending || reposQuery.isFetching}/>

      <div className="flex flex-1 flex-col gap-6 bg-muted/20 p-4 md:p-7">
        <div className="mx-auto grid w-full max-w-[1600px] grid-cols-2 gap-3 xl:grid-cols-4">
          {workspaceStats.map(({ label, value, icon: Icon, tone }) => (<div key={label} className="flex min-w-0 items-center gap-3.5 rounded-2xl border border-border/70 bg-card px-4 py-4 shadow-sm shadow-foreground/[0.025] transition-shadow hover:shadow-md sm:px-5">
            <div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon className={`size-[18px] ${label === "Indexing" && indexingCount > 0 ? "animate-spin" : ""}`} /></div>
            <div className="min-w-0"><p className="truncate text-xs text-muted-foreground">{label}</p><p className="mt-0.5 text-lg font-semibold tabular-nums leading-none">{reposQuery.isLoading ? "—" : value}</p></div>
          </div>))}
        </div>

        {repos.length > 0 && (<div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="font-heading text-lg font-semibold tracking-tight">Your repositories</h2><p className="mt-1 text-sm text-muted-foreground">Open an indexed codebase or prepare another repository for chat.</p></div><span className="w-fit rounded-full border bg-background/70 px-3 py-1 text-xs font-medium text-muted-foreground">Showing {filtered.length} of {repos.length}</span></div>)}

        {reposQuery.isSuccess && repos.length === 0 && refresh.isPending && (<div className="flex items-center gap-3 rounded-2xl border bg-card px-6 py-8 text-sm text-muted-foreground"><LoaderCircle className="size-4 animate-spin text-primary" /> Loading your GitHub repositories. You can use the dashboard while this finishes.</div>)}

        {reposQuery.isSuccess && repos.length === 0 && !refresh.isPending && (<div className="flex flex-col gap-4 rounded-2xl border border-dashed bg-card px-6 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <div className="flex items-start gap-4"><div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><FolderGit2 className="size-5" /></div><div><h2 className="font-heading text-base font-semibold">Connect your repositories</h2><p className="mt-1 max-w-xl text-sm leading-6 text-muted-foreground">Sync from GitHub to choose a codebase, index its files, and start asking questions with source citations.</p></div></div>
          <Button onClick={() => refresh.mutate()} disabled={refresh.isPending} className="shrink-0">Sync GitHub repositories</Button>
        </div>)}

        {reposQuery.isLoading && (<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (<Skeleton key={i} className="h-64 rounded-2xl"/>))}
          </div>)}

        {reposQuery.isError && (<Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderGit2 />
              </EmptyMedia>
              <EmptyTitle>Couldn’t load repositories</EmptyTitle>
              <EmptyDescription>
                {reposQuery.error.message}
              </EmptyDescription>
            </EmptyHeader>
            <Button onClick={() => void reposQuery.refetch()}>Try again</Button>
          </Empty>)}

        {reposQuery.isSuccess && repos.length > 0 && filtered.length === 0 && (<Empty className="rounded-2xl border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FolderGit2 />
              </EmptyMedia>
              <EmptyTitle>No repositories match</EmptyTitle>
              <EmptyDescription>
                Try clearing filters or syncing again.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>)}

        {reposQuery.isSuccess && filtered.length > 0 && (<div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((repo) => (<RepoCard key={repo.id} repo={repo}/>))}
          </div>)}
      </div>
    </div>);
}
