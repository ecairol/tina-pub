import { cpSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

// Assembles dist/ for Spacefast: the static site at the root, plus functions/ and sf.jsonc.
const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
rmSync(DIST, { recursive: true, force: true });
cpSync(join(ROOT, 'public'), DIST, { recursive: true });
cpSync(join(ROOT, 'functions'), join(DIST, 'functions'), { recursive: true });
cpSync(join(ROOT, 'sf.jsonc'), join(DIST, 'sf.jsonc'));
console.log('Built dist/');
