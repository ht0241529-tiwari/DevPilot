import Link from "@/lib/link";
import { ArrowDown, ArrowRight, Braces, Check, Code2, Database, FolderGit2, MessageSquareCode, Sparkles, Zap } from "lucide-react";
import { GitHubIcon } from "@/components/icons/github-icon";
import { BrandMark } from "@/components/layout/app-shell";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getGithubLoginUrl } from "@/api/auth.api";
function ProductPreview() {
    return (<div className="relative mx-auto w-full max-w-xl lg:ml-auto">
      <div className="absolute -inset-8 rounded-[2.5rem] bg-primary/10 blur-3xl" />
      <div className="relative overflow-hidden rounded-[1.6rem] border bg-card/95 shadow-2xl shadow-teal-950/10 ring-1 ring-foreground/5 backdrop-blur">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-3"><div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary"><Code2 className="size-4" /></div><div><p className="text-sm font-semibold">acme / storefront</p><p className="text-xs text-muted-foreground">Repository workspace</p></div></div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300"><span className="size-1.5 rounded-full bg-emerald-500" /> Ready to chat</span>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-[0.8fr_1.2fr] sm:p-5">
          <div className="rounded-xl border bg-muted/35 p-4"><div className="mb-4 flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Index overview</span><Sparkles className="size-4 text-primary" /></div><div className="space-y-3"><div className="flex justify-between text-sm"><span className="text-muted-foreground">Files read</span><span className="font-medium">248</span></div><div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full w-full rounded-full bg-primary" /></div><div className="flex justify-between text-sm"><span className="text-muted-foreground">Code chunks</span><span className="font-medium">1,904</span></div><div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Database className="size-3.5" /> Search index</span><span>Up to date</span></div></div></div>
          <div className="flex flex-col justify-between rounded-xl border bg-background p-4"><div><div className="mb-4 flex items-center gap-2 text-xs font-medium text-muted-foreground"><MessageSquareCode className="size-3.5 text-primary" /> Ask your codebase</div><p className="text-sm font-medium leading-relaxed">“Where is checkout validation handled?”</p><div className="my-4 h-px bg-border"/><p className="text-sm leading-relaxed text-muted-foreground">Checkout validation runs before the order is submitted. The main checks are in <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-xs text-primary">checkout.ts</span>.</p></div><div className="mt-5 flex flex-wrap gap-2"><span className="rounded-md border bg-muted/40 px-2 py-1 font-mono text-[11px] text-muted-foreground">checkout.ts · 42–68</span><span className="rounded-md border bg-muted/40 px-2 py-1 font-mono text-[11px] text-muted-foreground">order-service.ts · 17–31</span></div></div>
        </div>
        <div className="flex items-center gap-2 border-t bg-muted/20 px-5 py-3 text-xs text-muted-foreground"><Check className="size-3.5 text-primary" /> Answers link back to the code they came from</div>
      </div>
    </div>);
}

