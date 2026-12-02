/**
 * test/copyText.test.js
 *
 * Copy over plain HTTP on a LAN address. `navigator.clipboard` is undefined
 * outside a secure context, so every Copy button in the app goes through
 * one helper that falls back to the old execCommand copy — and no button
 * reaches for the clipboard on its own any more, which is how half of them
 * ended up doing nothing at the table.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'frontend/src');
const helper = readFileSync(path.join(SRC, 'utils/copyText.js'), 'utf8');

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = path.join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});

describe('copyText', () => {
  it('uses the clipboard API only in a secure context', () => {
    expect(helper).toMatch(/window\.isSecureContext && navigator\.clipboard\?\.writeText/);
  });

  it('falls back to execCommand copy, from a textarea inside the open dialog', () => {
    expect(helper).toMatch(/document\.execCommand\('copy'\)/);
    expect(helper).toMatch(/closest\?\.\('\[role="dialog"\]'\) \?\? document\.body/);
    expect(helper).toMatch(/ta\.remove\(\)/);
  });

  it('is the only code that writes to the clipboard', () => {
    const offenders = walk(SRC)
      .filter((f) => /\.(jsx?|tsx?)$/.test(f) && !/\.test\./.test(f) && !f.endsWith('utils/copyText.js'))
      .filter((f) => /navigator\.clipboard\.writeText|navigator\.clipboard\?\.writeText/.test(readFileSync(f, 'utf8')));
    expect(offenders.map((f) => path.relative(SRC, f))).toEqual([]);
  });
});
