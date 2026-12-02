// opengraph-image.tsx — the preview card shown when the link is shared (WhatsApp, LinkedIn, Slack…).
// The headline result is computed by the engine at build time, like everything else.
import { ImageResponse } from "next/og";
import { compare, pitchScenario } from "@/lib/engine";

export const alt = "DocketIQ: legal-aid triage and clash-free cause lists for Odisha's district courts";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  const r = compare(pitchScenario());
  const stats = [
    [`${r.manual.urgentWaitHours.toFixed(1)}h → ${r.docketiq.urgentWaitHours.toFixed(1)}h`, "urgent-case wait"],
    [`${r.manual.doubleBookings} → ${r.docketiq.doubleBookings}`, "advocate double-bookings"],
    [`${Math.round(r.manual.skillMatchPct)}% → ${Math.round(r.docketiq.skillMatchPct)}%`, "skill-matched hearings"],
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0F1B33", padding: 64, color: "white", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", background: "#E0A526", color: "#0F1B33", borderRadius: 999, padding: "8px 20px", fontSize: 24, fontWeight: 800 }}>TX-LAW-01</div>
          <div style={{ display: "flex", border: "2px solid #E0A526", color: "#E0A526", borderRadius: 999, padding: "6px 20px", fontSize: 24, fontWeight: 700 }}>SOA TechXpress 2026</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 800, letterSpacing: -4 }}>
            Docket<span style={{ color: "#E0A526" }}>IQ</span>
          </div>
          <div style={{ display: "flex", fontSize: 40, color: "#E6EAF2", marginTop: 8 }}>Justice shouldn&apos;t wait in the queue.</div>
          <div style={{ display: "flex", fontSize: 26, color: "#AFBAD0", marginTop: 12 }}>
            Legal-aid triage &amp; clash-free cause lists for Odisha&apos;s district courts. The judge always decides.
          </div>
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          {stats.map(([v, l]) => (
            <div key={l} style={{ display: "flex", flexDirection: "column", background: "rgba(255,255,255,0.07)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 24, padding: "20px 28px", flex: 1 }}>
              <div style={{ display: "flex", fontSize: 44, fontWeight: 800, color: "#E0A526" }}>{v}</div>
              <div style={{ display: "flex", fontSize: 22, color: "#AFBAD0", marginTop: 4 }}>{l} · simulated 45-case day</div>
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
