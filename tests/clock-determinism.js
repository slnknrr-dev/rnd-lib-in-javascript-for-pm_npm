import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

test('determinism: clock', () => {
	assert.equal(new rndim(undefined, { now: '2026-01-01T00:00:00Z' }).clock(), Date.UTC(2026, 0, 1));
	assert.equal(new rndim(undefined, { now: 5 }).clock(), 5);
	assert.equal(new rndim(undefined, { now: () => 7 }).clock(), 7);
	assert.ok(Math.abs(new rndim().clock() - Date.now()) < 1000);
	assert.throws(() => new rndim(undefined, { now: 'nope' }), RangeError);
	assert.equal(new rndim(undefined, { now: 9 })._t('now'), 9);
});

test('determinism: same seed -> same strings, objects and json', () => {
	const s = { a: '{uhexbw:-32:pad=8}', b: { c: '{idecsafe:1000}' }, l: new rndim().many('{bool}', 0, 5) };
	const mk = () => new rndim(new prng.xoshiro128ss({ seed: 'det' }));
	assert.deepEqual(mk().object(s, 20), mk().object(s, 20));
	assert.deepEqual(mk().json(s, 20), mk().json(s, 20));
	assert.deepEqual(mk().string('{udecbw:-32}', 20), mk().string('{udecbw:-32}', 20));
});
