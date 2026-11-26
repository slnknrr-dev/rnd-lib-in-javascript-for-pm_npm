import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 1 }));

test('error: object() / json() schemas', () => {
	for (const m of ['object', 'json']) {
		assert.throws(() => r[m]({ a: '{#b}', b: '{#a}' }), /Reference cycle: a -> b -> a/);
		assert.throws(() => r[m]({ a: '{#nope}' }), /Unknown reference: #nope/);
		assert.throws(() => r[m]([]), TypeError);
		assert.throws(() => r[m](null), TypeError);
		assert.throws(() => r[m](new Date()), TypeError);
		assert.throws(() => r[m]({ a: '{bad}' }), /unknown method/);
	}
	assert.throws(() => r.many({}, 3, 1), RangeError);
	assert.throws(() => r.many({}, -1, 1), RangeError);
});
