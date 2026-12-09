/**
 * sample-index.ts — the build-time list of every sample.
 *
 * One glob, shared by every page that enumerates samples. A sample is a
 * folder with a src/index.tsx. Glob keys are relative to this file
 * ("../../samples/<slug>/src/index.tsx"), so pages at any depth
 * (e.g. pages/samples/[...slug].astro) get the same keys.
 *
 * Only the keys are used. The `?raw` query matches the glob in
 * pages/[...slug].astro, so Vite loads each entry module once.
 */
import { samplesFromGlobKeys, type SampleInfo } from './samples';

const entryModules = import.meta.glob('../../samples/**/src/index.tsx', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export const SAMPLES: SampleInfo[] = samplesFromGlobKeys(Object.keys(entryModules));
