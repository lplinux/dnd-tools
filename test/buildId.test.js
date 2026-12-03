/**
 * test/buildId.test.js
 *
 * The home page footer says which code is running — the page's and the
 * server's — so production can be compared with localhost by reading.
 */
import { describe, it, expect, afterEach } from 'vitest';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (f) => readFileSync(path.join(root, f), 'utf8');
const { buildId } = require('../lib/buildId.js');

describe('the build id', () => {
  const saved = process.env.BUILD_ID;
  afterEach(() => { if (saved === undefined) delete process.env.BUILD_ID; else process.env.BUILD_ID = saved; });

  it('BUILD_ID from the environment wins — the Docker build has no .git', () => {
    process.env.BUILD_ID = '9.9.9 · abc1234';
    expect(buildId()).toBe('9.9.9 · abc1234');
  });

  it('from git: version tag (+commits), commit, and uncommitted changes', () => {
    delete process.env.BUILD_ID;
    // Whatever this checkout is, it is shaped like one — or says it is unknown.
    expect(buildId()).toMatch(/^(\d[\w.-]*(\+\d+)?|untagged) · [0-9a-f]{7,}( · uncommitted changes)?$|^unknown build$/);
  });

  it('picks the highest VERSION tag, not the first by name (two tags on one release)', () => {
    const src = read('lib/buildId.js');
    expect(src).toMatch(/'--sort=-v:refname'/);
    expect(src).not.toMatch(/'describe'/);
  });
});

describe('it reaches both the page and the server', () => {
  it('the server serves it, publicly, worked out once at startup', () => {
    const app = read('app.js');
    expect(app).toMatch(/const BUILD_ID = buildId\(\);\napp\.get\('\/api\/version', \(req, res\) => res\.json\(\{ build: BUILD_ID \}\)\);/);
  });

  it('the bundle has it baked in by Vite', () => {
    const vite = read('frontend/vite.config.js');
    expect(vite).toMatch(/'import\.meta\.env\.VITE_BUILD_ID': JSON\.stringify\(bundleBuildId\(\)\)/);
  });

  it('Docker: passed in as a build argument, to BOTH stages', () => {
    const docker = read('Dockerfile');
    expect((docker.match(/^ARG BUILD_ID=""\nENV BUILD_ID=\$\{BUILD_ID\}$/gm) ?? []).length).toBe(2);
    expect(read('docker-compose.yml')).toMatch(/args:\n\s+BUILD_ID: \$\{BUILD_ID:-\}/);
    expect(read('run.sh')).toMatch(/BUILD_ID="\$\(node lib\/buildId\.js[^"]*\)"\nexport BUILD_ID/);
  });

  it('the home page shows it, and the server’s too when they differ', () => {
    const footer = read('frontend/src/components/layout/BuildFooter.jsx');
    expect(footer).toMatch(/fetch\('\/api\/version'\)/);
    expect(footer).toMatch(/const differs = server && server !== BUNDLE;/);
    expect(read('frontend/src/pages/Home.jsx')).toMatch(/<BuildFooter \/>/);
  });
});
