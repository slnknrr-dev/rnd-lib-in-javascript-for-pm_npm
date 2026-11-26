import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 1 }));

test('error: bad alphabets', () => {
	assert.throws(() => r.uabcbw('a', 8), RangeError); //fewer than 2 symbols
	assert.throws(() => r.uabcbw('abca', 8), RangeError); //repeated
	assert.throws(() => r.uabcbw('a\uD800', 8), RangeError); //lone surrogate
	assert.throws(() => r.uabcbw(['a', ''], 8), RangeError); //empty symbol
	assert.throws(() => r.uabcbw(42, 8), TypeError);
	assert.throws(() => r.uabcbw(undefined, 8), RangeError);
	assert.throws(() => r.uabcbw(['a', 'a'], 8), RangeError);
});
