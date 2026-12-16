import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/*
 * A seat (campaign_players.player_name) is labelled once at set-up and is
 * never renamed; the sheet's Name is what the table calls the character.
 * Relationship views show the character, falling back to the seat.
 */
const root = resolve(__dirname, '..');
const app = readFileSync(resolve(root, 'app.js'), 'utf8');
const tree = readFileSync(resolve(root, 'frontend/src/pages/ManageCampaigns/tabs/CharTreeTab.jsx'), 'utf8');
const timeline = readFileSync(resolve(root, 'frontend/src/hooks/useTimelineCampaign.js'), 'utf8');

describe('relationships name the character, not the seat', () => {
  it('PC sheet cross-connections prefer the sheet name on every end', () => {
    for (const [pc, cp, as] of [
      ['pcc_from', 'cp_from', 'from_player_name'],
      ['pcc_to', 'cp_to', 'to_player_name'],
      ['pcc_pl_from', 'cp_pl_from', 'from_entity_player_name'],
      ['pcc_pl_to', 'cp_pl_to', 'to_entity_player_name'],
    ]) {
      expect(app).toContain(`COALESCE(NULLIF(${pc}.name, ''), ${cp}.player_name) AS ${as}`);
    }
    expect(app).toContain('LEFT JOIN pc_characters pcc_pl_from ON pcc_pl_from.player_id = cp_pl_from.id');
    expect(app).not.toMatch(/cp_pl_(from|to)\.player_name AS/);
  });

  it('an NPC\'s relationships name the character', () => {
    expect(app).not.toContain("SELECT id, player_name FROM campaign_players WHERE campaign_id=$1 AND id = ANY");
    expect(app).toMatch(/SELECT cp\.id, COALESCE\(NULLIF\(pc\.name, ''\), cp\.player_name\) AS player_name\s+FROM campaign_players cp\s+LEFT JOIN pc_characters pc/);
  });

  it('the Char Tree and the players list carry the sheet name', () => {
    expect(app).toContain('SELECT pr.*, cp.id as player_id, cp.player_name, pcc.name AS char_name');
    expect(app).toContain("NULLIF(pcc.name, '') AS char_name FROM campaign_players cp");
  });

  it('Char Tree labels and pickers use the character name', () => {
    expect(tree).toContain("const seatName = (x) => x?.char_name || x?.player_name || '';");
    // Labels never fall back to the bare seat name.
    expect(tree).not.toMatch(/`👤 \$\{p\.player_name\}`/);
    expect(tree).not.toMatch(/↳ \$\{r\.player_name\}/);
    expect(tree).toContain('⚔️ {seatName(p)}');
    // The people filter finds a character by either name.
    expect(tree).toContain('matchesAll([p.char_name, p.player_name]');
  });

  it('timeline actors use the character name', () => {
    expect(timeline).toContain('`👤 ${p.char_name || p.player_name}`');
    expect(timeline).toContain('(${regular[pi].char_name || regular[pi].player_name})');
  });
});
