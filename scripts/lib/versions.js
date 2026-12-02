/**
 * Package versions.
 *
 * SHARED  → kept in sync in the root package.json by `npm run update:ig`.
 * TOOLING → the toolchain of a standalone sample project. The root has its
 *           own (Astro, TypeScript 6), which samples do not use.
 *
 * Samples have no package.json of their own. `npm run generate:code-viewer`
 * builds one per sample for the docs StackBlitz export, with versions from
 * TOOLING, then SHARED, then the root package.json.
 *
 * To switch a package to the licensed feed, prefix its name:
 *   { name: '@infragistics/igniteui-react-charts', version: '19.6.0' }
 */

export const SHARED = [
  // Ignite UI, updated often
  { name: "igniteui-react", version: "19.11.0" },
  { name: "igniteui-react-core", version: "19.6.0" },
  { name: "igniteui-react-charts", version: "19.6.0" },
  { name: "igniteui-react-dashboards", version: "19.6.0" },
  { name: "igniteui-react-data-grids", version: "19.6.0" },
  { name: "igniteui-react-datasources", version: "19.6.0" },
  { name: "igniteui-react-excel", version: "19.6.0" },
  { name: "igniteui-react-gauges", version: "19.6.0" },
  { name: "igniteui-react-grids", version: "19.11.0" },
  { name: "igniteui-react-inputs", version: "19.6.0" },
  { name: "igniteui-react-layouts", version: "19.6.0" },
  { name: "igniteui-react-maps", version: "19.6.0" },
  { name: "igniteui-react-spreadsheet", version: "19.6.0" },
  { name: "igniteui-react-spreadsheet-chart-adapter", version: "19.6.0" },

  // Ignite UI, updated occasionally
  { name: "igniteui-webcomponents", version: "~7.5.0" },
  { name: "igniteui-react-dockmanager", version: "19.11.0" },
  { name: "igniteui-dockmanager", version: "^2.3.0" },
  { name: "igniteui-grid-lite", version: "~0.12.0" },
  { name: "igniteui-i18n-resources", version: "^2.0.0" },

  // Optional peers of igniteui-webcomponents, imported by the chat
  // markdown renderer. npm does not install optional peers; undeclared,
  // the chat samples fail to build.
  { name: "dompurify", version: "^3.4.17" },
  { name: "marked", version: "^18.0.14" },
  { name: "marked-shiki", version: "^1.2.1" },
  { name: "shiki", version: "^4.5.0" },

  // React
  { name: "react", version: "^19.3.0" },
  { name: "react-dom", version: "^19.3.0" },
];

export const TOOLING = [
  { name: "typescript", version: "^5.9.3" },
  { name: "@types/react", version: "^19.3.0" },
  { name: "@types/react-dom", version: "^19.3.0" },
  { name: "@vitejs/plugin-react", version: "^6.1.1" },
  { name: "vite", version: "^8.3.1" },

  // Tailwind samples, whose vite.config.js adds the plugin
  { name: "@tailwindcss/vite", version: "^4.3.3" },
];
