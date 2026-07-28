import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const basePath = process.env.VITE_BASE_PATH ?? '/';
const expectedPrefix = basePath === '/' ? '/' : basePath;

function fail(msg) {
  console.error(`verify:dist — ${msg}`);
  process.exit(1);
}

if (!existsSync(join(dist, 'index.html'))) {
  fail('dist/index.html missing — run build first');
}

const bundlePaths = ['data/fixture/journey.json', 'data/captured/journey.json'];
for (const bundleRel of bundlePaths) {
  if (!existsSync(join(dist, bundleRel))) {
    fail(`${bundleRel} not copied to dist`);
  }
}

for (let id = 0; id <= 11; id++) {
  const stub = join(dist, 'journey', String(id), 'index.html');
  if (!existsSync(stub)) {
    fail(`missing route stub ${stub}`);
  }
}

const indexHtml = readFileSync(join(dist, 'index.html'), 'utf8');
if (basePath !== '/' && !indexHtml.includes(`${expectedPrefix}assets/`)) {
  fail(`index.html does not reference base-prefixed assets (${expectedPrefix})`);
}

function walk(dir, files = []) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, files);
    else files.push(p);
  }
  return files;
}

const assetCount = walk(join(dist, 'assets')).length;
if (assetCount < 1) fail('no built assets in dist/assets');

console.log(`verify:dist OK — base=${basePath}, stubs=12, assets=${assetCount}`);
