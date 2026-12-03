#!/usr/bin/env -S node --experimental-strip-types
// Writes the schema-validated city + barangay geometry that BarangayProjectMap
// draws to public/map-geometry.json. The map fetches it as one static file
// (see src/components/projects/withMapGeometry.tsx) instead of receiving it as
// props, which serialized ~260 KB of coordinates into the HTML and RSC of every
// map page (both homepages and /projects/map). Same accessors, same parsed
// values — nothing is simplified or rounded. Gitignored and regenerated on
// install, build, and data:sync, like scripts/sync-maplibre-worker.mjs.
import { mkdirSync, writeFileSync } from 'node:fs';
import {
  getBarangayBoundaries,
  getCityBoundary,
} from '../src/data/civic/geography.ts';

mkdirSync('public', { recursive: true });
writeFileSync(
  'public/map-geometry.json',
  JSON.stringify({
    boundaries: getBarangayBoundaries(),
    cityBoundary: getCityBoundary(),
  })
);
console.log('[sync-map-geometry] wrote public/map-geometry.json');
