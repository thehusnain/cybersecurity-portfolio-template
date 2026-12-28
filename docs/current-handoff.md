# Husnain’s portfolio — current handoff

**Checkpoint · 5 December 2026.** The portfolio runs as a Next.js desktop experience. Source code is grouped under `frontend/src`, browser-served media under `frontend/public`, source portraits under `frontend/design/source-art/portraits`, and project notes under `frontend/docs/project`. The frontend and backend remain separate repositories and deployments. The pushed baselines before this organization pass were frontend `4bafd2c` and backend `7410b6d`; the source and documentation moves are recorded in the following commit.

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

| Checkout | Repository | Host | Baseline before this organization pass |
| --- | --- | --- | --- |
| frontend | thehusnain/cybersecurity-portfolio-template | Vercel | main · 4bafd2c |
| backend | thehusnain/portfolio-backend (private) | Render | main · 7410b6d |

Inspect each checkout separately with `git -C frontend status --short` and `git -C backend status --short`. The frontend source now follows Next.js’s optional `src/` layout; framework and package configuration stays at the repository root. The parent folder also contains user-supplied references, including the Firefly ZIP and the journal screencast. Both deployment roots are the root of their respective repository. Render’s blueprint builds with `npm ci --include=dev && npm run build` and starts with `npm start`. See [deployment instructions](deployment.md) and `backend/render.yaml`.

| Variable | Location | Purpose |
| --- | --- | --- |
| INBOX_API_URL | Frontend server | Local API origin or the Render HTTPS origin. The last known deployed API origin is https://portfolio-backend-c34z.onrender.com |
| MONGODB_URI, MONGODB_DB | Backend | Atlas credentials and database name |
| PORTFOLIO_ADMIN_PASSWORD | Backend | Password for the owner account, sheriff |
| PORTFOLIO_VISIT_KEY | Both servers | Matching secret for visit counts and portfolio stars |
| RESEND_API_KEY, CONTACT_FROM_EMAIL | Backend | Optional owner notifications via Resend with a verified sender |

The local files are `frontend/.env.local` and `backend/.env`. Example files contain the variable names. Keep actual credentials in the local files or hosting dashboards. Render and Vercel do not inherit the local files.

## Frontend map

The main route in `src/app/page.tsx` composes PortfolioContent, SplashEntry, and Portfolio. The files below live under `frontend/src/components/portfolio/` unless another path is given.

