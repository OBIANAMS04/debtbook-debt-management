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
| `tts.ps1` | Speaks each line with the voices built into Windows (David for OBI, Zira for Oge), when no Azure key is set. |
| `record.mjs` | Runs a plan in Edge, captures the tab (picture and sound), saves `../videos/<plan>.webm`. A watcher keeps the page area at exactly 1280 x 720 all the way through. |
| `verify.mjs` | Plays a video in Chrome: checks length and sound, and saves stills to `../videos/stills/`. |
| `player.html` | Plays one finished video full-window (`?v=<name>`), for sharing into a portal practice room by hand. |

## Re-record

1. Tools once, outside the repo (already there on OBI's machine): `..\rec-tools` with `npm i playwright fix-webm-duration`.
2. `node scripts/serve.mjs 4400` in this repo (leave it running).
3. `node framework/recordings/build-kits.mjs`, then `node framework/recordings/studio/record.mjs prep-1-project-introduction`.
4. Check it: `node framework/recordings/studio/verify.mjs prep-1-project-introduction 5 25 45 62 80`.

## Natural voices

Without a key the voices are the built-in Windows ones (David and Zira): clear, but robotic. With an Azure AI Speech
key in OBI's own environment (free tier F0), `record.mjs` uses Microsoft's natural neural voices automatically
(OBI: Andrew; Oge: Ava, a natural female voice). Set `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` with `setx` in
PowerShell on your own machine, restart VS Code, and re-record. The key is read from the environment and never written
to the repo.
