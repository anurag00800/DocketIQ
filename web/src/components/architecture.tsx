// architecture.tsx — how DocketIQ is put together, as one diagram (pure SVG, no images).
export function ArchitectureDiagram() {
  const box = "fill-white stroke-[#DFE3EA]";
  return (
    <svg viewBox="0 0 960 520" className="h-auto w-full" role="img" aria-labelledby="arch-title arch-desc">
      <title id="arch-title">DocketIQ architecture</title>
      <desc id="arch-desc">
        Users on laptops and phones use the Next.js website. Screens call the tested scheduling engine. The engine reads and saves through a
        data layer: Demo mode uses the browser&apos;s storage (offline), Live mode uses Supabase (PostgreSQL with Row Level Security and Realtime).
        Vercel hosts the site; a service worker keeps it working offline.
      </desc>
      <defs>
        <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0 L10 5 L0 10 z" fill="#0F1B33" />
        </marker>
      </defs>

      {/* Users */}
      <g fontFamily="inherit">
        {[
          ["Legal-aid desk", 40],
          ["Court registry", 245],
          ["Judge (read-only)", 450],
          ["Litigant (phone)", 655],
        ].map(([label, x]) => (
          <g key={label as string}>
            <rect x={x as number} y={16} width={180} height={44} rx={22} className="fill-[#FFF3D6] stroke-[#E0A526]" />
            <text x={(x as number) + 90} y={44} textAnchor="middle" fontSize={15} fontWeight={700} fill="#8A5A00">{label}</text>
          </g>
        ))}
        <line x1={420} y1={60} x2={420} y2={96} stroke="#0F1B33" strokeWidth={2} markerEnd="url(#arrow)" />

        {/* Website */}
        <rect x={40} y={100} width={880} height={120} rx={18} className="fill-[#0F1B33]" />
        <text x={64} y={132} fontSize={17} fontWeight={800} fill="#E0A526">Next.js website · React · TypeScript · Tailwind · Motion</text>
        {["Landing", "Register", "Cause-list board", "Insights", "Litigant view"].map((s, i) => (
          <g key={s}>
            <rect x={64 + i * 170} y={150} width={154} height={46} rx={12} fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.2)" />
            <text x={141 + i * 170} y={179} textAnchor="middle" fontSize={14} fontWeight={600} fill="#FFFFFF">{s}</text>
          </g>
        ))}
        <line x1={420} y1={220} x2={420} y2={256} stroke="#0F1B33" strokeWidth={2} markerEnd="url(#arrow)" />
        <text x={432} y={244} fontSize={12} fill="#556179">calls</text>

        {/* Engine */}
        <rect x={40} y={260} width={880} height={100} rx={18} className={box} strokeWidth={2} />
        <text x={64} y={290} fontSize={17} fontWeight={800} fill="#0F1B33">Engine (pure TypeScript, 75 automated tests)</text>
        {["detect", "triage + BNSS 479", "greedy scheduler", "re-plan + log", "duration model", "metrics"].map((s, i) => (
          <g key={s}>
            <rect x={64 + i * 142} y={304} width={130} height={40} rx={10} className="fill-[#EEF1F6]" />
            <text x={129 + i * 142} y={329} textAnchor="middle" fontSize={13} fontWeight={600} fill="#0F1B33">{s}</text>
          </g>
        ))}
        <line x1={420} y1={360} x2={420} y2={396} stroke="#0F1B33" strokeWidth={2} markerEnd="url(#arrow)" />
        <text x={432} y={384} fontSize={12} fill="#556179">reads / saves through one interface</text>

        {/* Data layer */}
        <rect x={40} y={400} width={420} height={100} rx={18} className={box} strokeWidth={2} />
        <text x={64} y={432} fontSize={16} fontWeight={800} fill="#0F1B33">Demo mode · this browser</text>
        <text x={64} y={458} fontSize={13} fill="#556179">localStorage · works with no internet</text>
        <text x={64} y={480} fontSize={13} fill="#556179">service worker keeps the site offline-ready</text>

        <rect x={500} y={400} width={420} height={100} rx={18} className={box} strokeWidth={2} />
        <text x={524} y={432} fontSize={16} fontWeight={800} fill="#0F1B33">Live mode · Supabase (Mumbai)</text>
        <text x={524} y={458} fontSize={13} fill="#556179">PostgreSQL · Row Level Security (desk / registrar / viewer)</text>
        <text x={524} y={480} fontSize={13} fill="#556179">Realtime: every board updates within a second</text>
        <path d="M460 450 L500 450" stroke="#E0A526" strokeWidth={2} strokeDasharray="5 4" markerStart="url(#arrow)" markerEnd="url(#arrow)" />
        <text x={480} y={440} textAnchor="middle" fontSize={11} fill="#8A5A00">auto fallback</text>
      </g>
    </svg>
  );
}
