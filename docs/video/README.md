# The front-page video: how it was made

The video on the front page (`web/public/video/docketiq-tour.mp4`, 1:53, 1280×720, about 13 MB)
is an **animated stick-figure explainer**. A guide (the stick figure with the gold tie) walks
through the problem and the five steps. Every picture is drawn in code: there are no
AI-generated images. The last part shows real screenshots of the live website.

| Step | File | What it does |
|---|---|---|
| 1. Script | `script.json` | 10 scenes (intro, problem, the 5 steps, litigant, website, the judge decides), one sentence per line. |
| 2. Voice | `tts.py` | Makes one MP3 per line with **edge-tts** (Microsoft's free read-aloud voice *en-IN-NeerjaExpressiveNeural*, Indian English), plus the timing of every word (`words.json`). The script text is sent to Microsoft's read-aloud service to make the audio. |
| 3. Screenshots | `capture-screens.mjs` | Takes the real website screenshots used in the litigant and "try it" scenes. |
| 4. Animation | `anim.html` | Draws every frame on a canvas: the stick figures, courthouse, score dial, cause-list board, re-plan button, bar charts, judge with gavel. Animations land on the exact word being spoken; captions highlight the current word. Soft music and pop/whoosh/thud sounds are made in code too. |
| 5. Recording | `record.mjs` | Opens `anim.html` in Chrome, plays the voice, music and effects, and records it all to MP4. `node record.mjs <folder> stills` makes check frames first. |

To change a sentence: edit `script.json`, run `python tts.py`, check with `stills`, then record
with `video`. (The scripts need Python with `edge-tts`, Node with `puppeteer-core`, and Google
Chrome; they live outside the website code.)

**Honesty:** the numbers in the video are the engine's real numbers (score 80 for Sushila;
3.9 h → 0.5 h and 16 → 0 on the 45-case day). Data scenes carry a "Simulated data" badge, and
the video ends with "All cases here are simulated… the judge always decides".

`v1-slideshow/` holds the first version (narrated screenshots), kept for reference.
