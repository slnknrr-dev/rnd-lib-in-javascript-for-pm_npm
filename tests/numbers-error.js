import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 1 }));

test('error: invalid limits', () => {
	for (const bad of [0, -0, 1.5, -2.5, NaN, Infinity, '8', true])
		assert.throws(() => r.udecbw(bad), RangeError, String(bad));
	assert.throws(() => r.udecbw(-33), RangeError);
	assert.throws(() => r.udecbw(2 ** 32 + 1), RangeError);
	assert.throws(() => r.udecsafe(-54), RangeError);
	assert.throws(() => r.udecsafe(2 ** 53 + 2), RangeError);
	assert.throws(() => r.udecbw(5n), RangeError);
	assert.throws(() => r.udec(0n), RangeError);
	assert.throws(() => r.udec(2 ** 60), RangeError); //unsafe number: use -k or BigInt
	assert.throws(() => r.fdec(-54), RangeError);
});

test('error: masks only on unsigned, pad not on floats', () => {
	assert.throws(() => r.string('{idecbw:-8:&0xf}'), RangeError);
	assert.throws(() => r.string('{fdecbw:-8:|1}'), RangeError);
	assert.throws(() => r.string('{fhexbw:-8:pad=3}'), RangeError);
	assert.throws(() => r.string('{udecbw:-8:&-1}'), RangeError);
});
