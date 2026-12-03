// layout.tsx — the frame around EVERY page: fonts, page title, toast messages.
import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Oriya } from "next/font/google";
import { Toaster } from "@/components/ui/sonner";
import { MotionProvider } from "@/components/motion";
import { ServiceWorker } from "@/components/service-worker";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const oriya = Noto_Sans_Oriya({ variable: "--font-oriya", subsets: ["oriya"], weight: ["400", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://docket-iq-psi.vercel.app"),
  applicationName: "DocketIQ",
  // Proves to Google Search Console that we own this site (a public code, not a secret).
  verification: { google: "mBGIp8bt-z1FTMprGrw3lI7CylYeHrkTjVOX_h20HhE" },
  appleWebApp: { capable: true, title: "DocketIQ", statusBarStyle: "black-translucent" },
  title: { default: "DocketIQ · Legal-aid triage & dynamic cause lists", template: "%s · DocketIQ" },
  description:
    "Decision support for Odisha's district courts: plain-words intake, urgency triage with reasons, clash-free cause lists across parallel courtrooms, one-click re-planning. SOA TechXpress 2026 · TX-LAW-01.",
};

export const viewport: Viewport = { themeColor: "#0F1B33" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${oriya.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <MotionProvider>{children}</MotionProvider>
        <ServiceWorker />
        <Toaster theme="light" position="top-center" richColors closeButton />
      </body>
    </html>
  );
}
