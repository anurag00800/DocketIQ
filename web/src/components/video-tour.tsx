"use client";
// video-tour.tsx — the "How DocketIQ works" video on the landing page.
// It never plays on its own and isn't even downloaded until someone clicks Play:
// until then we only show a still picture (the poster) with a play button.
// The video is an animated stick-figure explainer (drawn in code, Indian English voice,
// word-by-word captions; see docs/video/README.md). It needs internet: the offline service worker
// deliberately doesn't save it (13 MB), so we show a friendly message if it can't load.
import { useState } from "react";
import { Play, WifiOff } from "lucide-react";

const SRC = "/video/docketiq-tour.mp4";
const POSTER = "/video/docketiq-tour-poster.jpg";

export function VideoTour() {
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);

  return (
    <section id="video" className="mx-auto max-w-5xl scroll-mt-6 px-4 pt-20" aria-labelledby="video-title">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold tracking-widest text-gold-ink uppercase">Watch</p>
        <h2 id="video-title" className="mt-2 text-3xl font-extrabold tracking-tight md:text-4xl">See how it works in under 2 minutes</h2>
        <p className="mt-3 text-muted-foreground">Our stick-figure guide walks you through the problem and the five steps: register, triage, schedule, re-plan, track. Sound on.</p>
      </div>

      <div className="relative mt-8 aspect-video overflow-hidden rounded-3xl bg-navy shadow-xl shadow-navy/20 ring-1 ring-border">
        {playing && !failed ? (
          <video
            className="size-full"
            src={SRC}
            poster={POSTER}
            controls
            autoPlay
            playsInline
            preload="auto"
            onError={() => setFailed(true)}
          >
            Your browser can&apos;t play this video.
          </video>
        ) : (
          <button
            type="button"
            onClick={() => { setFailed(false); setPlaying(true); }}
            className="group absolute inset-0 size-full"
            aria-label="Play the video: how DocketIQ works (1 minute 53 seconds)"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- static poster, no resizing needed */}
            <img src={POSTER} alt="" className="size-full object-cover transition duration-500 group-hover:scale-[1.02]" loading="lazy" />
            <span className="absolute inset-0 bg-navy/45 transition group-hover:bg-navy/35" aria-hidden />
            <span className="absolute inset-0 grid place-items-center">
              <span className="flex flex-col items-center gap-3">
                <span className="diq-shine grid size-20 place-items-center rounded-full bg-gold text-navy shadow-2xl shadow-black/40 transition group-hover:scale-110 md:size-24">
                  <Play className="ml-1 size-9 fill-navy md:size-10" aria-hidden />
                </span>
                <span className="rounded-full bg-navy/80 px-4 py-1.5 text-sm font-semibold text-white">
                  {failed ? <span className="inline-flex items-center gap-1.5"><WifiOff className="size-4" aria-hidden /> The video needs internet. Tap to try again.</span> : "How DocketIQ works · 1:53"}
                </span>
              </span>
            </span>
          </button>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">All cases in the video are simulated. The judge always decides.</p>
    </section>
  );
}
