#!/usr/bin/env node
/**
 * generate-code-viewer.js: one JSON file per sample for the docs code viewer.
 *
 * Replaces `gulp updateCodeViewer`. The output schema and URL are unchanged,
 * because the docs site and its StackBlitz `sdk.openProject()` flow read them:
 *
 *   public/code-viewer/<group>/<component>/<name>.json
 *   → <base>/code-viewer/grids/grid/overview.json
 *
 * File order inside `sampleFiles`:
 *   1. src/index.tsx
 *   2. src/*.css|scss|json, by name
 *   3. src/*.ts|tsx|js data and helper files, by name
 *   4. index.html, tsconfig.json, vite.config.js, package.json
 *
 * Paths are project-relative ("src/index.tsx") so the files open as a
 * runnable project.
 *
 * The project files in 4. are not stored per sample; see lib/templates.js.
 * index.html and vite.config.js come from the sample folder when it has its
 * own, and from the templates otherwise. tsconfig.json takes its compiler
 * options from tsconfig.samples.json. package.json lists the packages the
 * sample imports, at the versions in the root package.json; the toolchain
 * comes from TOOLING below.
 */
import { existsSync, readFileSync } from 'node:fs';
import fsp from 'node:fs/promises';
import { builtinModules } from 'node:module';
import path from 'node:path';
import ts from 'typescript';

import { REPO_ROOT, findSamples } from './lib/samples.js';
import { indexHtml, packageJson, toNames, tsconfig, viteConfig } from './lib/templates.js';

const OUTPUT_ROOT = path.join(REPO_ROOT, 'public', 'code-viewer');
const MAIN_FILE = 'index.tsx';
const DATA_HEADER = 'DATA';
const SCOPE = '@infragistics/';

// Docs always show public package names, e.g. '@infragistics/igniteui-react' → 'igniteui-react'.
const SCOPED_RE = /@infragistics\/(igniteui)/g;

/** How each src/ extension is presented. Anything else is left out. */
const SOURCE_KINDS = {
  '.css': { ext: 'css', header: 'css', isMain: true, group: 'source' },
  '.scss': { ext: 'scss', header: 'scss', isMain: true, group: 'source' },
  '.json': { ext: 'json', header: 'json', isMain: false, group: 'source' },
  '.ts': { ext: 'ts', header: DATA_HEADER, isMain: true, group: 'data' },
  '.tsx': { ext: 'ts', header: DATA_HEADER, isMain: true, group: 'data' },
  // A vendored library a sample imports, e.g. odatajs: in the project, not a tab.
  '.js': { ext: 'js', header: DATA_HEADER, isMain: false, group: 'data' },
};

// ---------------------------------------------------------------------------
// Versions
// ---------------------------------------------------------------------------

const publicName = name => name.replace(SCOPE, '');

const rootPkg = JSON.parse(readFileSync(path.join(REPO_ROOT, 'package.json'), 'utf8'));

/**
 * The toolchain of a sample's StackBlitz project. The root package.json
 * doesn't declare it, or declares a different version for the samples browser
 * (TypeScript 6, where the projects use 5.9).
 */
const TOOLING = {
  typescript: '^5.9.3',
  '@types/react': '^19.3.0',
  '@types/react-dom': '^19.3.0',
  '@vitejs/plugin-react': '^6.1.1',
  vite: '^8.3.1',
  // Tailwind samples, whose vite.config.js adds the plugin
  '@tailwindcss/vite': '^4.3.3',
};

/**
 * Package → version: the root package.json, the versions the samples browser
 * builds with, then TOOLING, which wins.
 */
const VERSIONS = new Map(
  [
    ...Object.entries(rootPkg.dependencies ?? {}),
    ...Object.entries(rootPkg.devDependencies ?? {}),
    ...Object.entries(TOOLING),
  ].map(([name, version]) => [publicName(name), version]),
);

/** The installed package.json of a package, under its public or licensed name. */
function installedPackage(name) {
  for (const dir of [name, SCOPE + name]) {
    const file = path.join(REPO_ROOT, 'node_modules', dir, 'package.json');
    if (existsSync(file)) {
      return JSON.parse(readFileSync(file, 'utf8'));
    }
  }
  return null;
}

const warnings = new Set();

function versionOf(name, slug) {
  if (VERSIONS.has(name)) {
    return VERSIONS.get(name);
  }
  const installed = installedPackage(name);
  if (installed) {
    warnings.add(`${name}: not in the root package.json or TOOLING; using ^${installed.version} (${slug})`);
    return `^${installed.version}`;
  }
  throw new Error(`imports ${name}, which is not installed; add it to the root package.json`);
}

