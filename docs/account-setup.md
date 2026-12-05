# Set up accounts locally

OpenLearning's learning pages work without an account. Google or GitHub sign-in and cross-device progress additionally need the separate Node.js API and MongoDB Atlas.

## 1. Allow your computer to connect to Atlas

1. Sign in to [MongoDB Atlas](https://cloud.mongodb.com/) and choose the project containing your cluster.
2. Open **Database** and confirm the cluster is running. If it is paused, choose **Resume** and wait until it is ready.
3. Under **Security**, open **Database & Network Access** (in some Atlas layouts, **Network Access**).
4. Open the **IP Access List** tab, choose **Add IP Address**, select **Add Current IP Address**, and confirm. Wait until the entry is active.
5. In **Database Users**, check that your database user has permission to read and write the `openlearning` database. A user scoped to this database needs the `readWrite` role.

The access-list entry above covers the computer/network you are using now. If your public IP changes, add the new address. A deployed backend connects from its hosting provider, so that host needs its own Atlas network access; your computer's entry will not grant it access. See [Atlas connection prerequisites](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/) and [connection troubleshooting](https://www.mongodb.com/docs/atlas/troubleshoot-connection/).

## 2. Configure the API

From the repository root, install dependencies:

```sh
npm install
npm install --prefix server
```

If `server/.env` does not exist, copy `server/.env.example` to `server/.env`. Open `server/.env` on your own computer and set:

- `MONGODB_URI`: your Atlas connection string, including the database user's username and password. If the password contains special URI characters, percent-encode them in the connection string.
- `GOOGLE_CLIENT_ID`: your Google OAuth **Web application** client ID. The Google client secret is not needed by this sign-in flow.
- `SESSION_SECRET`: a unique random secret of at least 32 bytes. Generate one locally using `openssl rand -hex 32` and paste it into this field.
- `ALLOWED_ORIGINS`: the exact frontend origins allowed to call the API, separated by commas. For local development, this can be `http://localhost:4321,http://127.0.0.1:4321`.

Do not commit the `.env` file or share its contents. Restart the API after changing it.

With the cluster accessible and the environment set, run:

```sh
npm run init-db --prefix server
```

This creates the `openlearning` database and the `users` and `progress` collections if they do not already exist. Existing data is retained. A successful command prints `OpenLearning database is ready.`

## 3. Configure Google and the frontend

In [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients), open the **Web application** client whose ID matches the API's `GOOGLE_CLIENT_ID`. Under **Authorized JavaScript origins**, add `http://localhost` and `http://localhost:4321` for local development, plus the deployed frontend origin, such as `https://openlearning.ankit-kotnala12.workers.dev`. Add `https://ankit-kotnala.github.io` too if you still serve the GitHub Pages site. Each origin is a separate entry and contains no path. If you use `127.0.0.1` locally, add that origin separately. This popup flow does not need these entries under **Authorized redirect URIs**. Save the changes; [Google notes that they can take five minutes to a few hours to take effect](https://support.google.com/cloud/answer/15549257).

If `.env` in the repository root does not exist, copy `.env.example` to `.env`. Set `PUBLIC_GOOGLE_CLIENT_ID` to the same client ID as the API and set `PUBLIC_API_URL=http://127.0.0.1:8787` for local development. These two values are public frontend configuration; neither should contain a password or client secret.

## Optional: GitHub sign-in

Create a GitHub OAuth App under **Settings → Developer settings → OAuth Apps**. Set its Homepage URL to the deployed OpenLearning frontend and its Authorization callback URL to the backend callback, for example `https://openlearning-api.vercel.app/api/auth/github/callback`. Add `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and the exact same `GITHUB_CALLBACK_URL` to the backend environment. The GitHub secret must stay in the backend; never add it to frontend variables. The account API advertises GitHub sign-in only when its client credentials, callback URL, and allowed frontend origin are valid. The flow requests only basic profile and verified email access. GitHub identities are kept distinct from Google and email accounts; matching email addresses are not silently merged.

Run the API and frontend in separate terminals:

```sh
npm run dev --prefix server
```

```sh
npm run dev
```

Open Astro's local URL, focus the search field, and choose **Sign in**. The account dialog opens without leaving the page. **My learning** appears after sign-in, and existing browser progress can then be explicitly imported. Without the API, learners can still read lessons and save progress in their browser, but My learning requires an account.

## 4. Deploy the account service

The frontend is a static site and can run on GitHub Pages or Cloudflare Pages. The account API is a separate Node.js service. For Vercel, select `server/` as the project root; its `api/` files are Vercel Functions. Set the backend variables from `server/.env.example` in Vercel's private environment settings. Include the deployed frontend origin in `ALLOWED_ORIGINS` and set `PUBLIC_SITE_URL` to that same frontend origin. Keep `GITHUB_CALLBACK_URL` pointed at the Vercel API callback, for example `https://openlearning-api.vercel.app/api/auth/github/callback`, and set that exact URL in the GitHub OAuth App. Redeploy the Vercel API after changing its code or variables. Configure Atlas to allow the backend's outbound network, not just your computer's IP. Vercel functions normally use dynamic outbound IPs; its [static-IP option](https://vercel.com/changelog/static-ips-are-now-available-for-more-secure-connectivity) is available on paid plans. Check the host's current network options before choosing a deployment setup.

For Cloudflare Pages, build from the repository root with `npm run build` and publish `dist/`. Set `PUBLIC_API_URL` to the separate API origin (for this setup, `https://openlearning-api.vercel.app`), `PUBLIC_GOOGLE_CLIENT_ID` to the public Web client ID, and `SITE_URL` to the Cloudflare frontend origin. Leave `DISHASTACK_BASE` unset when serving at the domain root. Redeploy Pages after changing build variables. The static Pages host does not provide `/api/auth`; the frontend calls the separate API through `PUBLIC_API_URL`. Never put the MongoDB URI, OAuth client secret, or session secret in Pages variables or frontend files.

For GitHub Pages, add `PUBLIC_API_URL` (the deployed API origin) and `PUBLIC_GOOGLE_CLIENT_ID` (the public client ID) in **Settings → Secrets and variables → Actions → Variables**. Set `SITE_URL` to `https://ankit-kotnala.github.io` and `DISHASTACK_BASE` to `/OpenLearning` for the project site. A new Pages build is needed after changing these variables.
