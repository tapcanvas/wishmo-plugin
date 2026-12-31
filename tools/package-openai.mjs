#!/usr/bin/env node
// Writes dist/wishmo-openai.zip, the package that goes to OpenAI's directory: its manifest, the connector, the skills,
// the pictures, README and license. What only Claude Code reads stays out: its manifest, its agent and any hooks.
// The files are those of the last commit, so nothing that lies around gets in.
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PARTS = ['.codex-plugin', '.mcp.json', 'skills', 'assets', 'README.md', 'LICENSE'];

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
if (git('status', '--porcelain', '--', ...PARTS).trim() !== '') {
    console.error('Commit first: the package holds what the last commit holds.');
    process.exit(1);
}
execFileSync(process.execPath, [join(ROOT, 'tools/check.mjs')], { stdio: 'inherit' });
mkdirSync(join(ROOT, 'dist'), { recursive: true });
git('archive', '--format=zip', '--output=dist/wishmo-openai.zip', 'HEAD', ...PARTS);
console.log(`dist/wishmo-openai.zip\n${git('ls-tree', '-r', '--name-only', 'HEAD', ...PARTS)}`);
