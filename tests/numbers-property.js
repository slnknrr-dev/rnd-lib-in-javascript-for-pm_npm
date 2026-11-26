import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.xoshiro128ss({ seed: 'numbers' }));

test('property: u(N) in [0, N), i(N) in [-floor(N/2), ceil(N/2)), f in [0, 1)', () => {
	for (const N of [1, 2, 3, 7, 32, 256, 257, 103823, 2 ** 32]) {
		for (const v of r.udecbw(N, 2000)) assert.ok(Number.isInteger(v) && v >= 0 && v < N, `u ${N} ${v}`);
		for (const v of r.idecbw(N, 2000)) assert.ok(Number.isInteger(v) && v >= -Math.floor(N / 2) && v < Math.ceil(N / 2), `i ${N} ${v}`);
		for (const v of r.fdecbw(N, 2000)) assert.ok(v >= 0 && v < 1 && Number.isInteger(v * N) || Math.abs(v * N - Math.round(v * N)) < 1e-6, `f ${N} ${v}`);
	}
});

test('property: owner examples', () => {
	assert.ok(r.udecbw(256, 5000).every(v => v <= 255));
	const i256 = r.idecbw(256, 20000), i257 = r.idecbw(257, 20000), big = r.idecsafe(103823, 20000);
	assert.equal(Math.min(...i256), -128); assert.equal(Math.max(...i256), 127);
	assert.equal(Math.min(...i257), -128); assert.equal(Math.max(...i257), 128);
	assert.ok(big.every(v => v >= -51911 && v <= 51911));
	assert.ok(r.udecsafe(103823, 20000).every(v => v <= 103822));
});

test('property: -k == 2^k, same draws', () => {
	for (const k of [1, 5, 8, 31, 32]) {
		const a = new rndim(new prng.sfc32({ seed: k })), b = new rndim(new prng.sfc32({ seed: k }));
		assert.deepEqual(a.udecbw(-k, 100), b.udecbw(2 ** k, 100));
		assert.deepEqual(a.idecbw(-k, 100), b.idecbw(2 ** k, 100));
	}
});

test('property: suffix types and defaults', () => {
	assert.equal(typeof r.udec(), 'bigint');
	assert.equal(typeof r.udecsafe(), 'number');
	assert.equal(typeof r.udecbw(), 'number');
	assert.ok(r.udec(undefined, 200).some(v => v >= 2n ** 63n));
	assert.ok(r.udecsafe(undefined, 200).every(v => Number.isSafeInteger(v)));
	assert.ok(r.idecbw(undefined, 200).every(v => v === (v | 0)));
	assert.ok(r.udecbw(undefined, 200).some(v => v >= 2 ** 31));
	assert.equal(r.udecbw(1), 0);
	assert.equal(r.udec(1), 0n);
});

test('property: masks on unsigned', () => {
	for (const v of r.string('{udecbw:-8:&0xfc:|0x02},'.repeat(500)).split(',').slice(0, -1).map(Number))
		assert.equal(v & 3, 2);
	for (const v of r.string('{udecsafe:-48:&0xfeffffffffff:|0x020000000000},'.repeat(200)).split(',').slice(0, -1).map(Number))
		assert.equal(Math.floor(v / 2 ** 40) & 3, 2);
});

test('property: arr fill and cb', () => {
	const a = new Array(5);
	assert.equal(r.udecbw(10, a), a);
	assert.ok(a.every(v => v >= 0 && v < 10));
	assert.equal(r.udecbw(10, 4, x => x.length), 4);
});
