import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

test('contract: new prng(source) wraps a batch source', () => {
	const p = new prng(() => new Uint32Array([1, 2, 3]));
	assert.ok(p instanceof prng);
	assert.deepEqual([p.u32(), p.u32(), p.u32(), p.u32()], [1, 2, 3, 1]);
	assert.equal(typeof p.float(), 'number');
	assert.equal(p.algo, 'custom');
});

test('contract: Int32Array, array-like and number sources go through >>> 0', () => {
	assert.equal(new prng(() => new Int32Array([-1])).u32(), 4294967295);
	const p = new prng(() => [-2, 5]);
	assert.deepEqual([p.u32(), p.u32()], [4294967294, 5]);
	assert.equal(new prng(() => -1).u32(), 4294967295);
});

test('contract: source may return the same array every call', () => {
	const out = new Uint32Array(2);
	let n = 0;
	const p = new prng(() => { out[0] = n++; out[1] = n++; return out });
	assert.deepEqual([p.u32(), p.u32(), p.u32(), p.u32()], [0, 1, 2, 3]);
});

test('contract: invalid sources', () => {
	assert.throws(() => new prng(42), TypeError);
	assert.throws(() => new prng(() => new Uint32Array(0)).u32(), RangeError);
	assert.throws(() => new prng(() => 'x').u32(), TypeError);
	assert.throws(() => new prng(() => null).u32(), TypeError);
});

test('contract: algorithms are prng instances; call without new uses the default instance', () => {
	for (const name of ['csprng', 'sfc32', 'xoshiro128ss', 'mulberry32', 'splitmix32']) {
		const p = new prng[name]();
		assert.ok(p instanceof prng, name);
		assert.equal(p.algo, name);
		const v = prng[name]();
		assert.ok(Number.isInteger(v) && v >= 0 && v < 2 ** 32, name);
	}
});

test('contract: u32 in [0, 2^32), float in [0, 1)', () => {
	const p = new prng.sfc32({ seed: 1 });
	for (let i = 0; i < 10000; ++i) {
		const u = p.u32(), f = p.float();
		assert.ok(Number.isInteger(u) && u >= 0 && u < 2 ** 32);
		assert.ok(f >= 0 && f < 1);
	}
});

test('contract: prefs errors', () => {
	assert.throws(() => new prng.xoshiro128ss({ seed: { a: 0, b: 0, c: 0, d: 0 } }), RangeError);
	assert.throws(() => new prng.sfc32({ seed: { e: 1 } }), RangeError);
	assert.throws(() => new prng.sfc32({ seed: { a: 1.5 } }), RangeError);
	assert.throws(() => new prng.mulberry32({ seed: { b: 1 } }), RangeError);
	assert.throws(() => new prng.sfc32({ batch: 0 }), RangeError);
	assert.throws(() => new prng.csprng({ batch: 20000 }), RangeError);
	assert.throws(() => new prng.csprng({ seed: 1 }), RangeError);
	assert.throws(() => new prng.sfc32({ seed: Symbol('x') }), TypeError);
});

test('contract: rndim accepts only instanceof prng', () => {
	assert.throws(() => new rndim(() => 0.5), TypeError);
	assert.throws(() => new rndim(42), TypeError);
	const r = new rndim();
	assert.ok(r.prng instanceof prng);
	assert.throws(() => { r.prng = {} }, TypeError);
	const p = new prng.sfc32({ seed: 1 });
	r.prng = p;
	assert.equal(r.prng, p);
});

test('contract: user subclass of prng works with rndim', () => {
	class counter extends prng { constructor() { let i = 0; super(() => i++) } }
	const r = new rndim(new counter());
	assert.deepEqual(r.udecbw(-32, 3), [0, 1, 2]);
});
