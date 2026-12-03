/**
 * lib/buildId.js
 *
 * What code this is, in one line: `1.1.0+1 · 435cc57 · uncommitted changes`.
 *
 *   - the highest VERSION tag this commit contains (1.1.0),
 *   - how many commits it is past that tag (+1),
 *   - the commit itself (435cc57),
 *   - and whether the working tree had changes nobody committed.
 *
 * Shown in the home page footer, so "is production the same code as my
 * localhost?" is answered by reading two lines instead of by guessing.
 *
 * Not `git describe`: two tags on one commit (1.0.2 and 1.1.0 both mark the
 * same release) and it picks by name, not by version — it said 1.0.2.
 *
 * `BUILD_ID` in the environment wins. The Docker build has no `.git` (it is
 * in .dockerignore), so run.sh computes the id on the host and passes it in
 * as a build argument. Without one it says so — "unknown build" — rather
 * than guessing, because a wrong answer here is worse than none.
 *
 * Run directly (`node lib/buildId.js`) it prints the id; run.sh and the
 * Vite config use that.
 */
'use strict';

const { execFileSync } = require('child_process');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
}

function fromGit() {
  const sha = git(['rev-parse', '--short', 'HEAD']);
  // Version-sorted, so 1.10.0 beats 1.9.0 and 1.1.0 beats 1.0.2 on a tie.
  const tag = git(['tag', '--list', '[0-9]*', '--merged', 'HEAD', '--sort=-v:refname']).split('\n')[0] || '';
  const ahead = tag ? Number(git(['rev-list', '--count', `${tag}..HEAD`])) : 0;
  // New files count too: a module nobody has committed yet is exactly the
  // kind of difference this is here to show. Ignored files do not.
  const dirty = git(['status', '--porcelain']) !== '';
  return [
    tag ? `${tag}${ahead ? `+${ahead}` : ''}` : 'untagged',
    sha,
    dirty ? 'uncommitted changes' : null,
  ].filter(Boolean).join(' · ');
}

function buildId() {
  const fromEnv = String(process.env.BUILD_ID ?? '').trim();
  if (fromEnv) return fromEnv;
  try { return fromGit(); } catch { return 'unknown build'; }
}

module.exports = { buildId };

if (require.main === module) process.stdout.write(`${buildId()}\n`);
