import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const src = readFileSync(resolve(__dirname, '..', 'frontend/src/pages/PcSheet/tabs/CampaignLinksTab.jsx'), 'utf8');

describe('Campaign Links: folding sections', () => {
  it('folds from a heading button that says whether it is open', () => {
    expect(src).toMatch(/<button[\s\S]*?onClick=\{onToggle\}[\s\S]*?aria-expanded=\{open\}/);
    expect(src).toMatch(/\{open && children\}/);
  });

  it('remembers the folds per account', () => {
    expect(src).toMatch(/campaign-links-folded:\$\{user\?\.id \?\? 'guest'\}/);
    expect(src).toMatch(/localStorage\.setItem\(prev\.key/);
  });

  it('makes every section foldable', () => {
    for (const id of ['maps', 'timelines', 'people', 'places']) {
      expect(src).toContain(`{...fold('${id}')}`);
    }
  });
});
