# Vercel frontend and Render inbox

The browser submits to the portfolio’s existing Messaging URL. A server-side proxy forwards the request to Render, which validates it and stores the message in MongoDB Atlas. The private inbox uses the same proxy so its address and sign-in work on the portfolio domain.

## 1. Create the Render service

In Render, choose **New → Blueprint**, select your private `portfolio-backend` repository and apply its root `render.yaml`. Leave Root Directory empty. Render builds the service with npm and TypeScript and starts the service on Render’s assigned port. The Blueprint selects the free instance type.

Enter the following secrets from the backend repository’s local `.env` in the Render dashboard.

| Render variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Complete Atlas connection string, including credentials |
| `PORTFOLIO_ADMIN_PASSWORD` | Owner’s inbox password |
| `MONGODB_DB` | Existing database name, default `sheriff_portfolio` |

Use the same database and `messages` collection to keep existing Atlas messages available. If prior messages were saved in the local SQLite file, those remain local. The database user needs read/write access to the inbox database. Add your Render service’s outbound IP ranges to the Atlas network access list.

After deployment, visit `https://YOUR-SERVICE.onrender.com/healthz` for a process check. From the backend checkout, `npm run check:atlas` tests the local Atlas configuration with a read-only ping.

## 2. Connect the existing Vercel frontend

Keep the existing Vercel project root at the repository root. Add `INBOX_API_URL` to **Settings → Environment Variables** with the Render service’s HTTPS origin, then redeploy. Configure Preview separately if preview deployments should use a different inbox. The frontend needs only the service URL for this integration.

## 3. Verify the hosted workflow

Open Messaging on the Vercel site, send a short test note and confirm it appears in the owner’s private inbox. Use the existing private control URL with username `sheriff` and your Render admin password. An unauthenticated request should prompt for credentials. An idle free service can take time to wake on the first request.

## Credentials

Keep the backend’s `.env` local. The former README records a previously tracked environment file. Rotate credentials from that historical file if they are still active.
