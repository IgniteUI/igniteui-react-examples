# AGENTS.md

Instructions for coding agents working in this repository. Setup and contributor workflows for people are in [README.md](README.md).

## What this repo is

About 1,040 React samples for Ignite UI for React, plus an Astro site (the samples browser) that builds them all into one static site. The site is deployed to https://www.infragistics.com/react-demos, and the product docs embed its pages and read its code-viewer JSON, so URLs and output files are a public contract.

Branch from and target `vnext`, which deploys to staging. `master` deploys to production.

## Layout

| Path | Contents |
|------|----------|
| `samples/<group>/<component>/<name>/` | One sample: `src/index.tsx`, which is what makes it a sample, and the files it imports. No `package.json`, `tsconfig.json` or `README.md`; see [Project files](#project-files). |
| `src/pages/[...slug].astro` | The page for each sample: puts its CSS in `<head>`, then lazy-loads and mounts its default export |
| `src/pages/index.astro`, `src/pages/nav.json.ts`, `src/scripts/nav.ts` | Index and sidebar, built from folder names (there is no registry) |
| `src/pages/samples/[...slug].astro` | Redirects old `/samples/<slug>` URLs |
| `astro.config.mjs` | Vite plugins the sample contract below depends on (their comments explain why), and legacy redirects |
| `scripts/`, `scripts/lib/` | Repo scripts and their data: `templates.js`, `unpublished.json`, `skip-type-check.json` |
| `public/web.config` | IIS config, shipped at the root of the deployed site |
| `tests/smoke/` | Playwright smoke tests against the production build |

Build output is git-ignored and regenerated: `dist/`, `public/code-viewer/`, `public/ig-themes/`, `.astro/`. Don't edit or commit it.

## Project files

A sample runs in the samples browser (`npm run dev`), which needs no per-sample project files. The docs open it in StackBlitz as a standalone Vite project, built from the code-viewer JSON. `npm run generate:code-viewer` creates that project's files:

- `package.json`: the packages the sample imports, plus the Ignite UI packages they need alongside (declared peers, and the optional peers listed in `SUBPATH_PEERS`). Versions come from the root `package.json`, so a package a sample imports must be a root dependency. The toolchain (TypeScript, Vite and its plugins, the React types) comes from `TOOLING` in `scripts/generate-code-viewer.js`.
- `tsconfig.json`: the compiler options of `tsconfig.samples.json`, which `check:samples` uses. `samples/tsconfig.json` extends the same file, so editors check sample files with these options too.
- `index.html` and `vite.config.js`: the templates in `scripts/lib/templates.js`, or the sample's own copy when it has one. Keep an own copy only when the sample needs a different one: a Tailwind or Sass `vite.config.js`, or an `index.html` with an extra stylesheet or attribute.

`npm run check:samples` fails when a sample folder holds anything else, or an `index.html` or `vite.config.js` that matches the template.

## Generated and hand-maintained samples

About 560 samples, mostly charts, gauges, maps and grids, are exported from [igniteui-xplat-examples](https://github.com/IgniteUI/igniteui-xplat-examples). The next export overwrites edits made here. Check before editing a sample:

```bash
curl -s -o /dev/null -w "%{http_code}\n" \
  https://raw.githubusercontent.com/IgniteUI/igniteui-xplat-examples/main/samples/<group>/<component>/<name>.json
# 200: generated   404: hand-maintained
```

- **Generated**: change the source in igniteui-xplat-examples (the sample's JSON, or `code-gen-library` for data sources and handlers). Patch the sample here as well only when the fix can't wait for the next export, and say so in the PR. Don't restyle generated code (class components, `IgrXxxModule.register()`, `render(): JSX.Element`); it is the generator's output.
- **Hand-maintained**: function components with hooks, and no `register()` calls for `igniteui-react` components, which no longer need them.

An export brings only the sample's `src/`. The xplat React template is a full project, so if an export adds `package.json`, `tsconfig.json`, `index.html` or `vite.config.js` to a sample folder, delete them (`check:samples` lists them) and keep only a real override.

## The sample contract

- `src/index.tsx` must `export default` the sample component and end with the standalone mount, rendering one self-closing element:
  ```tsx
  const root = ReactDOM.createRoot(document.getElementById('root')!);
  root.render(<Sample/>);
  ```
  The site strips these lines and mounts the default export itself. The build fails if either is missing.
- Import stylesheets only from `src/index.tsx`, and only in two shapes: an IG theme (`igniteui-webcomponents/themes/{light|dark}/{material|bootstrap|fluent|indigo}.css`, or the same path under `igniteui-react-grids/grids/themes/`), or a file next to it (`./index.css`). The page moves exactly these into `<head>`. Other shapes still load, but late, so the sample flashes unstyled.
- Import IG packages by their unscoped names (`igniteui-react-grids`), never `@infragistics/...`. The deploy installs the licensed builds, and a Vite plugin redirects the imports.
- A sample's folder path is its public URL, `/react-demos/<group>/<component>/<name>`, and the docs link to it and read `code-viewer/<group>/<component>/<name>.json`. Don't rename, move or delete a sample without coordinating with the docs.
- Samples in `scripts/lib/unpublished.json` stay in the repo but are left out of the site and the code viewer.

## Changing things

- Start a new sample with `npm run add:sample <group>/<component>/<name>`, not by copying a folder; it creates `src/index.tsx` and `src/index.css` from the templates in `scripts/lib/templates.js`.
- Change package versions with `npm install <package>@<version>` and commit `package.json` and `package-lock.json`. The samples' StackBlitz projects take the new versions from the root `package.json`.
- Don't add `package.json`, `tsconfig.json`, `README.md`, `.eslintrc.js`, `sandbox.config.json` or `.devcontainer/` to samples. They were removed on purpose.
- Files use LF line endings (`.gitattributes`). Match the indentation of the file you edit: most samples use 4 spaces; the site, scripts and tests use 2.

## Checks

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs these on every PR to `vnext` and `master`. Run them before you call a change done:

```bash
npm run check                           # astro check of src/ and tests/
npm run check:samples                   # sample folders, then type-check every sample, ~30 s
BASE_PATH=/react-demos npm run build    # the deployed shape, ~2 min
BASE_PATH=/react-demos npm run test:smoke
```

- For a change confined to samples, the quick loop is `npm run check:samples`, then `npm run dev` and opening `http://localhost:4200/<group>/<component>/<name>` with no console errors. Run the full build and smoke tests before opening the PR, and always when you touch `src/`, `astro.config.mjs`, `public/` or `scripts/`.
- `check:samples` fails on project files in a sample folder (see [Project files](#project-files)), and on any type error in a published sample. Fix the error; don't unpublish a sample to silence it. The one exception is a generated sample: fix it in igniteui-xplat-examples, and list it with its error in `scripts/lib/skip-type-check.json` until the export brings the fix, then remove it.
- The smoke tests need a build made with the same `BASE_PATH`, and Chromium: `npx playwright install --only-shell chromium`.
- In Git Bash on Windows, `BASE_PATH=/react-demos` is rewritten into a Windows path and the build fails. Prefix the command with `MSYS_NO_PATHCONV=1`, or set the variable in PowerShell.

## Deploy contract

[.github/workflows/build-and-deploy.yml](.github/workflows/build-and-deploy.yml) builds `dist/` with `BASE_PATH=/react-demos`, zips its contents into `react-demos.zip` (artifact `react-demos-artifact`), and triggers IgniteUI/igniteui-actions, which syncs the zip into the IIS site folder and deletes every file the zip doesn't contain. Keep these in every build:

- `web.config` at the root of `dist/`, from `public/web.config`. It serves Astro's `<path>/index.html` for extensionless URLs.
- A page per published sample at `/<group>/<component>/<name>`, plus the redirects from `/samples/<slug>` and `/<group>/<component>-<name>`.
- `code-viewer/<group>/<component>/<name>.json` for every published sample, in the schema documented in `scripts/generate-code-viewer.js`. The docs code viewer and its StackBlitz export read these files.
