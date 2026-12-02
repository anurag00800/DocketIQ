// icon.tsx — DocketIQ's app icon (gold scales on navy), generated in the sizes browsers and phones need:
// /icon/32 (browser tab), /icon/192 and /icon/512 (installed app).
import { ImageResponse } from "next/og";

export function generateImageMetadata() {
  return [
    { id: "32", size: { width: 32, height: 32 }, contentType: "image/png" },
    { id: "192", size: { width: 192, height: 192 }, contentType: "image/png" },
    { id: "512", size: { width: 512, height: 512 }, contentType: "image/png" },
  ];
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const px = Number(await id);
  const pad = Math.round(px * 0.2);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F1B33",
          borderRadius: px >= 192 ? Math.round(px * 0.22) : Math.round(px * 0.2),
        }}
      >
        {/* Scales of justice (same drawing as the lucide "scale" icon used in the site header) */}
        <svg width={px - pad * 2} height={px - pad * 2} viewBox="0 0 24 24" fill="none" stroke="#E0A526" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
          <path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
          <path d="M7 21h10" />
          <path d="M12 3v18" />
          <path d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
        </svg>
      </div>
    ),
    { width: px, height: px },
  );
}
