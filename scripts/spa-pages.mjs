import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { collectRoutes } from './lib/routes.mjs';

const html = await readFile('dist/index.html', 'utf8');
const { routes } = collectRoutes();
routes.delete('/');
for (const route of routes) {
  const dir = join('dist', route);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'index.html'), html);
}
console.log(`Prepared ${routes.size} direct-entry static routes.`);
