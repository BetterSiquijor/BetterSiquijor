import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { collectRoutes } from './lib/routes.mjs';
import { createHash } from 'node:crypto';

const html = await readFile('dist/index.html', 'utf8');
const { routes } = collectRoutes();
routes.delete('/');
for (const route of routes) {
  const dir = join('dist', route);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), html);
}
console.log(`Prepared ${routes.size} direct-entry static routes.`);

// Include lazy routes and all their static imports, including shared CSS.
const manifest = JSON.parse(await readFile('dist/.vite/manifest.json', 'utf8'));
const worker = await readFile('public/sw.js', 'utf8');
const assets = new Set([
  '/',
  '/manifest.webmanifest',
  '/better-siquijor.svg',
  '/better-siquijor.png',
  '/siquijor-beach-900.webp',
  '/locales/en/common.json',
  '/locales/ceb/common.json',
  '/data/emergency-hotlines.json',
  '/data/census.json',
  '/data/community.json',
  '/data/community-sources.json',
  '/data/facilities.json',
  '/data/offices.json',
  '/data/updates.json',
]);
function include(key) {
  const chunk = manifest[key];
  if (!chunk) throw new Error('Missing offline entry ' + key);
  if (assets.has('/' + chunk.file)) return;
  assets.add('/' + chunk.file);
  for (const path of chunk.css || []) assets.add('/' + path);
  for (const dep of chunk.imports || []) include(dep);
}
include('index.html');
for (const page of [
  'Hotlines',
  'Barangays',
  'Community',
  'Updates',
  'Readiness',
  'Search',
]) {
  include('src/pages/' + page + '.tsx');
}
include('src/components/home/Suggestions.tsx');
include('src/components/QuickSearchModal.tsx');
for (const { file } of Object.values(manifest)) {
  if (file.endsWith('.woff2')) assets.add('/' + file);
}
const version = createHash('sha256').update(worker);
for (const path of assets) {
  version
    .update(path)
    .update(await readFile('dist' + (path === '/' ? '/index.html' : path)));
}
await writeFile(
  'dist/sw.js',
  worker
    .replace('__VERSION__', version.digest('hex').slice(0, 16))
    .replace("'__ASSETS__'", JSON.stringify([...assets]))
);
console.log(`Prepared ${assets.size} offline resources.`);
