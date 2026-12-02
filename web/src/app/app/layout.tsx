// app/layout.tsx — wraps every /app/... page with the demo data and the top bar.
// The demo is read from this browser's storage, so it renders in the browser only;
// the skeleton below is what shows for a split second while it loads.
import { Suspense } from "react";
import { AppShell, AppSkeleton } from "@/components/app-shell";
import { DemoProvider } from "@/lib/data/demo";

// The demo is browser-only (localStorage), so skip Next.js instant-navigation validation here.
export const instant = false;

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppSkeleton />}>
      <DemoProvider>
        <AppShell>{children}</AppShell>
      </DemoProvider>
    </Suspense>
  );
}
