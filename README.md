# OpenLearning

OpenLearning is a community-built library for learning technology. Read lessons for free, follow a course or jump to a specific idea, and help improve explanations for the next person.

Every lesson links to its source and a GitHub issue flow. Contributors can add their name and GitHub handle to the lesson they improve; the lesson page and contributor directory use those credits after the change is merged and the site is rebuilt. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started and [the product direction](docs/product-direction.md) for the intent behind the project.

## Run locally

Install Node.js 22.22 or newer and npm, then run:

```sh
npm install
npm run dev
```

Open the local URL printed by Astro. Use `npm run check` for Astro and TypeScript diagnostics, `npm run build` to generate the static site, and `npm run preview` to serve the build locally.

## Stack and structure

Astro renders the learning library as static HTML, with TypeScript for content and small browser interactions. The frontend can be deployed to GitHub Pages. A separate Node.js API verifies Google sign-in and stores account progress in MongoDB. Lessons remain open without an account; browser-only progress can be imported after signing in. My Learning and its backup tools are available to signed-in learners.

```text
src/
├── content/lessons/     # One typed file per lesson and its contributor credits
├── data/                # Course, topic, project, and GitHub link definitions
├── components/          # Shared navigation, lesson display, and controls
├── layouts/             # Shared page layout and metadata
├── pages/               # Static routes for learning and the community
├── scripts/             # Browser search, progress, and practice interactions
└── styles/              # Shared and community visual systems
```

`src/data/learning.ts` defines the courses and collects lesson files. To add a lesson, add a file under `src/content/lessons/` and include its slug in a course's `lessonSlugs` array. See [the contribution guide](CONTRIBUTING.md) for an example and the review process.

The existing web course is a starter course; Python and AI are previews. Some topic links point to external references. The library grows as material is contributed and reviewed.

## Deployment

`npm run build` generates a static site in `dist/`. The GitHub Pages workflow builds with a base path matching the repository name and publishes after a push to `main`. In the repository's GitHub settings, select **Pages → Build and deployment → Source → GitHub Actions** to enable it. For the `OpenLearning` repository, the site is served at `/OpenLearning/`. To test that project-site path locally, run `DISHASTACK_BASE=/OpenLearning npm run build` and then `DISHASTACK_BASE=/OpenLearning npm run preview`. The workflow also configures contribution links for the repository being built.

The GitHub edit links target the `main` branch and become available for a new lesson once its file has been merged there.

## Google accounts and MongoDB

GitHub Pages cannot run database or authentication code. Deploy the separate `server/` directory to a Node.js host such as Vercel (set the project root directory to `server`). The two serverless endpoints are `/api/auth` and `/api/progress`. MongoDB credentials and the session signing secret must only be configured on that backend, never in the static site or the repository.

1. Create a Google OAuth **Web application** client. Add the frontend origins you use, for example `https://ankit-kotnala.github.io` and `http://localhost:4321`, as authorized JavaScript origins. The Google web client ID is public; this ID-token flow does not require a Google client secret.
2. Configure the backend environment using the names in [server/.env.example](server/.env.example): `MONGODB_URI`, `GOOGLE_CLIENT_ID`, a unique random `SESSION_SECRET` of at least 32 bytes, and a comma-separated `ALLOWED_ORIGINS` list. Generate a secret locally with `openssl rand -hex 32`. Configure MongoDB Atlas network access for the backend host; verify its outbound networking and access-list requirements before deploying.
3. Install the API dependencies with `npm install --prefix server`. With its environment configured, `npm run init-db --prefix server` creates the `openlearning` database and its `users` and `progress` collections if they do not already exist. It does not clear existing data.
4. Set the frontend's public `PUBLIC_API_URL` to the backend origin and `PUBLIC_GOOGLE_CLIENT_ID` to the same Google client ID. For GitHub Pages, add both as repository **Variables** with those names; the workflow includes them in the static build. They are public configuration, not secrets.

Email sign-up and password recovery are optional until Gmail is configured on the backend. Use a dedicated Google account with 2-Step Verification and create a Google **App Password** for OpenLearning. Set `GMAIL_USER`, `GMAIL_APP_PASSWORD`, and `PUBLIC_SITE_URL` in the backend environment; for the published site the URL is `https://ankit-kotnala.github.io/OpenLearning/`. Keep the app password private and never put it in frontend variables or Git. See [Google's App Password instructions](https://support.google.com/accounts/answer/185833) and [Gmail's sending limits](https://support.google.com/mail/answer/22839). The API caps sign-up and reset emails at 100 per UTC day to help protect the sender's quota.

Email registration first sends a one-time verification link; the learner chooses a password after opening it. Passwords require at least 15 characters, and a reset invalidates earlier sessions. Email and Google sign-in create separate accounts for now, even if they use the same address; they are not linked automatically.
5. For local development, if the files do not already exist, copy [.env.example](.env.example) to `.env` and [server/.env.example](server/.env.example) to `server/.env`, then fill in your own values locally. Start the API with `npm run dev --prefix server` and the site with `npm run dev` in separate terminals. The `.env` files are ignored by Git.

Google credentials are verified on the API, which issues an eight-hour account session. Account progress is kept separately from existing browser-only progress; learners can explicitly import their browser progress after signing in. Sync uses version checks so conflicting changes on two devices require a choice instead of silently overwriting one another. Progress remains usable on the current device if the API is unavailable.

For a step-by-step walkthrough of Atlas, Google, and local account configuration, see [docs/account-setup.md](docs/account-setup.md).

## Learning library

The [learning library registry](content-library/README.md) contains the broader subject curriculum, original starter drafts, source catalog, and downloadable study guides. Read [the research](docs/research/platform-analysis.md) and [the publishing plan](docs/research/content-program.md) for how this material is organized. Run `npm run library:check` to validate it. The [MongoDB importer](server/scripts/import-library.mjs) defaults to a dry run; its usage is documented with the registry.

## Licenses

- Platform software and original code examples: [MIT](LICENSE).
- Original lesson explanations, questions, exercises, project briefs, and other instructional text: [CC BY-SA 4.0](CONTENT_LICENSE.md).

External references retain their own terms. For more on attribution and contributions, see [CONTRIBUTING.md](CONTRIBUTING.md).
