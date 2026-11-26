import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';
import { chiUniform } from './_stat.js';

const r = new rndim(new prng.sfc32({ seed: 'pick' }));

test('property: pick reaches every element; strings split into graphemes', () => {
	assert.deepEqual(new Set(r.pick([1, 2, 3], 300)), new Set([1, 2, 3]));
	assert.deepEqual(new Set(r.pick('a👨‍👩‍👧é', 300)), new Set(['a', '👨‍👩‍👧', 'é']));
	assert.throws(() => r.pick([]), RangeError);
	assert.throws(() => r.pick(''), RangeError);
});

test('property: range is inclusive', () => {
	const v = r.range(-3, 3, 2000);
	assert.equal(Math.min(...v), -3);
	assert.equal(Math.max(...v), 3);
	assert.equal(r.range(5, 5), 5);
	assert.throws(() => r.range(3, 1), RangeError);
	assert.throws(() => r.range(0.5, 1), RangeError);
});

test('stat: pick / range are uniform', () => {
	const c = new Array(6).fill(0);
	for (const x of r.pick('abcdef', 12000)) ++c['abcdef'.indexOf(x)];
	assert.ok(chiUniform(c).ok);
	const d = new Array(7).fill(0);
	for (const x of r.range(-3, 3, 14000)) ++d[x + 3];
	assert.ok(chiUniform(d).ok);
});

test('property: bool probability', () => {
	assert.ok(r.bool(0, 1000).every(x => x === false));
	assert.ok(r.bool(1, 1000).every(x => x === true));
	const share = r.bool(0.25, 40000).filter(Boolean).length / 40000;
	assert.ok(Math.abs(share - 0.25) < 0.02);
	assert.throws(() => r.bool(2), RangeError);
});
