import { Bot, CircleHelp, UserRound } from "lucide-react";
import { useEffect, useRef } from "react";
import { ChatMarkdown } from "@/components/chat/chat-markdown";
import { CitationChips } from "@/components/chat/citation-chips";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageAvatar, MessageContent, MessageFooter, MessageGroup, } from "@/components/ui/message";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
export function ChatMessages({ repo, messages, streamText, isLoading, onPrompt }) {
    const bottomRef = useRef(null);
    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, streamText]);
    if (isLoading) {
        return (<div className="flex flex-1 flex-col gap-4 p-6">
        <Skeleton className="h-16 w-2/3 rounded-3xl"/>
        <Skeleton className="ml-auto h-12 w-1/2 rounded-3xl"/>
        <Skeleton className="h-24 w-3/4 rounded-3xl"/>
      </div>);
    }
    return (<ScrollArea className="min-h-0 flex-1 overflow-hidden">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 py-8 sm:px-7">
        {messages.length === 0 && !streamText && (<div className="mx-auto my-auto w-full max-w-2xl rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><CircleHelp className="size-5" /></div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.14em] text-primary">Repository assistant</p>
            <h2 className="mt-2 font-heading text-2xl font-semibold tracking-tight">Start with a question.</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">Ask about <span className="font-medium text-foreground">{repo.name}</span>. DevPilot will search the indexed code and include source files with its answer.</p>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              {["How is authentication handled?", "Explain the indexing flow", "Where are API errors mapped?", "How does chat retrieve code context?"].map((prompt) => (<button key={prompt} type="button" onClick={() => onPrompt?.(prompt)} className="rounded-xl border bg-background px-3.5 py-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:bg-primary/[0.03] hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">{prompt}</button>))}
            </div>
          </div>)}

        <MessageGroup>
          {messages.map((message) => {
            const isUser = message.role === "USER";
            return (<Message key={message.id} align={isUser ? "end" : "start"}>
                <MessageAvatar>
                  <Avatar className="size-8">
                    <AvatarFallback className={cn(isUser
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted")}>
                      {isUser ? (<UserRound className="size-4"/>) : (<Bot className="size-4"/>)}
                    </AvatarFallback>
                  </Avatar>
                </MessageAvatar>
                <MessageContent>
                  <Bubble variant={isUser ? "default" : "muted"} align={isUser ? "end" : "start"} className={cn(!isUser && "max-w-full border border-border/70 bg-card shadow-sm")}>
                    <BubbleContent className={cn(!isUser && "w-full max-w-full px-4 py-3.5 leading-7")}>
                      {isUser ? (<span className="whitespace-pre-wrap">
                          {message.content}
                        </span>) : (<ChatMarkdown content={message.content}/>)}
                    </BubbleContent>
                  </Bubble>
                  {!isUser && message.citations?.length > 0 && (<MessageFooter>
                      <CitationChips repo={repo} citations={message.citations}/>
                    </MessageFooter>)}
                </MessageContent>
              </Message>);
        })}

          {streamText && (<Message align="start">
              <MessageAvatar>
                <Avatar className="size-8">
                  <AvatarFallback className="bg-muted">
                    <Bot className="size-4"/>
                  </AvatarFallback>
                </Avatar>
              </MessageAvatar>
              <MessageContent>
                <Bubble variant="muted" align="start" className="max-w-full">
                  <BubbleContent className="w-full max-w-full px-4 py-3">
                    <ChatMarkdown content={streamText} isStreaming/>
                    <span className="ml-0.5 inline-block h-4 w-1.5 animate-pulse rounded-sm bg-foreground/50 align-middle"/>
                  </BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>)}
        </MessageGroup>
        <div ref={bottomRef}/>
      </div>
    </ScrollArea>);
}
