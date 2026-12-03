# Vercel frontend and Render inbox

The browser submits to the portfolio’s existing Messaging URL. A server-side proxy forwards the request to Render, which validates it and saves it in the dashboard Inbox. A separate worker emails a new-message notification to husnain.offsec@gmail.com using Resend. The private inbox uses the same proxy so its address and sign-in work on the portfolio domain.

## 1. Create the Render service

In Render, choose **New → Blueprint**, select your private `portfolio-backend` repository and apply its root `render.yaml`. Leave Root Directory empty. Render builds the service with npm and TypeScript and starts the service on Render’s assigned port. The Blueprint selects the free instance type.

Enter the following secrets from the backend repository’s local `.env` in the Render dashboard.

| Render variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend sending key (backend only) |
| `CONTACT_FROM_EMAIL` | Sender address on a Resend-verified domain |
| `MONGODB_URI` | Complete Atlas connection string, including credentials |
| `PORTFOLIO_ADMIN_PASSWORD` | Owner’s inbox password |
| `MONGODB_DB` | Existing database name, default `sheriff_portfolio` |

Use the same database and `messages` collection to keep existing Atlas messages available. If prior messages were saved in the local SQLite file, those remain local. The database user needs read/write access to the inbox database. Add your Render service’s outbound IP ranges to the Atlas network access list.

After deployment, visit `https://YOUR-SERVICE.onrender.com/healthz` for a process check. From the backend checkout, `npm run check:atlas` tests the local Atlas configuration with a read-only ping.

## 2. Connect the existing Vercel frontend

Keep the existing Vercel project root at the repository root. Add `INBOX_API_URL` to **Settings → Environment Variables** with the Render service’s HTTPS origin, then redeploy. Configure Preview separately if preview deployments should use a different inbox. The frontend needs only the service URL for this integration.

## 3. Verify the hosted workflow

Open Messaging on the Vercel site, send a short test note and confirm it appears under Inbox in the control desk. With the notification sender configured, check husnain.offsec@gmail.com for the alert. Use the existing private control URL with username `sheriff` and your Render admin password. The private route shows an HTML sign-in form. Successful sign-in sets a four-hour, HTTP-only cookie scoped to the control route. An idle free service can take time to wake on the first request.

## Credentials

Keep the backend’s `.env` local. The former README records a previously tracked environment file. Rotate credentials from that historical file if they are still active.

## Dashboard and visitor logs

The control desk manages the inbox and archive, portfolio projects and achievements, visitor logging, and storage status. Edits are stored in the backend database; the public portfolio reads the catalog on each page load. When the backend is unavailable the portfolio uses its bundled content and retains unsent drafts in the open message form.

Visitor logging starts off. For production, set the same random server-only PORTFOLIO_VISIT_KEY on Render and Vercel, redeploy both services, then enable logging under Visitor logs. The splash offers a voluntary checkbox. An opted-in visit records only the Vercel-reported IP and UTC time. MongoDB expires records after seven days; the dashboard filters expired entries. Users who enter with the checkbox clear produce no dashboard visit record. Local loopback testing records 127.0.0.1. Changing the admin password invalidates existing sessions.
