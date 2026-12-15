import { AlertCircle, Ban, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, } from "@/components/ui/empty";
import { Progress } from "@/components/ui/progress";
import { getRepoProgress, useCancelIndexing, useStartIndexing } from "@/hooks/use-repos";
export function IndexingState({ repo, status, }) {
    const indexMutation = useStartIndexing();
    const cancelMutation = useCancelIndexing();
    const filesProcessed = status?.filesProcessed ?? repo.filesProcessed;
    const filesTotal = status?.filesTotal ?? repo.filesTotal;
    const chunkCount = status?.chunkCount ?? repo.chunkCount;
    const progress = getRepoProgress({ filesProcessed, filesTotal });
    const indexStatus = status?.indexStatus ?? repo.indexStatus;
    const errorMessage = status?.errorMessage ?? repo.errorMessage;
    if (indexStatus === "FAILED" || indexStatus === "CANCELLED") {
        return (<Empty className="h-full border-0">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <AlertCircle className="text-destructive"/>
          </EmptyMedia>
          <EmptyTitle>{indexStatus === "CANCELLED" ? "Indexing cancelled" : "Indexing failed"}</EmptyTitle>
          <EmptyDescription>
            {errorMessage || (indexStatus === "CANCELLED" ? "Indexing was stopped." : "Something went wrong while indexing this repository.")}
          </EmptyDescription>
        </EmptyHeader>
        <Button onClick={() => indexMutation.mutate(repo.id)} disabled={indexMutation.isPending}>
          <RotateCcw data-icon="inline-start"/>
          Index again
        </Button>
      </Empty>);
    }
    return (<Empty className="h-full border-0">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Loader2 className="animate-spin"/>
        </EmptyMedia>
        <EmptyTitle>Indexing {repo.fullName}</EmptyTitle>
        <EmptyDescription>
          {filesTotal > 0
            ? `${filesProcessed} of ${filesTotal} files · ${chunkCount} chunks embedded`
            : "Fetching repository files and preparing embeddings…"}
        </EmptyDescription>
      </EmptyHeader>
      <div className="w-full max-w-sm space-y-2">
        {indexStatus === "INDEXING" && (<Button variant="outline" onClick={() => cancelMutation.mutate(repo.id)} disabled={cancelMutation.isPending}><Ban data-icon="inline-start"/> Stop indexing</Button>)}
        <Progress value={Math.max(progress, filesTotal ? progress : 12)}/>
        <p className="text-center text-xs text-muted-foreground">
          You can leave this page open — chat unlocks when indexing finishes.
        </p>
      </div>
    </Empty>);
}