| Feature | Implementation and behavior |
| --- | --- |
| Splash and browser tab | SplashEntry.tsx handles the paw trail and volume-aware welcome sound. preload-media.ts prepares app modules, fonts, animations and preview images. An early click or keypress queues entry. The desk opens automatically after ten seconds once ready, with a fifteen-second limit for stalled requests. Full documents and music tracks load on demand. |
| Desktop | The twelve shortcuts open About Me, Messages, Projects, Search, Certificates, CTFs, Internships, Cipher Lab, Threat Map, Attacks, Prompt Vault and Terminal. Settings, Desk Guide and Music sit at the bottom center. The CTF Logbook includes featured results, category filters and an exhibit viewer. Cipher Lab offers five cat mail samples alongside the message tools. |
| Portfolio search | TraceBrowser.tsx and trace-browser.css implement the search window. The default query opens an animated, third-person overview of Husnain Fiaz. Selecting an archive result opens that section. |
| Music player | MusicPlayer.tsx and music-player.css. The record icon opens a compact popover beside the dock. It shows the current track, seek position, playback controls and the three selectable tracks. Each track has its own cyan, violet or amber player theme. |
| Toolbar, clock and calendar | SystemTray.tsx, TrayCalendar.tsx and system-tray.css. Weather, Volume and Wi-Fi use the full-color icon set at 32px. Inactive volume and network states are muted and crossed out. Buttons and toolbar have transparent backgrounds. Labels and clock ink adapt to the wallpaper. The local 24-hour clock includes seconds. The date opens a browsable month grid with Today, previous/next, and keyboard dismissal. |
| Tray panels | Weather requests browser location and fetches local conditions from Open-Meteo. Denial or failure exposes a retry. Volume controls global audio, including mute. The network panel uses browser online/offline state; connection type is shown only when the browser supplies it. Popovers have an opaque paper surface for legibility. |
| Wallpapers | SystemSettings.tsx shows six static wallpapers drawn by WallpaperArt.tsx. The desktop-wallpapers.ts palette retains the original saved IDs. Moonwatch uses light labels on a dark background. |
| Journal | AboutJournal.tsx and about-journal.css. The opened binder uses the field-journal icon’s forest green and leather brown, with blush stationery accents and taped evidence photos. The first spread pairs a concise cybersecurity bio with a full round Pakistan badge and a curved “My home country: Pakistan” callout; the BSCS and Fsociety pk cards have clear labels and balanced spacing. A hand-drawn request path connects the lab postcard to the notes. The taped vertical toolkit strip uses larger labels and full-color tool icons, with no expanding click state. The achievements leaf shows 2nd-place Build for Campus, 4th-place Ignite, 7th-place POCTF and 13th-place Hack4Bug, with larger readable result text, themed emoji markers and a hand-drawn solve-to-record arrow. Ignite uses only the supplied event photo; Hack4Bug uses only its player badge. Achievement evidence opens when its image is clicked without a caption beneath it. Scrapbook photos and notes stay in their designed positions and lift with a soft shadow on hover. Page changes use staged 3D leaf turns with depth, edge shadows and slight curl, respecting reduced-motion settings. The four achievement entries share the page height and fit without scrolling at desktop sizes. Narrow screens page through About, Lab Notes and Achievements. |
| Messages | MessagingWindow.tsx and messaging-window.css. Husnain’s avatar appears beside three typing dots, followed by the greeting. After a message is saved, the chat shows a professional acknowledgement from Husnain. The compact composer validates name, reply email and message, retains drafts on failure, and reuses the request ID on retry. Enter sends and Shift+Enter starts a line. |
| Search and evidence | TraceBrowser.tsx searches the portfolio and has a gravity mode. Projects, certificates, CTFs and internships remain accessible through their focused apps; held-out placements do not appear in search. data.ts holds the bundled records. PortfolioContent.tsx overlays published projects from the backend and keeps the bundled project list available on failure. |
| Music and sounds | MusicPlayer.tsx keeps music running when the player closes. useDesktopSounds.ts handles interface sounds. cat/cat-audio.ts loads the opt-in song and eight short clips from public/sounds/mochi, including four ground steps and two bark grips in contacts.mp3, and times effects to movement in cat-engine.ts and tree-robins.ts. The collar jingles on alternating tree grips. Remove bell silences it for the next attempt while bark sounds continue. The muzzle lick plays once after a meal. Grooming uses a lighter lick. Ball and blossom contacts have separate sounds. Companion sounds respect both the desktop volume and the separate switch in Settings. |
| Portfolio stars | PortfolioStar.tsx uses the count from /api/portfolio. A star sends a browser-generated ID through /api/stars. The inbox service counts distinct IDs in SQLite or MongoDB. A retry uses the same ID. Mochi asks once after about a minute of visible use, even if the count has not loaded. Choosing Not now dismisses the request for that tab. |
| Résumé | ResumeSheet.tsx shows the cat résumé. Keep the single-page download in public/assets/desktop/Mochi.pdf in sync with it. |
| Desktop companion | DesktopCat.tsx keeps the prepared scene in memory while Mochi is hidden. The controller stops animation, interaction and sound until enabled again. The seven-second song invitation appears during idle time with sound on. Accepting starts a short rise to the microphone, followed by sad-meow-song.mp3. The audio clock drives the jaw movement. Stop song, Escape, opening an app or hiding the tab ends playback. On departure from the tree, Mochi looks down, crouches and leaps to clear floor space. |

## Backend flows

- **Inbox.** The browser posts to the same-origin frontend route. The server proxy forwards to Render or the local API. backend/src/messages.ts validates the fields. store.ts saves to Atlas, deduplicates retries by request ID and rate-limits submissions. The owner reads the full message in the authenticated Inbox. SQLite is available for disposable local testing; the owner chose Atlas for the normal preview.
- **Notification.** A saved message queues an alert to husnain.offsec@gmail.com. notifications.ts sends a notification without the message body or visitor details. The worker checks while the service runs, with failed claims eligible for retry after five minutes. Inbox saves succeed independently of the provider. Provider idempotency keys protect repeated delivery attempts.
- **Owner desk.** The unlisted /sh3!ff-c0ntr0l route proxies to backend/src/admin.ts and dashboard.ts. Sign in as sheriff with PORTFOLIO_ADMIN_PASSWORD (use the value inside any enclosing quotes in the local file). Successful sign-in issues a four-hour HttpOnly session cookie. The dashboard covers status, inbox/archive, projects, achievements, and anonymous visitor totals.
- **Public content and logs.** The public catalog endpoint supplies project and achievement edits. Visitor logging requires the owner’s switch and a visitor’s explicit consent. The Vercel server forwards the platform-reported IP to Render using the shared key. The backend retains visit timestamps and IPs for seven days. Sensitive values should never appear in browser code, commits, screenshots, or handoff notes.

## Verification and remaining integration work

The previous production build, TypeScript check and browser review passed before this source-folder reorganization. This reorganization was checked against the installed Next.js `src/` guidance, and the project aliases and known file references were updated; a new build was not run. Earlier browser checks covered the About and achievements spreads, wallpapers, tray states, weather, volume, clock, calendar, keyboard entry, reduced motion, and tab metadata.

Earlier local checks covered journal dragging and phone page turns, typed greeting, inbox validation/retries, dashboard login and archive, content editing, cursor hotspot, music playback and track advance. Storage and notification error-path tests used disposable SQLite and a mock mail provider. After the Atlas IP access-list update, a local authenticated ping and read of the messages collection succeeded.

The local backend has no notification sender configured at this checkpoint. Receiving a real email still requires a Resend sending key and verified sender. Live connectivity from Render after the Atlas allowlist change, hosted message readback, and real email receipt remain unverified. Review frontend and backend changes separately before a deployment.
