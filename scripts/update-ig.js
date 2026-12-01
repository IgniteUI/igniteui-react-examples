#!/usr/bin/env node
/**
 * update-ig.js: sync the root package.json with lib/versions.js.
 *
 * Replaces `gulp updateIG`. Sets every SHARED package in the root
 * package.json to its target version and sorts dependency keys. Samples have
 * no package.json; the code-viewer generator builds one per sample from the
 * same versions.
 *
 * Usage: edit lib/versions.js, then `npm run update:ig && npm install`.
 */
import fsp from 'node:fs/promises';
import path from 'node:path';

import { REPO_ROOT } from './lib/samples.js';
import { SHARED } from './lib/versions.js';

const SECTIONS = ['dependencies', 'devDependencies', 'peerDependencies'];
const SCOPE = '@infragistics/';

/** Unscoped name → target, so trial and licensed names both match. */
function toTargets(list) {
  return new Map(list.map(p => [p.name.replace(SCOPE, ''), p]));
}

function sortKeys(obj) {
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
}

/** Applies targets to a parsed package.json in place. Returns whether it changed. */
function upgrade(pkg, targets) {
  let changed = false;

  for (const section of SECTIONS) {
    const deps = pkg[section];
    if (!deps) {
      continue;
    }

    for (const [name, version] of Object.entries(deps)) {
      const target = targets.get(name.replace(SCOPE, ''));
      if (!target || (target.name === name && target.version === version)) {
        continue;
      }

      // Re-keyed as well as re-versioned: the target may switch feeds.
      delete deps[name];
      deps[target.name] = target.version;
      changed = true;
    }

    const sorted = sortKeys(deps);
    if (JSON.stringify(sorted) !== JSON.stringify(deps)) {
      changed = true;
    }
    pkg[section] = sorted;
  }

  return changed;
}

/** Upgrades one file on disk. Returns whether it was rewritten. */
async function updateFile(file, targets) {
  const pkg = JSON.parse(await fsp.readFile(file, 'utf8'));
  if (!upgrade(pkg, targets)) {
    return false;
  }

  await fsp.writeFile(file, JSON.stringify(pkg, null, 2) + '\n');
  console.log(`  updated: ${path.relative(REPO_ROOT, file)}`);
  return true;
}

async function run() {
  const updated = await updateFile(path.join(REPO_ROOT, 'package.json'), toTargets(SHARED));
  console.log(updated ? '\nUpdated package.json.' : '\npackage.json is up to date.');
}

run();
