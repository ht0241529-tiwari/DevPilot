import Link from "@/lib/link";
import { ArrowRight, Braces, Check, Code2, FileCode2, FolderGit2, GitBranch, MessageSquareCode, Sparkles } from "lucide-react";
import { GitHubIcon } from "@/components/icons/github-icon";
import { BrandMark } from "@/components/layout/app-shell";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getGithubLoginUrl } from "@/api/auth.api";

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[42rem] lg:ml-auto">
      <div className="absolute -inset-8 rounded-[2.5rem] bg-primary/15 blur-3xl" />
      <div className="absolute -right-3 -top-5 z-10 hidden items-center gap-2 rounded-xl border bg-card/95 px-3 py-2 shadow-lg shadow-foreground/10 sm:flex">
        <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary"><Check className="size-3.5" /></span>
        <span><span className="block text-[10px] font-semibold">Repository indexed</span><span className="block text-[9px] text-muted-foreground">Ready for questions</span></span>
      </div>
      <div className="relative overflow-hidden rounded-[1.35rem] border bg-card shadow-2xl shadow-foreground/10 ring-1 ring-foreground/5">
        <div className="flex h-11 items-center justify-between border-b bg-background/80 px-3.5 sm:px-4">
          <div className="flex items-center gap-2.5">
            <div className="flex gap-1"><span className="size-1.5 rounded-full bg-rose-400/80" /><span className="size-1.5 rounded-full bg-amber-400/80" /><span className="size-1.5 rounded-full bg-emerald-400/80" /></div>
            <span className="mx-1 h-4 w-px bg-border" />
            <div className="flex items-center gap-2"><div className="flex size-6 items-center justify-center rounded-md bg-primary/10 text-primary"><Code2 className="size-3" /></div><span className="text-[11px] font-semibold">acme / storefront</span><span className="hidden items-center gap-1 text-[10px] text-muted-foreground sm:inline-flex"><GitBranch className="size-3" /> main</span></div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-medium text-emerald-700 dark:text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-500" /> Synced</span>
        </div>
        <div className="grid min-h-[23rem] sm:grid-cols-[9.5rem_1fr]">
          <aside className="hidden border-r bg-muted/20 p-3 sm:block">
            <div className="mb-4 flex items-center justify-between px-1"><span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Workspace</span><span className="text-[9px] text-muted-foreground">...</span></div>
            <div className="mb-4 flex items-center gap-2 rounded-lg bg-primary/10 px-2 py-2 text-[10px] font-medium text-primary"><FolderGit2 className="size-3.5" /> storefront</div>
            <div className="mb-2 flex items-center justify-between px-1"><span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Recent chats</span><span className="text-[9px] text-muted-foreground">3</span></div>
            <div className="space-y-1 text-[10px] text-muted-foreground"><p className="rounded-md border border-primary/10 bg-background px-2 py-1.5 font-medium text-foreground shadow-sm">Checkout flow</p><p className="px-2 py-1.5">API authentication</p><p className="px-2 py-1.5">Order validation</p></div>
            <div className="mt-6 rounded-xl border bg-background p-2.5"><div className="flex items-center gap-1.5 text-[9px] text-muted-foreground"><Sparkles className="size-3 text-primary" /> INDEX STATUS</div><p className="mt-2 text-[11px] font-semibold">248 files ready</p><div className="mt-2 h-1 overflow-hidden rounded-full bg-muted"><div className="h-full w-full rounded-full bg-primary" /></div><p className="mt-1.5 text-[9px] text-muted-foreground">Last synced just now</p></div>
          </aside>
          <div className="flex min-w-0 flex-col bg-[linear-gradient(180deg,oklch(from_var(--primary)_l_c_h/0.025),transparent_35%)] p-3.5 sm:p-4">
            <div className="mb-4 flex items-center justify-between border-b pb-3"><div className="flex items-center gap-2"><div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary"><MessageSquareCode className="size-3.5" /></div><div><p className="text-[10px] font-semibold">Repository chat</p><p className="text-[9px] text-muted-foreground">Ask questions about your code</p></div></div><span className="rounded-md border bg-background px-2 py-1 text-[9px] text-muted-foreground">New chat +</span></div>
            <div className="ml-auto flex max-w-[85%] items-start gap-2"><div className="rounded-2xl rounded-tr-sm bg-primary px-3 py-2.5 text-[10px] leading-[1.6] text-primary-foreground shadow-sm">Where is checkout validation handled, and what happens before an order is created?</div><div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-[9px] font-semibold">Y</div></div>
            <div className="mt-3 flex items-start gap-2">
              <div className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/20"><Sparkles className="size-3" /></div>
              <div className="min-w-0 flex-1">
                <div className="mb-2 flex flex-wrap items-center gap-1.5"><span className="text-[10px] font-semibold">DevPilot</span><span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[8px] font-medium text-primary">Code-grounded</span><span className="ml-auto text-[8px] text-muted-foreground">3 files searched</span></div>
                <div className="rounded-xl rounded-tl-sm border bg-background p-3 shadow-sm">
                  <p className="text-[10px] leading-[1.65] text-foreground">Checkout validation happens in <span className="rounded bg-primary/10 px-1 font-mono text-[9px] text-primary">checkout.ts</span> before the order service is called.</p>
                  <div className="mt-2.5 rounded-lg border bg-muted/30 p-2.5">
                    <p className="mb-1.5 text-[9px] font-semibold text-foreground">The flow</p>
                    <div className="space-y-1 text-[9px] leading-4 text-muted-foreground"><p><span className="mr-2 font-mono text-primary">01</span>Validate cart items and customer details</p><p><span className="mr-2 font-mono text-primary">02</span>Create the order after validation passes</p></div>
                    <div className="mt-2 overflow-hidden rounded-md border bg-background px-2 py-1.5 font-mono text-[8px] leading-4"><p><span className="mr-2 text-muted-foreground/60">42</span><span className="text-violet-600 dark:text-violet-300">const</span> result = <span className="text-sky-700 dark:text-sky-300">validateCheckout</span>(cart);</p><p><span className="mr-2 text-muted-foreground/60">43</span><span className="text-violet-600 dark:text-violet-300">if</span> (!result.ok) <span className="text-rose-600 dark:text-rose-300">throw</span> result.error;</p></div>
                  </div>
                  <div className="mt-2.5 flex items-center gap-1.5 text-[8px] text-muted-foreground"><Check className="size-3 text-primary" /> Sources from your repository</div>
                </div>
                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  <div className="flex min-w-0 items-center gap-1.5 rounded-lg border bg-background px-2 py-1.5"><FileCode2 className="size-3 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate font-mono text-[8px]">src/checkout/checkout.ts</span><span className="shrink-0 rounded bg-muted px-1 py-0.5 text-[8px] text-muted-foreground">42-68</span></div>
                  <div className="flex min-w-0 items-center gap-1.5 rounded-lg border bg-background px-2 py-1.5"><FileCode2 className="size-3 shrink-0 text-primary" /><span className="min-w-0 flex-1 truncate font-mono text-[8px]">src/orders/order-service.ts</span><span className="shrink-0 rounded bg-muted px-1 py-0.5 text-[8px] text-muted-foreground">17-31</span></div>
                </div>
              </div>
            </div>
            <div className="mt-auto pt-3"><div className="flex items-center gap-2 rounded-xl border bg-background p-1.5 shadow-sm"><span className="min-w-0 flex-1 px-2 text-[9px] text-muted-foreground">Ask a follow-up about this code...</span><span className="rounded-md bg-muted px-2 py-1 text-[8px] text-muted-foreground">Enter</span><span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"><ArrowRight className="size-3.5" /></span></div><div className="mt-2 flex items-center justify-center gap-1.5 text-[8px] text-muted-foreground"><Check className="size-2.5 text-primary" /> Answers include references you can open and verify</div></div>
          </div>
        </div>
      </div>
    </div>
  );
}
export default function HomePage() {
  const steps = [
    { title: "Connect GitHub", body: "Choose a repository you want to understand. DevPilot respects your GitHub access.", icon: FolderGit2 },
    { title: "Index your code", body: "Files are organized into searchable context, with results linked to their source.", icon: Braces },
    { title: "Ask and explore", body: "Ask in plain language and follow citations into the relevant files.", icon: MessageSquareCode },
  ];

  return (
    <div className="relative min-h-svh overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[44rem] bg-[radial-gradient(ellipse_at_18%_0%,oklch(from_var(--primary)_l_c_h/0.12),transparent_54%),radial-gradient(ellipse_at_90%_35%,oklch(from_var(--primary)_l_c_h/0.07),transparent_38%)]" />
      <header className="relative z-10 mx-auto flex h-[4.25rem] w-full max-w-7xl items-center justify-between border-b border-border/60 px-5 sm:px-8">
        <Link href="/" aria-label="DevPilot home"><BrandMark /></Link>
        <nav className="hidden items-center gap-7 text-xs font-medium text-muted-foreground md:flex"><a href="#how-it-works" className="transition-colors hover:text-foreground">How it works</a><a href="#why-devpilot" className="transition-colors hover:text-foreground">Why DevPilot</a></nav>
        <div className="flex items-center gap-2"><ModeToggle /><Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>Sign in</Link><a href={getGithubLoginUrl()} className={cn(buttonVariants({ size: "sm" }), "gap-2 rounded-lg px-3.5")}><GitHubIcon className="size-4" /> Connect GitHub</a></div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14 lg:pb-24 lg:pt-24">
          <div className="max-w-[39rem]">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/[0.06] px-3 py-1.5 text-[11px] font-semibold tracking-wide text-primary"><Sparkles className="size-3.5" /> YOUR AI CODEBASE COMPANION</div>
            <h1 className="font-heading text-[2.75rem] font-semibold leading-[1.08] tracking-[-0.045em] text-balance sm:text-6xl xl:text-7xl">Understand the code.<span className="mt-1 block bg-gradient-to-r from-primary via-teal-600 to-cyan-600 bg-clip-text text-transparent">Move with confidence.</span></h1>
            <p className="mt-6 max-w-[34rem] text-sm leading-7 text-muted-foreground sm:text-base sm:leading-8">DevPilot helps you get oriented in any GitHub repository. Ask questions in plain language and get answers grounded in the code, with citations you can inspect.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"><a href={getGithubLoginUrl()} className={cn(buttonVariants({ size: "lg" }), "group h-12 gap-2 rounded-xl px-5 shadow-md shadow-primary/15")}><GitHubIcon className="size-4" /> Continue with GitHub <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></a><a href="#how-it-works" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 gap-2 rounded-xl bg-background/70 px-5")}>Explore how it works</a></div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2.5 text-[11px] text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Public and private repositories</span><span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Source-linked answers</span></div>
          </div>
          <ProductPreview />
        </section>

        <section id="how-it-works" className="relative overflow-hidden border-y bg-muted/25">
          <div className="pointer-events-none absolute -right-28 top-0 size-96 rounded-full bg-primary/[0.07] blur-3xl" />
          <div className="relative mx-auto grid w-full max-w-7xl gap-9 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[0.72fr_1.28fr] lg:items-center">
            <div><p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-primary"><span className="h-px w-6 bg-primary" /> A clear path from repo to answer</p><h2 className="mt-4 max-w-md font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Get context without losing the source.</h2><p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">Move from an unfamiliar project to useful answers while keeping the code and its relationships in view.</p><a href="#why-devpilot" className="mt-6 inline-flex items-center gap-2 text-xs font-semibold text-primary transition-all hover:gap-3">See what makes answers useful <ArrowRight className="size-3.5" /></a></div>
            <div className="grid gap-3 sm:grid-cols-3">{steps.map(({ title, body, icon: Icon }, index) => (<article key={title} className="group relative overflow-hidden rounded-2xl border bg-card/90 p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/[0.07]"><div className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-gradient-to-r from-primary to-cyan-500 transition-transform duration-300 group-hover:scale-x-100" /><div className="flex items-center justify-between"><span className="font-mono text-[11px] tracking-wider text-muted-foreground">STEP 0{index + 1}</span><span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-all group-hover:rotate-[-6deg] group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="size-4" /></span></div><h3 className="mt-5 text-sm font-semibold">{title}</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">{body}</p></article>))}</div>
          </div>
        </section>

        <section id="why-devpilot" className="mx-auto grid w-full max-w-7xl gap-10 px-5 py-16 sm:px-8 sm:py-20 md:grid-cols-[0.85fr_1.15fr] md:items-center lg:gap-16">
          <div><p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.17em] text-primary"><span className="h-px w-6 bg-primary" /> Built for real codebases</p><h2 className="mt-4 max-w-xl font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Answers are more useful when you can verify them.</h2><p className="mt-4 max-w-lg text-sm leading-6 text-muted-foreground">Stay close to the evidence behind every explanation, and keep your existing GitHub permissions in control.</p></div>
          <div className="grid gap-3 sm:grid-cols-2"><div className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/[0.06]"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-105"><FileCode2 className="size-4" /></div><h3 className="mt-4 text-sm font-semibold">Citations to source files</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Jump from an answer to the files and lines that support it.</p><span className="mt-5 flex items-center gap-1.5 border-t pt-3 text-[10px] font-medium text-primary"><Check className="size-3.5" /> Traceable answers</span></div><div className="group rounded-2xl border bg-card p-5 transition-all hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/[0.06]"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-105"><GitBranch className="size-4" /></div><h3 className="mt-4 text-sm font-semibold">Your repositories, your access</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">Connect through GitHub and work with repositories available to your account.</p><span className="mt-5 flex items-center gap-1.5 border-t pt-3 text-[10px] font-medium text-primary"><Check className="size-3.5" /> GitHub permissions respected</span></div></div>
        </section>

        <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20"><div className="group relative isolate overflow-hidden rounded-[1.75rem] border border-primary/20 bg-[linear-gradient(120deg,oklch(from_var(--primary)_l_c_h/0.13),var(--card)_58%,oklch(from_var(--primary)_l_c_h/0.08))] p-7 shadow-sm sm:p-10 lg:p-12"><div className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full bg-primary/15 blur-3xl transition-transform duration-700 group-hover:scale-125" /><div className="pointer-events-none absolute bottom-0 right-0 -z-10 opacity-[0.06]"><Braces className="size-52" /></div><div className="flex flex-col items-start justify-between gap-7 sm:flex-row sm:items-center"><div className="max-w-xl"><p className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-background/70 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary"><Sparkles className="size-3.5" /> Start exploring</p><h2 className="mt-4 font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Your next repository makes sense from here.</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Connect a repository and ask your first question.</p></div><a href={getGithubLoginUrl()} className={cn(buttonVariants({ size: "lg" }), "group/button h-12 shrink-0 gap-2 rounded-xl px-5 shadow-lg shadow-primary/20 transition-transform hover:-translate-y-0.5")}><GitHubIcon className="size-4" /> Connect GitHub <ArrowRight className="size-4 transition-transform group-hover/button:translate-x-0.5" /></a></div></div></section>
      </main>

      <footer className="relative z-10 border-t bg-muted/20"><div className="mx-auto flex w-full max-w-7xl flex-col gap-4 px-5 py-6 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8"><Link href="/" aria-label="DevPilot home"><BrandMark className="text-foreground" /></Link><span>Understand more. Build with confidence.</span><a href="#" className="transition-colors hover:text-primary">Back to top ↑</a></div></footer>
    </div>
  );
}

