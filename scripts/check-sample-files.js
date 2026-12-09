#!/usr/bin/env node
/**
 * check-sample-files.js: fail when a sample folder holds project files.
 *
 * A sample folder holds `src/` and, only when the sample needs a different
 * one, its own `index.html` or `vite.config.js`. The StackBlitz project files
 * are generated with the code-viewer JSON (see lib/templates.js), so a
 * `package.json`, `tsconfig.json` or `README.md` here is dead weight that
 * drifts, and an `index.html` or `vite.config.js` that matches the template
 * silently counts as an override.
 *
 * Create React App leftovers in `src/` fail it too: `react-app-env.d.ts`
 * references react-scripts, which neither the samples browser nor the
 * StackBlitz project installs, and the code viewer shows it as a tab.
 *
 * Exports from igniteui-xplat-examples write a full project per sample, so
 * this catches an export that brings those files back.
 *
 * Checks the files git sees (tracked, or untracked and not ignored), so a
 * local node_modules or build folder inside a sample doesn't fail it.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { REPO_ROOT } from './lib/samples.js';
import { indexHtml, toNames, viteConfig } from './lib/templates.js';

/** What may sit directly in a sample folder. */
const ALLOWED = new Set(['src', 'index.html', 'vite.config.js']);

/** Create React App files that don't belong anywhere in src/. */
const CRA_FILES = new Set(['react-app-env.d.ts', 'setupTests.ts', 'reportWebVitals.ts', 'serviceWorker.ts']);

/**
 * Template-equivalence for the two override files. The title and charset
 * don't make an index.html different, and neither does whitespace, so the
 * xplat template's index.html, which differs from ours only in those, still
 * counts as a copy.
 */
const normalize = {
  'index.html': s =>
    s
      .replace(/<title>[\s\S]*?<\/title>/i, '')
      .replace(/<meta\s+charset[^>]*>/i, '')
      .replace(/\s*\/?>/g, '>')
      .replace(/\s+/g, ' ')
      .trim(),
  'vite.config.js': s => s.replace(/\s+/g, ' ').trim(),
};
const template = {
  'index.html': slug => indexHtml(toNames(slug)),
  'vite.config.js': () => viteConfig(),
};

// samples/<group>/<component>/<name>/<entry>[/…]
const ENTRY_RE = /^samples\/([^/]+\/[^/]+\/[^/]+)\/([^/]+)(\/)?/;

function run() {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z', '--', 'samples'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  })
    .split('\0')
    .filter(Boolean);

  const problems = new Map();
  const add = (slug, message) => problems.set(`${slug}: ${message}`, true);

  for (const file of files) {
    if (!fs.existsSync(path.join(REPO_ROOT, file))) continue; // deleted in the working tree
    const m = file.match(ENTRY_RE);
    if (!m) continue;
    const [, slug, entry, isDir] = m;

    if (!ALLOWED.has(entry) || (isDir && entry !== 'src')) {
      add(slug, `${entry}${isDir ? '/' : ''} doesn't belong in a sample folder`);
      continue;
    }
    if (entry === 'src' && CRA_FILES.has(path.posix.basename(file))) {
      add(slug, `${file.slice(`samples/${slug}/`.length)} is a Create React App leftover; delete it`);
      continue;
    }
    if (entry in normalize) {
      const own = fs.readFileSync(path.join(REPO_ROOT, file), 'utf8');
      if (normalize[entry](own) === normalize[entry](template[entry](slug))) {
        add(slug, `${entry} matches the template; delete it`);
      }
    }
  }

  if (problems.size) {
    console.error('Sample folders hold only src/, plus index.html or vite.config.js when the sample needs a different one,');
    console.error('and src/ holds no Create React App files.');
    console.error('The StackBlitz project files are generated; see AGENTS.md, "Project files".\n');
    [...problems.keys()].sort().forEach(p => console.error(`  ${p}`));
    console.error(`\n${problems.size} problem(s).`);
    process.exit(1);
  }
  console.log('Sample folders hold no project files.');
}

run();
