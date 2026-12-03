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

In [Google Auth Platform → Clients](https://console.cloud.google.com/auth/clients), open the **Web application** client whose ID matches the one in your `.env` files. Under **Authorized JavaScript origins**, add `http://localhost` and `http://localhost:4321` for local development and `https://ankit-kotnala.github.io` for the GitHub Pages site, each as a separate entry. An origin contains no path. If you use `127.0.0.1` locally, add that origin separately. This popup flow does not need these entries under **Authorized redirect URIs**. Save the changes; [Google notes that they can take five minutes to a few hours to take effect](https://support.google.com/cloud/answer/15549257).

If `.env` in the repository root does not exist, copy `.env.example` to `.env`. Set `PUBLIC_GOOGLE_CLIENT_ID` to the same client ID as the API and set `PUBLIC_API_URL=http://127.0.0.1:8787` for local development. These two values are public frontend configuration; neither should contain a password or client secret.

## Optional: GitHub sign-in

Create a GitHub OAuth App under **Settings → Developer settings → OAuth Apps**. Set its Homepage URL to the deployed OpenLearning URL and its Authorization callback URL to the backend callback, for example `https://openlearning-api.vercel.app/api/auth/github/callback`. Add `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, and the exact same `GITHUB_CALLBACK_URL` to the backend environment. The GitHub secret must stay in the backend; it is never added to GitHub Pages or frontend variables. The account API advertises GitHub sign-in only when its client credentials, callback URL, and allowed frontend origin are valid, so the button appears automatically after the API is redeployed. The flow requests only basic profile and verified email access. GitHub identities are kept distinct from Google and email accounts; matching email addresses are not silently merged.

Run the API and frontend in separate terminals:

```sh
npm run dev --prefix server
```

```sh
npm run dev
```

Open Astro's local URL, focus the search field, and choose **Sign in**. The account dialog opens without leaving the page. **My learning** appears after sign-in, and existing browser progress can then be explicitly imported. Without the API, learners can still read lessons and save progress in their browser, but My learning requires an account.

## 4. Deploy the account service

GitHub Pages can host the static frontend, but it cannot run the API. Deploy the `server/` directory as a separate Node.js service. For Vercel, select `server` as the project root; the `api/` files are Node.js functions. Set the required backend variables from `server/.env.example` in the host's private environment settings, including `https://ankit-kotnala.github.io` in `ALLOWED_ORIGINS` and the deployed Pages URL in `PUBLIC_SITE_URL`. Configure Atlas to allow the backend's outbound network, not just your computer's IP. Vercel functions normally use dynamic outbound IPs; its [static-IP option](https://vercel.com/changelog/static-ips-are-now-available-for-more-secure-connectivity) is available on paid plans. Check the host's current network options before choosing a deployment setup. Add the three optional GitHub OAuth variables there as described above to enable GitHub sign-in.

In the GitHub repository, go to **Settings → Secrets and variables → Actions → Variables** and add `PUBLIC_API_URL` (the deployed API origin) and `PUBLIC_GOOGLE_CLIENT_ID` (the public client ID). A new GitHub Pages build is needed after changing these variables. Never put the MongoDB URI, OAuth client secret, or session secret in GitHub Pages variables or frontend files.
