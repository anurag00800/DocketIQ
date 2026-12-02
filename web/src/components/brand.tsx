// brand.tsx — the DocketIQ wordmark and the honest footer used on every page.
import Link from "next/link";
import { Scale } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2 font-extrabold tracking-tight", className)} aria-label="DocketIQ home">
      <span className={cn("grid size-8 place-items-center rounded-lg", dark ? "bg-gold text-navy" : "bg-navy text-gold")}>
        <Scale className="size-4.5" aria-hidden />
      </span>
      <span className={cn("text-xl", dark ? "text-white" : "text-navy")}>
        Docket<span className="text-gold">IQ</span>
      </span>
    </Link>
  );
}

export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("border-t border-border bg-white", className)}>
      <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>
          <strong className="text-foreground">All cases and names are simulated.</strong> Hearing times are planning
          estimates until learned from court data. SMS is a preview only.
        </p>
        <p>
          Decision support only: the presiding judge decides the final list. ·{" "}
          <Link href="/about" className="font-semibold text-navy underline-offset-4 hover:underline">About</Link> · Team DOCKET_IQ · TX-LAW-01
        </p>
      </div>
    </footer>
  );
}
