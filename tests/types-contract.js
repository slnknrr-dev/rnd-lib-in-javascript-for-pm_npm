import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

//types: tsc --noEmit on tests/types-check.ts (skipped when tsc is not installed)
const file = fileURLToPath(new URL('./types-check.ts', import.meta.url));

let tsc = true;
try { execFileSync('tsc', ['--version'], { stdio: 'ignore', shell: true }) } catch { tsc = false }

test('types: rnd-im.d.ts matches usage', { skip: !tsc && 'tsc not installed' }, () => {
	execFileSync('tsc', ['--noEmit', '--strict', '--target', 'es2022', '--module', 'nodenext', '--moduleResolution', 'nodenext', `"${file}"`], { stdio: 'pipe', shell: true });
});
