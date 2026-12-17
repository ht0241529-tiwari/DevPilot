import { useState } from "react";
import { SendHorizontal, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
export function ChatComposer({ disabled, streaming, onSend, onStop, }) {
    const [value, setValue] = useState("");
    async function submit() {
        const content = value.trim();
        if (!content || disabled || streaming)
            return;
        setValue("");
        await onSend(content);
    }
    return (<div className="border-t bg-background/90 px-4 py-4 backdrop-blur-xl sm:px-6">
      <div className="mx-auto max-w-4xl space-y-2">
        <div className="rounded-2xl border border-border/80 bg-card p-2 shadow-sm transition-shadow focus-within:border-primary/30 focus-within:shadow-md focus-within:shadow-primary/5">
          <div className="flex items-end gap-2">
          <Textarea value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ask a question about this repository…" disabled={disabled} className="min-h-12 flex-1 resize-none border-0 bg-transparent px-3 py-2.5 shadow-none focus-visible:ring-0" onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void submit();
            }
        }}/>
          {streaming ? (<Button size="icon-lg" variant="secondary" className="rounded-xl" onClick={onStop} aria-label="Stop generating">
              <Square className="size-4"/>
            </Button>) : (<Button size="icon-lg" className="rounded-xl" disabled={disabled || !value.trim()} onClick={() => void submit()} aria-label="Send message">
              {disabled ? <Spinner /> : <SendHorizontal />}
            </Button>)}
          </div>
        </div>
        <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-1 text-[11px] text-muted-foreground">
          <span>Answers are generated from indexed repository code. Check citations for source context.</span>
          <span className="hidden sm:inline">Press <Kbd>Enter</Kbd> to send · <Kbd>Shift</Kbd> + <Kbd>Enter</Kbd> for a new line</span>
        </p>
      </div>
    </div>);
}
