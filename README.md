# BrewStamp

A self-service café loyalty-card studio built with Next.js. Café owners create a program, share a join link or QR code, add stamps, and redeem rewards. Customers open a mobile card and see updated progress.

## What is included

- Responsive owner dashboard with a sample café
- Program creation and editing, including card colours and stamp goals
- Customer enrollment by link or QR code
- Customer cards with automatic refresh, stamp and reward tracking
- Private owner workspace link for reopening the dashboard on another device
- Neon Postgres persistence when `DATABASE_URL` is configured

## Run locally

Install Node.js 22 or newer. From this folder run:

```sh
npm install
npm run dev
```

Open http://localhost:3000. Without a database the dashboard runs in local preview mode. Preview data stays in that browser and cannot be shared as live cards.

For a live local workspace, create `.env.local` in this folder with:

```text
DATABASE_URL=your_neon_postgres_connection_string
```

Restart the dev server after changing the file.

## Deploy to Vercel

1. Extract the project ZIP. Put the contents of this folder in a GitHub repository, or deploy the folder with the Vercel CLI.
2. Create a Neon Postgres project at https://neon.tech and copy its connection string from the connection dialog.
3. In Vercel, select **Add New → Project**, import the repository and use the detected Next.js framework.
4. In **Settings → Environment Variables**, add `DATABASE_URL` with the Neon connection string for Production. Add it to Preview too if you want preview deployments to use a database. A separate database is recommended for previews.
5. Deploy or redeploy after adding the variable. Open the production URL and choose **Create program**.
6. In **Settings → Copy owner link**, save the private link somewhere only the café owner can access. This link grants dashboard management access. Share only the customer join link from **Share & QR** with customers.

The app creates its three tables on first use. The database account needs permission to create tables. A configured database is required for live sharing and cross-device stamp updates.

Official setup references
- https://vercel.com/docs/frameworks/full-stack/nextjs
- https://vercel.com/docs/environment-variables/managing-environment-variables
- https://neon.com/docs/serverless/serverless-driver

## Using the live app

1. Create a program with the café name, reward description, stamp goal and colour.
2. Save the owner link from Settings. Each new program has its own owner link.
3. Open Share & QR. Copy the join link, send it on WhatsApp or download the QR image.
4. Customers enter their name to create a card. They should bookmark their personal card link.
5. Staff use Customers to add a stamp after a purchase. Once the card reaches its goal, select Redeem. The stamp count resets for the next cycle.

## Scope

This is a starter product for a small pilot. Owner access uses a private link saved on the device, with no email recovery or staff accounts. Anyone with the owner link can manage the program. Customer names are visible to the owner and on the individual card link. Avoid collecting sensitive information. Before a commercial rollout, plan for account recovery, staff roles, customer privacy and consent, backups, usage limits and operational support. Hosting and database plans have usage limits and may incur costs.
