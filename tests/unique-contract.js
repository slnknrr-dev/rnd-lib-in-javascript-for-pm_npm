import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 'unique' }));

test('contract: unique from generators, templates and functions', () => {
	const a = r.unique(new r.udecbw(1000), 500);
	assert.equal(a.length, 500);
	assert.equal(new Set(a).size, 500);

	const b = r.unique('{uhexbw:-8:pad=2}', 256); //the whole space
	assert.equal(new Set(b).size, 256);

	const c = r.unique(rr => rr.udecbw(50), 50);
	assert.deepEqual([...c].sort((x, y) => x - y), Array.from({ length: 50 }, (_, i) => i));

	const d = r.unique(new r.object({ x: '{udecbw:4}', y: '{udecbw:4}' }), 16); //objects by JSON
	assert.equal(new Set(d.map(o => `${o.x},${o.y}`)).size, 16);

	const e = r.unique(new r.udec(-70), 20); //BigInt
	assert.equal(new Set(e).size, 20);

	const f = r.unique(new r.udecbw(100), 10, { key: v => v % 10 }); //custom identity
	assert.equal(new Set(f.map(v => v % 10)).size, 10);
});

test('contract: unique is deterministic and fails on a too small space', () => {
	const x = new rndim(new prng.sfc32({ seed: 1 })), y = new rndim(new prng.sfc32({ seed: 1 }));
	assert.deepEqual(x.unique('{udecbw:100}', 30), y.unique('{udecbw:100}', 30));
	assert.throws(() => r.unique('{udecbw:10}', 11), /only 10 of 11 distinct values/);
	assert.throws(() => r.unique(42, 1), TypeError);
	assert.throws(() => r.unique('{udecbw:10}', -1), RangeError);
	assert.throws(() => r.string('{unique}'), /unknown method/);
	assert.deepEqual(r.unique('{udecbw:10}', 0), []);
});
