import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(__dirname, '..');
const app = readFileSync(resolve(root, 'app.js'), 'utf8');
const main = readFileSync(resolve(root, 'frontend/src/main.jsx'), 'utf8');

describe('a tab opened before a rebuild', () => {
  it('gets a 404 for a missing built file, not index.html', () => {
    const stat = app.indexOf("app.use(express.static(path.join(__dirname, 'public', 'app')))");
    const assets = app.indexOf("app.use('/assets'");
    const spa = app.indexOf("app.get('/{*path}'");
    expect(stat).toBeGreaterThan(-1);
    expect(assets).toBeGreaterThan(stat);
    expect(spa).toBeGreaterThan(assets);
    expect(app.slice(assets, assets + 200)).toMatch(/status\(404\)/);
  });

  it('reloads itself once when a page chunk cannot be loaded', () => {
    expect(main).toMatch(/addEventListener\('vite:preloadError'/);
    expect(main).toMatch(/window\.location\.reload\(\)/);
    expect(main).toMatch(/sessionStorage/);
  });
});