export default function HomePage() {
    const features = [
        { title: "Bring your repositories", body: "Connect GitHub and choose the public or private repositories you want DevPilot to understand.", icon: FolderGit2 },
        { title: "Build a code map", body: "DevPilot indexes files into searchable chunks and keeps each result tied to its source.", icon: Braces },
        { title: "Ask with confidence", body: "Get answers grounded in your code, with file citations to help you verify the details.", icon: MessageSquareCode },
    ];
    return (<div className="relative min-h-svh overflow-hidden bg-background">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_12%_0%,oklch(from_var(--primary)_l_c_h/0.13),transparent_36%),radial-gradient(ellipse_at_90%_38%,oklch(from_var(--primary)_l_c_h/0.08),transparent_32%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-[0.035] [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:48px_48px]" />
      <header className="relative z-10 mx-auto flex h-[76px] w-full max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="DevPilot home"><BrandMark /></Link>
        <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex"><a href="#how-it-works" className="hover:text-foreground">How it works</a><a href="#features" className="hover:text-foreground">Features</a></nav>
        <div className="flex items-center gap-2"><ModeToggle /><Link href="/login" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>Sign in</Link><a href={getGithubLoginUrl()} className={cn(buttonVariants({ size: "sm" }), "gap-2 rounded-full px-4 shadow-sm shadow-primary/20")}><GitHubIcon className="size-4" /> Get started</a></div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid min-h-[640px] w-full max-w-7xl items-center gap-14 px-5 pb-20 pt-12 sm:px-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16 lg:pb-28 lg:pt-16">
          <div className="max-w-2xl"><div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1.5 text-xs font-medium text-primary"><Zap className="size-3.5" /> A better way to navigate your code</div><h1 className="font-heading text-5xl font-semibold leading-[1.08] tracking-[-0.045em] text-balance sm:text-6xl xl:text-7xl">Your codebase,<span className="mt-1 block bg-gradient-to-r from-primary via-teal-600 to-cyan-600 bg-clip-text text-transparent">finally in focus.</span></h1><p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">Connect a GitHub repository, let DevPilot map the code, and ask questions in plain language. Get useful answers with the files and lines to back them up.</p><div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"><a href={getGithubLoginUrl()} className={cn(buttonVariants({ size: "lg" }), "group h-12 gap-2 rounded-xl px-5 shadow-lg shadow-primary/20")}><GitHubIcon className="size-4" /> Connect GitHub <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></a><a href="#how-it-works" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 gap-2 rounded-xl bg-background/70 px-5")}>See how it works <ArrowDown className="size-4" /></a></div><div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground"><span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Public and private repos</span><span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> File-level citations</span><span className="inline-flex items-center gap-1.5"><Check className="size-3.5 text-primary" /> Your GitHub permissions</span></div></div>
          <ProductPreview />
        </section>

        <section id="how-it-works" className="border-y bg-muted/25"><div className="mx-auto grid w-full max-w-7xl gap-8 px-5 py-14 sm:px-8 md:grid-cols-[0.8fr_1.2fr] md:items-center md:py-16"><div><p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">From repo to answer</p><h2 className="mt-3 max-w-md font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Less time searching. More time building.</h2><p className="mt-4 max-w-md text-sm leading-6 text-muted-foreground">DevPilot connects repository context to your questions, so you can get oriented without losing the trail back to the source.</p></div><div className="grid gap-3 sm:grid-cols-3">{features.map(({ title, body, icon: Icon }, index) => (<article key={title} className="group rounded-2xl border bg-card p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-md"><div className="flex items-center justify-between"><span className="font-mono text-xs text-muted-foreground">0{index + 1}</span><span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground"><Icon className="size-4" /></span></div><h3 className="mt-5 text-sm font-semibold">{title}</h3><p className="mt-2 text-xs leading-5 text-muted-foreground">{body}</p></article>))}</div></div></section>

        <section id="features" className="mx-auto flex w-full max-w-7xl flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-20"><div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Sparkles className="size-5" /></div><h2 className="mt-5 max-w-2xl font-heading text-3xl font-semibold tracking-tight text-balance sm:text-4xl">Know where an answer comes from.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground">Explore your code with a conversational interface that keeps source files close at hand.</p><a href={getGithubLoginUrl()} className={cn(buttonVariants({ size: "lg" }), "mt-7 h-12 gap-2 rounded-xl px-5")}>Start with GitHub <ArrowRight className="size-4" /></a><p className="mt-4 text-xs text-muted-foreground">Sign in securely with GitHub OAuth</p></section>
      </main>

      <footer className="relative z-10 border-t bg-background/70"><div className="mx-auto flex w-full max-w-7xl flex-col gap-3 px-5 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-8"><BrandMark className="text-foreground" /><span>Made for developers finding their way through code.</span></div></footer>
    </div>);
}
