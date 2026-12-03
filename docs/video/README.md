# The front-page video: how it was made

The video on the front page (`web/public/video/docketiq-tour.mp4`, 1:45, 1280×720, about 15 MB)
is a narrated tour of the **real live website**. There are no AI-generated pictures in it.

| Step | File | What it does |
|---|---|---|
| 1. Screenshots | `capture.mjs` | Opens the live site in Chrome (Demo mode), presses R, S, O, A, I, fills the Register example and opens the litigant page, and saves a screenshot of each step. |
| 2. Script | `script.json` | One scene per screenshot. Each line has `cap` (the caption on screen) and `say` (how the voice says it, e.g. "Docket I Q"). |
| 3. Voice | Windows' built-in text-to-speech (Microsoft David, rate 1) | Each line becomes a WAV file; `durations.json` stores how long each one is. |
| 4. Video | `compose.html` + `record.mjs` | Chrome draws each scene (slow zoom, gold step label, captions, "Simulated demo data" badge), plays the voice at the right times, and records it all to MP4. |

To change a sentence: edit `script.json`, re-make the WAV files and `durations.json`, then run
`node record.mjs <folder> stills` (check frames) and `node record.mjs <folder> video`.
(These scripts need `puppeteer-core` and Google Chrome; they live outside the website code.)

**Honesty:** every number in the video is the live engine's (3.9 h → 0.5 h on the 45-case day),
the "Simulated demo data" badge is on every scene, and the last line says all cases are simulated
and the judge always decides.
