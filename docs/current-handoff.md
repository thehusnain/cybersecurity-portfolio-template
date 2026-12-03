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

Open [the desktop](http://localhost:3000) or [the local owner desk](http://localhost:3000/sh3!ff-c0ntr0l). The backend exposes a [process health check](http://localhost:4000/healthz). A successful health check only confirms that the process is running. The parent launcher accepts FRONTEND_PORT and BACKEND_PORT. Ctrl+C stops both children. Restart the launcher after editing backend TypeScript or environment variables; the backend dev command builds once at startup.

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
| Splash and browser tab | SplashEntry.tsx and splash-entry.css. Clicking or pressing Enter/Space plays desktop-entry.wav at the saved volume and reveals the desktop through a fresh pattern of irregular shards. splash-fracture.ts builds shared polygon boundaries with smaller fragments around the entry point. A keyboard activation starts at the center. Reduced-motion visitors enter directly; volume zero silences the chime. The optional visit consent checkbox remains separate. app/layout.tsx declares “Husnain \| Cybersecurity Portfolio” and the 32px transparent shield at public/portfolio-icon.png. |
| Desktop | portfolio.tsx and field-book.css. About Me, Messages, Projects, Search and Resume launch the main apps. DesktopGlyph.tsx maps the desktop, tray and Music controls to the transparent 24-pixel drawings in public/assets/desktop/desktop-glyphs.png. The shared mask uses deep teal (#14565d) on light wallpapers and pale seafoam (#a8e8d8) on dark wallpapers. The --glyph-ink token in field-book.css controls artwork separately from label and clock text. The bottom-right pixel portrait uses the owner’s supplied PFP. The intro types a short bio and links Fsociety pk to https://fsocietypk.tech. |
| Toolbar, clock and calendar | SystemTray.tsx, TrayCalendar.tsx and system-tray.css. Settings, Paint, Weather, Volume and Wi-Fi use the shared monochrome atlas at 24px. Buttons and toolbar have transparent backgrounds. Labels and clock ink adapt to the wallpaper. The local 24-hour clock includes seconds. The date opens a browsable month grid with Today, previous/next, and keyboard dismissal. |
| Tray panels | Weather requests browser location and fetches local conditions from Open-Meteo. Denial or failure exposes a retry. Volume controls global audio, including mute. The network panel uses browser online/offline state; connection type is shown only when the browser supplies it. Popovers have an opaque paper surface for legibility. |
| Wallpapers and typography | SystemSettings.tsx, wallpapers.ts and app/fonts.css. Five cyber wallpapers have light/dark tone metadata. Settings saves the selection locally. Westfalia is supported when a licensed webfont is supplied under public/fonts/westfalia. The included face is Caveat Brush. |
| Journal | AboutJournal.tsx, JournalScrap.tsx and about-journal.css. The closed book opens to Husnain’s BSCS story and cybersecurity interests, a Pakistan flag beside his portrait, and web-security lab notes. The portrait, note and illustrated lab postcard can be lifted; they settle back on release. Tap a tool sticker for its use. Narrow screens have a page-turn control. |
| Messages | MessagingWindow.tsx and messaging-window.css. Husnain’s avatar appears beside three typing dots, followed by the greeting. The compact composer validates name, reply email and message, retains drafts on failure, and reuses the request ID on retry. Enter sends and Shift+Enter starts a line. |
| Search and evidence | TraceBrowser.tsx searches the portfolio and has a gravity mode. Projects, honors, certificates, CTFs and internships remain accessible. data.ts holds the bundled records. PortfolioContent.tsx overlays published projects and achievements from the backend and keeps the bundled content available on failure. |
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
