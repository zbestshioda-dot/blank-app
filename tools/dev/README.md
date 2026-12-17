# Lifetown development tools

Run from the repository root with Node 22.21.1 (`nvm use` with that version installed).
Install with `npm ci` and `npm ci --prefix tools/dev`. Sprite packing also needs Python 3 and Pillow.

- `npm run dev:game` starts a temporary copy at http://127.0.0.1:8181. Override DEV_PORT if needed. Use a separate browser profile and fictional accounts. Restart to pick up edits. Ctrl+C discards the temporary server saves. Browser storage persists.
- Enter town to view FPS at top right. Click the monitor to cycle panels. MS measures draw time. The monitor pauses when the town is not drawn. Level-up, legend and loss clips use Howler when loaded and the existing audio path otherwise.
- `npm run test:game` uses Playwright HTTP requests on loopback port 18181. It checks scripts and audio files without launching a browser or contacting Sentry.
- `npm run sprite -- /tmp/walk frame1.png frame2.png` writes a horizontal PNG sheet and a GIF preview. Use same-size frames and a fresh output name. Copy only the approved PNG into public/assets.
- Sentry is off by default. Only set DEV_SENTRY_DSN for an approved development project. The DSN becomes visible in the temporary browser bundle and errors can leave the machine. Never supply an auth token.

Production uses the original files. To bypass the tools, run the usual game command. If a hook fails after a source change, update the matching anchor in start.js.
