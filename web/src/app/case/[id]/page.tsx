// /case/[id] — the litigant's own view (mobile-first, Odia with an English toggle).
import type { Metadata } from "next";
import { Suspense } from "react";
import { DemoProvider } from "@/lib/data/demo";
import { LitigantView } from "./litigant-view";

export const metadata: Metadata = { title: "Your hearing" };

// Browser-only (reads the demo from localStorage), so skip instant-navigation validation.
export const instant = false;

export default function CasePage() {
  return (
    <Suspense fallback={<div className="mx-auto mt-10 h-96 w-full max-w-md animate-pulse rounded-3xl bg-muted" />}>
      <DemoProvider>
        <LitigantView />
      </DemoProvider>
    </Suspense>
  );
}
