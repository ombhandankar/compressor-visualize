import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const STOP_COUNT = 12;

export function generateRouteStubs(distDir: string): void {
  const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');
  for (let id = 0; id < STOP_COUNT; id++) {
    const dir = join(distDir, 'journey', String(id));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'index.html'), indexHtml);
  }
}
