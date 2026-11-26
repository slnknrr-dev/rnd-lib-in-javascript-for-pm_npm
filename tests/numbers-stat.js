import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';
import { chiUniform } from './_stat.js';

const r = new rndim(new prng.sfc32({ seed: 'numbers-stat' }));

test('stat: N not a power of two is unbiased (rejection)', () => {
	for (const N of [3, 5, 7, 10, 100, 1000]) {
		const counts = new Array(N).fill(0);
		for (const v of r.udecbw(N, N * 200)) ++counts[v];
		assert.ok(chiUniform(counts).ok, `udecbw(${N})`);
	}
});

test('stat: large N (2^32 - 1, 103823, 2^40 + 7) buckets are uniform', () => {
	for (const [m, N] of [['udecbw', 2 ** 32 - 1], ['udecsafe', 103823], ['udecsafe', 2 ** 40 + 7]]) {
		const counts = new Array(64).fill(0);
		for (const v of r[m](N, 64000)) ++counts[Math.floor(v / N * 64)];
		assert.ok(chiUniform(counts).ok, `${m}(${N})`);
	}
});

test('stat: signed i(N) is symmetric', () => {
	const counts = new Array(11).fill(0);
	for (const v of r.idecbw(11, 22000)) ++counts[v + 5];
	assert.ok(chiUniform(counts).ok);
});
