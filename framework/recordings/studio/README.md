# The recording studio (how the DebtBook demo-prep videos are made)

Copied from the CRIS rehearsal studio and pointed at this site (`node scripts/serve.mjs 4400`). OBI presents (a male
voice); Oge is the co-host and is always a female voice. Every line appears as a footnote caption that grows to fit
the whole sentence, and the screen spot-zooms on the box being named (an amber ring), with no mouse pointer: the
capture leaves the cursor out.

| File | What it does |
|---|---|
| `plans.mjs` | What each video shows and says, step by step. Edit the words here. |
| `../build-kits.mjs` | Builds each kit's one-slide deck (`../01-project-introduction/presentation.html`). |
| `stage.html` | The recording stage: screen on top, footnote caption with the speaker badge below, spot-zoom, title cards. |
| `tts-edge.mjs` | Speaks each line with Edge's natural voices (Andrew for OBI, Ava for Oge): Edge runs as a normal browser so its natural voices are listed, and a WASAPI loopback recorder (`rec-tools/loopback`, NAudio) captures each line. Keep the PC quiet while it runs. |
| `record.mjs` | Runs a plan in Edge, captures the tab (picture and sound), saves `../videos/<plan>.webm`. A watcher keeps the page area at exactly 1280 x 720 all the way through. |
| `verify.mjs` | Plays a video in Chrome: checks length and sound, and saves stills to `../videos/stills/`. |
| `player.html` | Plays one finished video full-window (`?v=<name>`), for sharing into a portal practice room by hand. |

## Re-record

1. Tools once, outside the repo (already there on OBI's machine): `..\rec-tools` with `npm i playwright fix-webm-duration`.
2. `node scripts/serve.mjs 4400` in this repo (leave it running).
3. `node framework/recordings/build-kits.mjs`, then `node framework/recordings/studio/record.mjs prep-1-project-introduction`.
   The other takes: `prep-2-working-system-demo` and `prep-5-final-showcase` click the real workspace (`app/index.html`;
   plan steps `act: 'screen' | 'actor' | 'click' | 'fill' | 'choose'`), and `prep-3-ai-visual-presentation` reads its words from
   the deck `framework/presentations/prep-3/index.html` (render the deck's own tour clips with
   `node framework/recordings/studio/tour-audio.mjs framework/presentations/prep-3/index.html`). Hand-in texts: `docs/demo-prep/HAND-INS.md`.
4. Check it: `node framework/recordings/studio/verify.mjs prep-1-project-introduction 5 25 45 62 80`.

## Voices

Always natural voices: OBI is Andrew (male), Oge is Ava (a natural female voice). The robotic built-in Windows voices
(David, Zira) are not used anywhere. By default the lines come from Edge's natural voices through `tts-edge.mjs`. If
OBI ever sets an Azure AI Speech key (`AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` in their own environment), `record.mjs`
uses the same two voices through Azure instead. The key is never written to the repo.

The loopback recorder is built once outside the repo: `cd ../rec-tools/loopback; dotnet build -c Release -o out`.
