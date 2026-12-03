# Husnain’s portfolio — current handoff

**Checkpoint · 3 December 2026.** The working design is Husnain’s pixel-art desktop. The owner asked to keep changes local and keep the normal preview connected to MongoDB Atlas. The frontend and backend have separate repositories and independent deployments. There are substantial working-tree changes in both. Start with this document for the current behavior; the older handoff describes an earlier design.

## Run the workspace

Work in `/home/sheriff/Desktop/my-portfolio`. The older `/home/sheriff/Desktop/web-portfolio` path points to the frontend. Use Node 22.18+ for both services. On a fresh checkout, install the frontend dependencies with `corepack pnpm install --frozen-lockfile` in `frontend/` and the backend dependencies with `npm ci` in `backend/`.

| From | Command | Result |
| --- | --- | --- |
| workspace root | `npm run dev` | Starts both services through `dev.mjs` and points the frontend at the local backend |
| frontend | `npm run typecheck` and `npm run build` | Checks TypeScript and produces the Next.js production build |
| backend | `npm run build` | Compiles the Node service into `dist/` |
| backend | `npm run check:atlas` | Pings Atlas using the local backend environment |

Open [the desktop](http://localhost:3000) or [the local owner desk](http://localhost:3000/sh3!ff-c0ntr0l). The backend exposes a process health check at its selected port, normally [localhost:4000/healthz](http://localhost:4000/healthz). A successful health check only confirms that the process is running. If port 4000 is occupied, the parent launcher selects the next free port through 4100 and connects the frontend to it. It also accepts FRONTEND_PORT and BACKEND_PORT; an explicitly requested BACKEND_PORT must be free. Ctrl+C stops both children. Restart the launcher after editing backend TypeScript or environment variables; the backend dev command builds once at startup.

## Repositories and deployment

| Checkout | Repository | Host | Local HEAD at checkpoint |
| --- | --- | --- | --- |
| frontend | thehusnain/cybersecurity-portfolio-template | Vercel | main · 9df7d2f |
| backend | thehusnain/portfolio-backend (private) | Render | main · c85cc4b |

Inspect each checkout separately with `git -C frontend status --short` and `git -C backend status --short`. The hashes identify the baseline commits; a fresh checkout at those hashes will lack the local redesign. The parent folder also contains user-supplied references, including the Firefly ZIP and the journal screencast. Both deployment roots are the root of their respective repository. Render’s blueprint builds with `npm ci --include=dev && npm run build` and starts with `npm start`. See [deployment instructions](deployment.md) and `backend/render.yaml`.

| Variable | Location | Purpose |
| --- | --- | --- |
| INBOX_API_URL | Frontend server | Local API origin or the Render HTTPS origin. The last known deployed API origin is https://portfolio-backend-c34z.onrender.com |
| MONGODB_URI, MONGODB_DB | Backend | Atlas credentials and database name |
| PORTFOLIO_ADMIN_PASSWORD | Backend | Password for the owner account, sheriff |
| PORTFOLIO_VISIT_KEY | Both servers | Matching secret for forwarding opted-in visitor IPs |
| RESEND_API_KEY, CONTACT_FROM_EMAIL | Backend | Optional owner notifications via Resend with a verified sender |

The local files are `frontend/.env.local` and `backend/.env`. Example files contain the variable names. Keep actual credentials in the local files or hosting dashboards. Render and Vercel do not inherit the local files.

## Frontend map

The main route in `app/page.tsx` composes PortfolioContent, SplashEntry, and Portfolio. The files below live under `frontend/components/portfolio/` unless another path is given.

| Feature | Implementation and behavior |
| --- | --- |
| Splash and browser tab | SplashEntry.tsx and splash-entry.css. The seafoam entry screen has a subtle pixel pattern and fades into the desktop on click or Enter/Space. A short four-note welcome cue follows the saved volume setting. Reduced-motion visitors enter directly; volume zero is silent. The splash no longer asks for visitor-log consent or submits visit events. app/layout.tsx declares “Husnain \| Cybersecurity Portfolio” and the 32px transparent shield at public/portfolio-icon.png. |
| Messages | MessagingWindow.tsx and messaging-window.css. The owner avatar uses the supplied pixel portrait in “Pixel Art Portrait in Suit.png”; the visitor composer keeps its separate guest avatar. |
| Desktop | portfolio.tsx, DesktopGlyph.tsx and field-book.css. About Me, Messages, Projects, CTFs, Internships, Certificates, Search and Resume launch focused apps. The CTF shortcut uses the owner-supplied ctf.jpeg; internship and certificate icons are custom SVGs. CTF entries include clickable real certificate thumbnails that open the full image, and internship cards use colored accents and skill chips. Each portfolio app shows only its matching records. The 2nd-place hackathon, 4th-place Ignite, and 7th-place POCTF records are held out pending the owner’s placement instructions. Search uses the supplied Tor Browser image with its white background made transparent. Settings, Paint and Music sit together in the lower-left dock. The bottom-right pixel portrait uses the owner’s supplied PFP. The intro types a short bio and links Fsociety pk to https://fsocietypk.tech. |
| Portfolio search | TraceBrowser.tsx and trace-browser.css. The browser-like search window uses the supplied Tor Browser icon in its toolbar, matches queries without case sensitivity, and shows real current-origin hash URLs for portfolio sections. |
| Music player | MusicPlayer.tsx and music-player.css. The CD icon opens a compact popover beside the dock. It shows the current track, seek position, playback controls and the three selectable tracks. Each track has its own cyan, violet or amber player theme. |
| Toolbar, clock and calendar | SystemTray.tsx, TrayCalendar.tsx and system-tray.css. Weather, Volume and Wi-Fi use the full-color icon set at 32px. Inactive volume and network states are muted and crossed out. Buttons and toolbar have transparent backgrounds. Labels and clock ink adapt to the wallpaper. The local 24-hour clock includes seconds. The date opens a browsable month grid with Today, previous/next, and keyboard dismissal. |
| Tray panels | Weather requests browser location and fetches local conditions from Open-Meteo. Denial or failure exposes a retry. Volume controls global audio, including mute. The network panel uses browser online/offline state; connection type is shown only when the browser supplies it. Popovers have an opaque paper surface for legibility. |
| Wallpapers and typography | SystemSettings.tsx, wallpapers.ts and app/fonts.css. Five cyber wallpapers have light/dark tone metadata. Settings saves the selection locally. Westfalia is supported when a licensed webfont is supplied under public/fonts/westfalia. The included face is Caveat Brush. |
| Journal | AboutJournal.tsx and about-journal.css. The opened binder uses the field-journal icon’s forest green and leather brown, with blush stationery accents and taped evidence photos. The first spread covers Husnain’s BSCS story and web-security notes; the achievements leaf shows 2nd-place Build for Campus, 4th-place Ignite, 7th-place POCTF and 13th-place Hack4Bug. Ignite uses only the supplied event photo; Hack4Bug uses only its player badge. Achievement evidence opens full size when clicked without extra caption text. Scrapbook photos and notes stay in their designed positions and lift with a soft shadow on hover. The toolkit uses a five-column icon grid. Curved page arrows sit on the paper, and page changes use a 3D flip that respects reduced-motion settings. The four achievement entries use a compact two-column layout to keep the desktop page visible without scrolling. Narrow screens page through About, Lab Notes and Achievements. |
| Messages | MessagingWindow.tsx and messaging-window.css. Husnain’s avatar appears beside three typing dots, followed by the greeting. The compact composer validates name, reply email and message, retains drafts on failure, and reuses the request ID on retry. Enter sends and Shift+Enter starts a line. |
| Search and evidence | TraceBrowser.tsx searches the portfolio and has a gravity mode. Projects, certificates, CTFs and internships remain accessible through their focused apps; held-out placements do not appear in search. data.ts holds the bundled records. PortfolioContent.tsx overlays published projects from the backend and keeps the bundled project list available on failure. |
| Music and sounds | MusicPlayer.tsx owns the persistent audio element in Signal Deck. The round CD shortcut at bottom-left starts playback when clicked. Packet Drift, Night Relay and Desk Chimes can be selected or skipped. Closing the player keeps music running. useDesktopSounds.ts handles app, typing and spider sounds. |
| Pointer and spider | Firefly Lantern Working is the owner-supplied animated cursor. The 48px conversion preserves its 60 frames, 3.2s cycle and (10,4) hotspot. The still fallback supports reduced motion. The frontend and standalone backend dashboard serve matching cursor files. Attribution and CC BY-NC 4.0 terms are in Settings and the static assets. WebSpider.tsx and web-spider-engine.ts manage the separate companion and fading, text-anchored silk. |

## Backend flows

- **Inbox.** The browser posts to the same-origin frontend route. The server proxy forwards to Render or the local API. backend/src/messages.ts validates the fields. store.ts saves to Atlas, deduplicates retries by request ID and rate-limits submissions. The owner reads the full message in the authenticated Inbox. SQLite is available for disposable local testing; the owner chose Atlas for the normal preview.
- **Notification.** A saved message queues an alert to husnain.offsec@gmail.com. notifications.ts sends a notification without the message body or visitor details. The worker checks while the service runs, with failed claims eligible for retry after five minutes. Inbox saves succeed independently of the provider. Provider idempotency keys protect repeated delivery attempts.
- **Owner desk.** The unlisted /sh3!ff-c0ntr0l route proxies to backend/src/admin.ts and dashboard.ts. Sign in as sheriff with PORTFOLIO_ADMIN_PASSWORD (use the value inside any enclosing quotes in the local file). Successful sign-in issues a four-hour HttpOnly session cookie. The dashboard covers status, inbox/archive, projects, achievements, and visitor logs.
- **Public content and logs.** The public catalog endpoint supplies project and achievement edits. Visitor logging requires the owner’s switch and a visitor’s explicit consent. The Vercel server forwards the platform-reported IP to Render using the shared key. The backend retains visit timestamps and IPs for seven days. Sensitive values should never appear in browser code, commits, screenshots, or handoff notes.

## Verification and remaining integration work

The final frontend production build exited successfully, including TypeScript checking and page generation. Browser checks covered light and dark wallpapers, transparent idle/hover tray surfaces, online/offline updates, weather with a controlled forecast, volume and mute, clock ticks, month navigation, Today, Escape, and the calendar at a 320px viewport. Entry checks covered a single chime on activation, zero playback when muted, randomized fracture geometry on repeated pointer entries, keyboard entry, and reduced motion. The tab metadata and favicon URL were inspected in the browser.

Earlier local checks covered journal dragging and phone page turns, typed greeting, inbox validation/retries, dashboard login and archive, content editing, cursor hotspot, music playback and track advance. Storage and notification error-path tests used disposable SQLite and a mock mail provider. After the Atlas IP access-list update, a local authenticated ping and read of the messages collection succeeded.

The local backend has no notification sender configured at this checkpoint. Receiving a real email still requires a Resend sending key and verified sender. The owner’s local-only instruction is active. Live connectivity from Render after the Atlas allowlist change, hosted message readback, and real email receipt remain unverified. If a release is authorized later, review the frontend and backend changes separately, then verify the deployed integration before declaring delivery.
