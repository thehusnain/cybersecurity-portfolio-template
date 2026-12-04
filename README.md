# Husnain Fiaz · Cybersecurity portfolio

An interactive desktop portfolio with a field journal, certificate album, CTF results, project archive and private messaging.

| Directory | Contents |
| --- | --- |
| `app/` | Next.js pages, global styles and two thin server-side inbox proxy routes |
| `components/portfolio/` | Desktop apps, interactions and portfolio content in `data.ts` |
| `public/assets/` | Certificates, CTF evidence, achievements, internships and desktop assets. Desktop content is grouped into `icons/`, `toolkit/`, `tray/` and `wallpapers/`. |
| `public/fonts/` | Active self-hosted typeface fallback and its license |
| `public/sounds/` | User interface, keyboard and interaction audio |
| `design/` | Design references, artwork studies and source recordings |
| `tooling/sites/` | Optional starter integrations for Cloudflare and Sites |
| `docs/` | Deployment guide and historical handoff |

## Local development

Use Node 22.18 or newer. The API lives in a separate private repository, `portfolio-backend`. In the local `my-portfolio` workspace, run `npm run dev` from the parent directory to start both services. For individual development, start the API and frontend separately.

```sh
cd ../backend
npm ci
npm run dev
```

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm dev
```

Open the portfolio at `http://localhost:3000`. The frontend proxies inbox requests to port 4000 in development. The backend reads its local settings from its own `.env`. Without a MongoDB URI, development uses SQLite in the backend’s ignored `.local/` directory.

## Deployment

Deploy the frontend from the repository root on Vercel and the inbox from its separate repository on Render. Configure the two hosts using the [deployment guide](docs/deployment.md). Keep original evidence and asset license files alongside their assets.
