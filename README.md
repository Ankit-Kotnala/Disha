# DishaStack

DishaStack is a community-built library for learning technology. Read lessons for free, follow a course or jump to a specific idea, and help improve explanations for the next person.

Every lesson links to its source and a GitHub issue flow. Contributors can add their name and GitHub handle to the lesson they improve; the lesson page and contributor directory use those credits after the change is merged and the site is rebuilt. Read [CONTRIBUTING.md](CONTRIBUTING.md) to get started and [the product direction](docs/product-direction.md) for the intent behind the project.

## Run locally

Install Node.js 22.22 or newer and npm, then run:

```sh
npm install
npm run dev
```

Open the local URL printed by Astro. Use `npm run check` for Astro and TypeScript diagnostics, `npm run build` to generate the static site, and `npm run preview` to serve the build locally.

## Stack and structure

Astro renders static HTML, with TypeScript for content and small browser interactions. The interface uses plain CSS and native browser APIs; there is no client-side UI framework or server. Progress, bookmarks, and project notes stay in the current browser, with export and import available in My Learning.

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

`npm run build` generates a static site in `dist/`. The GitHub Pages workflow builds with the `/Disha/` base path and publishes after a push to `main`. In the repository's GitHub settings, select **Pages → Build and deployment → Source → GitHub Actions** to enable it. To build the project-site version locally, run `DISHASTACK_BASE=/Disha npm run build` and then `DISHASTACK_BASE=/Disha npm run preview`.

There is no backend or cross-device account sync. The GitHub edit links target the `main` branch and become available for a new lesson once its file has been merged there.

## Licenses

- Platform software and original code examples: [MIT](LICENSE).
- Original lesson explanations, questions, exercises, project briefs, and other instructional text: [CC BY-SA 4.0](CONTENT_LICENSE.md).

External references retain their own terms. For more on attribution and contributions, see [CONTRIBUTING.md](CONTRIBUTING.md).
