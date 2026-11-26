import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { blocks, present, apply } from '../scripts/values-lib.js';

const text = readFileSync(fileURLToPath(new URL('../VALUES_RND.md', import.meta.url)), 'utf8');

test('contract: VALUES_RND.md has a block for every dataset, hashes are current (npm run values)', () => {
	const b = blocks(), p = present(text);
	for (const name of Object.keys(b)) {
		assert.ok(name in p, `missing block ${name}`);
		assert.equal(p[name], b[name].hash, `stale block ${name}: run npm run values`);
	}
	assert.deepEqual(apply(text).changed, []);
});