// ---------------------------------------------------------------------------
// package.json
// ---------------------------------------------------------------------------

/** Every sample project has these. */
const BASE_DEPENDENCIES = ['react', 'react-dom'];
const BASE_DEV_DEPENDENCIES = ['@types/react', '@types/react-dom', '@vitejs/plugin-react', 'typescript', 'vite'];

/** Build tools a sample may import (from CSS or vite.config.js); they go in devDependencies. */
const BUILD_TOOLS = new Set(['tailwindcss', '@tailwindcss/vite', 'sass', 'vite', '@vitejs/plugin-react']);

/** Packages a subpath import needs that npm does not install with it (optional peers). */
const SUBPATH_PEERS = {
  'igniteui-react/extras': ['dompurify', 'marked', 'marked-shiki', 'shiki'],
  'igniteui-react/grid-lite': ['igniteui-grid-lite'],
};

/** Packages an IG package imports without declaring them; the build fails without them. */
const UNDECLARED_DEPS = {
  'igniteui-react-layouts': ['igniteui-webcomponents'],
};

const NODE_BUILTINS = new Set(builtinModules.flatMap(m => [m, `node:${m}`]));

// import x from 'a'; import 'a'; export … from 'a'; import('a')
const JS_IMPORT_RE = /(?:import|export)\s[^'"`;]*?from\s*['"]([^'"]+)['"]|import\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
// @import 'a'; @use 'a'; @forward 'a' (CSS and Sass)
const STYLE_IMPORT_RE = /@(?:import|use|forward)\s+(?:url\()?['"]([^'"]+)['"]/g;

/** 'igniteui-react/extras' → 'igniteui-react'; '@scope/pkg/x' → '@scope/pkg'. */
function packageOf(specifier) {
  const parts = specifier.replace(/^~/, '').split('/');
  return specifier.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

const isBare = s => !/^(\.|\/|[a-z]+:)/i.test(s) || s.startsWith('node:');

/** Bare import specifiers in one file. */
function importsIn(file, content) {
  const style = /\.(css|scss)$/.test(file);
  const re = style ? STYLE_IMPORT_RE : JS_IMPORT_RE;
  const specifiers = [...content.matchAll(re)].map(m => m[1] || m[2] || m[3]).filter(isBare);

  // A Sass `@use 'variables'` names a local partial, not a package: count
  // style imports only when they name a package we know or have installed.
  return style
    ? specifiers.filter(s => VERSIONS.has(packageOf(s)) || installedPackage(packageOf(s)))
    : specifiers;
}

/** IG packages a package needs installed next to it, recursively. */
function addPeers(name, into) {
  const pkg = installedPackage(name);
  const optional = pkg?.peerDependenciesMeta ?? {};
  const needed = [...Object.keys(pkg?.peerDependencies ?? {}), ...(UNDECLARED_DEPS[name] ?? [])];
  for (const peer of needed) {
    const peerName = publicName(peer);
    if (!peerName.startsWith('igniteui') || optional[peer]?.optional || into.has(peerName)) {
      continue;
    }
    into.add(peerName);
    addPeers(peerName, into);
  }
}

const sortedVersions = (names, slug) =>
  Object.fromEntries([...names].sort().map(name => [name, versionOf(name, slug)]));

/**
 * @param {string} slug
 * @param {{ file: string, content: string }[]} files the sample's sources and vite.config.js
 */
function buildPackageJson(slug, files) {
  const deps = new Set(BASE_DEPENDENCIES);
  const devDeps = new Set(BASE_DEV_DEPENDENCIES);

  for (const { file, content } of files) {
    for (const specifier of importsIn(file, content)) {
      const name = publicName(packageOf(specifier));
      if (NODE_BUILTINS.has(name) || NODE_BUILTINS.has(specifier)) {
        continue;
      }
      (BUILD_TOOLS.has(name) ? devDeps : deps).add(name);
      SUBPATH_PEERS[specifier]?.forEach(peer => deps.add(peer));
    }
  }

  if (files.some(f => f.file.endsWith('.scss'))) {
    devDeps.add('sass');
  }
  for (const name of [...deps]) {
    if (name.startsWith('igniteui')) {
      addPeers(name, deps);
    }
    // Type packages the root installs for a dependency, e.g. @types/file-saver.
    const types = `@types/${name.replace('@', '').replace('/', '__')}`;
    if (VERSIONS.has(types)) {
      devDeps.add(types);
    }
  }

  return packageJson(toNames(slug), sortedVersions(deps, slug), sortedVersions(devDeps, slug));
}

// ---------------------------------------------------------------------------
// tsconfig.json
// ---------------------------------------------------------------------------

function samplesCompilerOptions() {
  const file = path.join(REPO_ROOT, 'tsconfig.samples.json');
  const { config, error } = ts.readConfigFile(file, ts.sys.readFile);
  if (error) {
    throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
  }
  return config.compilerOptions;
}

const TSCONFIG = tsconfig(samplesCompilerOptions());

// ---------------------------------------------------------------------------
// Code-viewer entries
// ---------------------------------------------------------------------------

/** One code-viewer entry. Key order matches the gulp output. */
function entry(filePath, content, ext, header, isMain) {
  return {
    hasRelativeAssetsUrls: false,
    isMain,
    fileExtension: ext,
    fileHeader: header,
    path: filePath,
    content: content.replace(SCOPED_RE, '$1'),
  };
}

/** src/ files, grouped and in output order. */
async function sourceEntries(srcDir) {
  const names = (await fsp.readdir(srcDir)).sort();
  const groups = { source: [], data: [] };

  for (const name of names) {
    const kind = SOURCE_KINDS[path.extname(name)];
    if (!kind || name === MAIN_FILE) {
      continue;
    }

    const content = await fsp.readFile(path.join(srcDir, name), 'utf8');
    groups[kind.group].push(entry(`src/${name}`, content, kind.ext, kind.header, kind.isMain));
  }

  return [...groups.source, ...groups.data];
}

/** The sample's own copy of a project file, or null. */
async function own(dir, file) {
  const full = path.join(dir, file);
  return existsSync(full) ? fsp.readFile(full, 'utf8') : null;
}

/** Every file under src/, for the import scan. */
async function allSources(srcDir) {
  const names = await fsp.readdir(srcDir, { recursive: true });
  const files = names.filter(n => /\.(tsx?|jsx?|css|scss)$/.test(n));
  return Promise.all(
    files.map(async n => ({ file: n, content: await fsp.readFile(path.join(srcDir, n), 'utf8') })),
  );
}

async function collect(sample) {
  const srcDir = path.join(sample.dir, 'src');
  const main = await fsp.readFile(path.join(srcDir, MAIN_FILE), 'utf8');
  const files = [entry(`src/${MAIN_FILE}`, main, 'tsx', 'tsx', true), ...(await sourceEntries(srcDir))];

  const html = (await own(sample.dir, 'index.html')) ?? indexHtml(toNames(sample.slug));
  const vite = (await own(sample.dir, 'vite.config.js')) ?? viteConfig();
  const scanned = [...(await allSources(srcDir)), { file: 'vite.config.js', content: vite }];

  files.push(
    entry('index.html', html, 'html', 'html', false),
    entry('tsconfig.json', TSCONFIG, 'json', 'json', false),
    entry('vite.config.js', vite, 'js', 'js', false),
    entry('package.json', buildPackageJson(sample.slug, scanned), 'json', 'json', false),
  );

  return files;
}

async function write(sample) {
  const sampleFiles = await collect(sample);
  const out = path.join(OUTPUT_ROOT, `${sample.slug}.json`);

  await fsp.mkdir(path.dirname(out), { recursive: true });
  await fsp.writeFile(out, JSON.stringify({ sampleFiles }, null, ' '));
}

async function run() {
  await fsp.rm(OUTPUT_ROOT, { recursive: true, force: true });

  const samples = await findSamples();
  const results = await Promise.allSettled(samples.map(write));

  // Report failures by slug; a missing src/index.tsx or an uninstalled
  // import is the usual cause.
  const failed = results
    .map((r, i) => ({ r, slug: samples[i].slug }))
    .filter(({ r }) => r.status === 'rejected');
  for (const { r, slug } of failed) {
    console.error(`  ERR  ${slug}: ${r.reason.message}`);
  }
  for (const warning of warnings) {
    console.warn(`  WARN ${warning}`);
  }

  console.log(`Generated ${samples.length - failed.length} code-viewer file(s) in ${path.relative(REPO_ROOT, OUTPUT_ROOT)}/`);
  if (failed.length) {
    process.exit(1);
  }
}

run();
