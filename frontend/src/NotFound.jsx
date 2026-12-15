import { ArrowLeft } from "lucide-react";
import Link from "@/lib/link";
import { BrandMark } from "@/components/layout/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-4 text-center">
      <Link href="/" aria-label="DevPilot home">
        <BrandMark />
      </Link>
      <div className="space-y-2">
        <p className="font-heading text-6xl font-semibold tracking-tight">404</p>
        <h1 className="text-xl font-medium">Page not found</h1>
        <p className="text-sm text-muted-foreground">The page you requested does not exist.</p>
      </div>
      <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
        <ArrowLeft data-icon="inline-start" />
        Back to home
      </Link>
    </main>
  );
}
