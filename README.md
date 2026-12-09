
<div style="display: flex; flex-flow: row; font-family: 'Titillium Web'">
    <img style="border-radius: 0.25rem" alt="ignite-ui" src="https://dl.infragistics.com/x/img/browsers/ig-banner.png"/>
</div>

# Examples of Ignite UI for React Components

This repository contains over 900 examples on how to use [Ignite UI for React](https://www.infragistics.com/products/ignite-ui-react/react/components/general-getting-started.html) components:

- Charts:
[Area](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/area-chart),
[Bar](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/bar-chart),
[Column](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/column-chart),
[Composite](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/composite-chart),
[Donut](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/donut-chart),
[Financial/Stock](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/stock-chart),
[Line](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/line-chart),
[Pie](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/pie-chart),
[Polar](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/polar-chart),
[Radial](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/radial-chart),
[Scatter](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/scatter-chart),
[Shape](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/shape-chart),
[Sparkline](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/sparkline-chart),
[Stacked](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/stacked-chart),
[Step](https://www.infragistics.com/products/ignite-ui-react/react/components/charts/types/step-chart),
- Maps:
[Geographic Map](https://www.infragistics.com/products/ignite-ui-react/react/components/geo-map.html),
[Treemap](https://www.infragistics.com/products/ignite-ui-react/react/components/treemap-overview.html),
- Gauges:
[Bullet Graph](https://www.infragistics.com/products/ignite-ui-react/react/components/bullet-graph),
[Linear Gauge](https://www.infragistics.com/products/ignite-ui-react/react/components/linear-gauge.html),
[Radial Gauges](https://www.infragistics.com/products/ignite-ui-react/react/components/radial-gauge.html)
- Grids & Lists:
[Grid](https://www.infragistics.com/products/ignite-ui-react/react/components/grids/data-grid), 
[List](https://www.infragistics.com/products/ignite-ui-react/react/components/grids/list), 
[Tree](https://www.infragistics.com/products/ignite-ui-react/react/components/grids/tree), 
[Table / Grid](https://www.infragistics.com/products/ignite-ui-react/react/components/data-grid.html),
[Spreadsheet](https://www.infragistics.com/products/ignite-ui-react/react/components/spreadsheet-overview)
- Other:
[Dock Manager](https://www.infragistics.com/products/ignite-ui-react/react/components/dock-manager),
[Date Picker](https://www.infragistics.com/products/ignite-ui-react/react/components/editors/date-picker),
[Multi-Column Combobox](https://www.infragistics.com/products/ignite-ui-react/react/components/editors/multi-column-combobox)

## Branches

> **_NOTE:_** Use the [master](https://github.com/IgniteUI/igniteui-react-examples/tree/master) branch to run samples locally. Use the [vnext](https://github.com/IgniteUI/igniteui-react-examples/tree/vnext) branch only when contributing new samples.

## Preview

Browse all samples in the [React Samples Browser](https://www.infragistics.com/react-demos/samples/), or with documentation in the [React Help](https://infragistics.com/reactsite/components/general-getting-started.html).

To edit a sample in your browser, open it in the documentation and select **Edit in StackBlitz** under it.

## Setup

Clone the repository and install dependencies from the root:

```bash
git clone https://github.com/IgniteUI/igniteui-react-examples.git
cd igniteui-react-examples
git checkout master
npm install
```

## Running All Samples (Dev Server)

```bash
npm run dev
```

Open [http://localhost:4200](http://localhost:4200). The index lists every component; the sidebar lists every sample. Samples compile on demand, so there is no copy or full build step, and edits to `samples/` reload in place.

To open one sample, go to its path, e.g. [http://localhost:4200/charts/category-chart/overview](http://localhost:4200/charts/category-chart/overview). Sample folders are not standalone projects; they hold only the sample's own files.

## Building for Production

```bash
npm run build
npm run preview
```

`npm run build` first copies the Ignite UI theme sheets to `public/ig-themes/` and generates `public/code-viewer/**/*.json` (the source tabs of the docs code viewer, and the files of the StackBlitz project the docs open), then builds every sample page into `dist/`. `npm run preview` serves `dist/` on [http://localhost:4200](http://localhost:4200).

The deployed site lives under a sub-path. Set `BASE_PATH` for both commands to reproduce it:

```bash
BASE_PATH=/react-demos npm run build
BASE_PATH=/react-demos npm run preview
```

## Testing

Smoke tests run in Playwright against the production build:

```bash
npx playwright install --only-shell chromium   # once
npm run build
npm run test:smoke
```

Use the same `BASE_PATH` for the build and the tests. CI builds and tests with `BASE_PATH=/react-demos`.

## Adding a New Sample

1. Create a branch from `vnext`.

2. Scaffold the sample:
   ```bash
   npm run add:sample inputs/button/new-thing
   ```
   The folder must be exactly `samples/{group}/{component}/{name}/`, with:
   - `src/index.tsx`: `export default` the sample component, and end with the standalone mount (`root.render(<Sample />)`). The samples browser strips that mount and renders the default export itself; the build fails if either is missing. This file is what adds the sample to the browser.
   - `src/index.css`, and any data or helper files the sample imports.

   Import theme and sample CSS from `src/index.tsx` (e.g. `import './index.css';`) so the page puts it in `<head>` at first paint.

   Don't add `package.json`, `tsconfig.json`, `index.html` or `vite.config.js`. The StackBlitz project's files are generated with the code-viewer JSON, and `package.json` lists the packages the sample imports. A sample keeps its own `vite.config.js` or `index.html` only when it needs a different one, such as a Tailwind sample's `vite.config.js`.

3. Start the dev server and verify:
   ```bash
   npm run dev
   ```
   - the sample appears in the sidebar
   - it loads without errors in the browser console

4. Type-check it along with every other sample (CI runs the same check):
   ```bash
   npm run check:samples
   ```

5. Commit, push, and open a pull request targeting `vnext`. Include a screenshot of the running sample.

## Updating Ignite UI Package Versions

The root `package.json` holds the versions. The samples browser builds with them, and the samples' StackBlitz projects use them too.

1. Install the new versions from the repo root, e.g.:
   ```bash
   npm install igniteui-react@19.12.0 igniteui-react-grids@19.12.0
   ```
2. Create and merge a pull request with the updated `package.json` and `package-lock.json`.

The StackBlitz toolchain (TypeScript, Vite and its plugins, the React types) is not a root dependency, or has a different version there. Its versions are `TOOLING` in [./scripts/generate-code-viewer.js](./scripts/generate-code-viewer.js).

## Scripts Reference

| Script | Description |
|--------|-------------|
| `npm run dev` | Start the Astro dev server on port 4200 |
| `npm run build` | Copy themes, generate code-viewer JSON, build the static site to `dist/` |
| `npm run preview` | Serve `dist/` on port 4200 |
| `npm run test:smoke` | Run the Playwright smoke tests against the production build |
| `npm run check` | Type-check `src/` and `tests/` with `astro check` |
| `npm run check:samples` | Fail on project files in sample folders, then type-check every published sample, except the generated ones listed in `scripts/lib/skip-type-check.json` |
| `npm run add:sample` | Scaffold `samples/{group}/{component}/{name}/` |
| `npm run generate:code-viewer` | Regenerate `public/code-viewer/**/*.json`, including each sample's StackBlitz project files |
| `npm run copy:themes` | Copy Ignite UI theme sheets to `public/ig-themes/` |

## Learn More

To learn more about **Ignite UI for React** components, check out the [React documentation](https://www.infragistics.com/products/ignite-ui-react/react/components/general-getting-started.html).
