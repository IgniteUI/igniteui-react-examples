/**
 * Templates for sample files.
 *
 * SAMPLE_TEMPLATES are the files `npm run add:sample` creates. They are the
 * only files a sample needs: src/index.tsx and src/index.css.
 *
 * The project files a sample runs with on its own (index.html,
 * vite.config.js, package.json, tsconfig.json) are not stored per sample.
 * `npm run generate:code-viewer` builds them from the templates below for the
 * docs code viewer and its StackBlitz export. A sample keeps its own
 * index.html or vite.config.js only when it needs a different one, e.g. a
 * Tailwind or Sass sample.
 *
 * Each template is a function of the sample's names, e.g. for
 * "inputs/button/new-thing":
 *   slug      inputs/button/new-thing
 *   title     Button New Thing
 *   component ButtonNewThing
 *   pkgName   react-button-new-thing
 */

const toWords = s => s.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1));

/** Names the templates need, e.g. "inputs/button/new-thing" → title "Button New Thing". */
export function toNames(slug) {
  const [, component, name] = slug.split('/');

  return {
    slug,
    title: [...toWords(component), ...toWords(name)].join(' '),
    component: [...toWords(component), ...toWords(name)].join(''),
    pkgName: `react-${component}-${name}`,
  };
}

// The module-level mount lets the sample run standalone. The samples
// browser strips it at build time and mounts the default export itself.
const indexTsx = n => `import ReactDOM from 'react-dom/client';
import { IgrButton } from 'igniteui-react';
import 'igniteui-webcomponents/themes/light/bootstrap.css';
import './index.css';

export default function ${n.component}() {
    return (
        <div className="container sample">
            <IgrButton variant="contained">Button</IgrButton>
        </div>
    );
}

// rendering above component in the React DOM
const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<${n.component} />);
`;

const indexCss = () => `/* shared styles are loaded from: */
/* https://dl.infragistics.com/x/css/samples/shared.v8.css */
`;

/** Relative path → template, for `npm run add:sample`. */
export const SAMPLE_TEMPLATES = {
  'src/index.tsx': indexTsx,
  'src/index.css': indexCss,
};

export const indexHtml = n => `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${n.title}</title>
    <link rel="shortcut icon" href="https://dl.infragistics.com/x/img/browsers/react.png" />
    <link rel="stylesheet" href="https://dl.infragistics.com/x/css/samples/shared.v8.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/index.tsx"></script>
  </body>
</html>
`;

export const viteConfig = () => `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'build'
  },
  server: {
    open: false
  },
});
`;

/**
 * tsconfig.json for a standalone sample: the compiler options of
 * tsconfig.samples.json, which `npm run check:samples` type-checks every
 * sample with, so the two cannot drift apart.
 * @param {object} compilerOptions the options from tsconfig.samples.json
 */
export const tsconfig = compilerOptions =>
  JSON.stringify({ compilerOptions, include: ['src'] }, null, 2) + '\n';

/**
 * @param {ReturnType<typeof toNames>} n
 * @param {Record<string, string>} dependencies
 * @param {Record<string, string>} devDependencies
 */
export const packageJson = (n, dependencies, devDependencies) =>
  JSON.stringify(
    {
      name: n.pkgName,
      description: `This project provides example of ${n.title} using Infragistics React components`,
      author: 'Infragistics',
      version: '1.0.0',
      private: true,
      scripts: {
        start: 'vite --port 4200',
        build: 'tsc && vite build',
        preview: 'vite preview',
      },
      dependencies,
      devDependencies,
    },
    null,
    2,
  ) + '\n';
