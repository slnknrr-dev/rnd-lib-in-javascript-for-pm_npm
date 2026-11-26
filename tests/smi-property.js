import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 'smi' }));
const ok = (vals, lo, hi) => vals.every(v => Number.isInteger(v) && v >= lo && v < hi && !Object.is(v, -0));

test('property: smi 31 bits by default, signed', () => {
	const v = r.smi(undefined, 20000);
	assert.ok(ok(v, -(2 ** 30), 2 ** 30));
	assert.ok(v.some(x => x < 0) && v.some(x => x > 0));
	assert.ok(v.some(x => x < -(2 ** 29)) && v.some(x => x > 2 ** 29));
});

test('property: smi variants', () => {
	assert.ok(ok(r.smi({ signed: false }, 10000), 0, 2 ** 30));
	assert.ok(ok(r.smi({ bits: 32 }, 10000), -(2 ** 31), 2 ** 31));
	assert.ok(ok(r.smi({ bits: 32, signed: false }, 10000), 0, 2 ** 31));
	assert.ok(r.smi({ bits: 32 }, 10000).some(x => Math.abs(x) > 2 ** 30));
});

test('error: smi prefs', () => {
	assert.throws(() => r.smi({ bits: 53 }), RangeError);
	assert.throws(() => r.smi({ signed: 1 }), RangeError);
});

test('property: smi in templates', () => {
	assert.match(r.string('{smi}'), /^-?\d+$/);
	assert.equal(typeof r.object({ v: '{smi:bits=32}' }).v, 'number');
});
