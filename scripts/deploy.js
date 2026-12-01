import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

// Publishes dist/ to the owner's Space. The Space link lives in .spacefast/, which git ignores,
// so a fresh clone has no target and stops here. Spacefast also refuses anyone outside the owner's team.
const ROOT = resolve(import.meta.dirname, '..');
const state = join(ROOT, '.spacefast', 'state.json');
if (!existsSync(state)) {
	console.error('No Spacefast link in .spacefast/. Only the owner deploys Tina Pub: open a pull request instead.');
	process.exit(1);
}
const { spaceId } = JSON.parse(readFileSync(state, 'utf8'));
execFileSync('node', [join(ROOT, 'scripts', 'build.js')], { stdio: 'inherit' });
execFileSync('npx', ['-y', 'spacefast@latest', 'publish', 'dist', '--prebuilt', '--space', spaceId, ...process.argv.slice(2)], { cwd: ROOT, stdio: 'inherit' });
