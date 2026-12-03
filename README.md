# OpenLearning

**A free, open-source library for learning technology together.** Read at your own pace, practise what you learn, and help make explanations clearer for the next person.

## Learn

- Self-paced courses and focused lessons
- Practice questions, projects, and downloadable study guides
- Learning progress saved in your browser; account sync is optional

Course coverage is growing. Pages identify preview content, and linked external resources retain their own terms.

## Run locally

Requires Node.js 22.22 or newer and npm.

```sh
npm install
npm run dev
```

Astro prints the local URL. Run `npm run check` for diagnostics or `npm run build` to build the static site.

Sign-in and cross-device progress sync need the optional API and its local environment settings. See [account setup](docs/account-setup.md) and [server/.env.example](server/.env.example).

## Contribute

Found an unclear explanation, a mistake, or a missing topic? [Open an issue](https://github.com/Ankit-Kotnala/OpenLearning/issues) or send a pull request. Contributors can add their name and GitHub handle to lesson files to receive credit after their changes are merged.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow and lesson format.

## Project map

```text
src/content/lessons/  Original lesson content
src/data/             Course and learning-path definitions
content-library/      Curriculum, questions, resources, and study guides
server/               Optional account and progress API
```

The frontend is built with Astro and TypeScript and published to GitHub Pages. The optional Node.js API stores account progress in MongoDB.

## Licenses

- Software and original code examples: [MIT](LICENSE)
- Original learning content: [CC BY-SA 4.0](CONTENT_LICENSE.md)

External resources keep their original licenses and terms.
