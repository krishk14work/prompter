# Prompter — TheHowBr's teleprompter

A phone teleprompter that installs like an app, works offline, and keeps everything on the phone
(no account, no upload). Built 2026-11-27.

## Put it on the phone
The app has to be served over **https** once; after that it runs offline.

| Phone | Steps |
|---|---|
| **Android (Chrome)** | Open the app link → tap **Install** (top bar) or ⋮ → **Install app** / **Add to Home screen**. |
| **iPhone (Safari)** | Open the app link → **Share** → **Add to Home Screen**. |

**Live: https://krishk14work.github.io/prompter/** (scan `install-qr.png`). Hosted free on GitHub Pages
from the public repo `krishk14work/prompter` — app code only; scripts and recordings never leave the phone.

**Publishing an update:** bump `VERSION` in `sw.js` and `APP_VERSION` in `app.js` (same number), then
`bash Teleprompter/tools/deploy.sh "what changed"`. It refuses to publish changed files under an unchanged
version (phones would never see them). The app shows **Update** the next time it opens.

## Load the scripts
- **Import → Word or text file → pick the posting-order .docx** → "78 scripts": one script per
  Heading 1 (the first is the index page). Re-importing a newer docx **updates** scripts with the same title.
- Or **Share** text / a .docx from Docs, Drive, Files or WhatsApp → **Prompter** (Android, installed app).
- Or **New script** → **Paste** (top bar). If the phone blocks it or the clipboard is empty, the app says why;
  pressing and holding in the text box → **Paste** always works.
- **Long scripts:** tested at 100,000 words (opens in about a third of a second on a laptop and scrolls smoothly; only
  the part on screen is drawn). The phone's clipboard often cannot hold tens of thousands of words, so bring
  those in with **Import** (Word or .txt) - from the library, or from the editor's Paste help to fill the open script.

Script markup: `# Heading` · `[PAUSE]` (prompter stops, waits for a tap) · `[SMILE]` (note to self) · `*word*` (highlight).

## Controls
| | |
|---|---|
| Tap text | play / pause |
| Drag ↕ | move by hand |
| Swipe ↔ | slower / faster (5 wpm steps) |
| Pinch | text size |
| ⏮ ⏭ | back / forward one line of the script (retakes) |
| Mic button | your speed → **talk to scroll** (moves only while you speak, offline) → **follow my words** (speech recognition, needs internet) |
| Camera button | off → behind the text → small bubble |
| Red button | record + countdown + roll; tap again to stop. Takes live in **Recordings** until saved/shared |
| Bluetooth remote / keyboard | Space/Enter play-pause · PgUp/PgDn line back/forward · ←/→ speed · ↑/↓ nudge · +/− size · R record · M mirror |

Speed is in **words per minute** and does not change when the text size does.

## Settings (all in the app)
Text size, line spacing, paragraph gap, margins, letter spacing, font, weight, alignment, ALL CAPS ·
6 colour themes (incl. Paper/Navy in the mineral palette) + custom colours · speed, countdown, smooth start,
stop at cues, resume where you stopped · voice mode, mic sensitivity, speech language · reading-line marker,
position and dimming of read lines · mirror / flip, text-area height and position, tap behaviour, auto-hide,
progress bar, keep screen on, full screen, orientation lock · camera preview, front/back, 720p/1080p/4K,
preview mirror, shade behind text, video or sound-only, phone noise reduction · backup / restore / reset.

## Recording quality
In-app recording uses the browser camera: MP4 on recent Chrome and Safari, ~12 Mbit/s at 1080p, sound
unprocessed by default (clean for editing). It has no phone-camera extras (stabilisation, HDR). For the
best picture, film with the phone's own camera app and run Prompter on a second device, or use Android
split-screen with the camera app.

## Files
`index.html` `app.css` `app.js` (everything) · `docx.js` (Word reader, no library) · `sw.js` (offline +
share target) · `manifest.webmanifest` · `icons/` (from `tools/make_icons.py`; header logo copied from
`Engine/assets/brand`, never redrawn) · `tools/serve.py` (local preview, http://localhost:5178) · `tools/deploy.sh` (publish).
