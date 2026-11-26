import test from 'node:test';
import assert from 'node:assert/strict';
import { prng } from '../rnd-im.js';
import { chiUniform, bitBalance } from './_stat.js';

for (const name of ['csprng', 'sfc32', 'xoshiro128ss', 'mulberry32', 'splitmix32'])
	test(`stat: ${name} uniform bytes and balanced bits`, () => {
		const p = name == 'csprng' ? new prng.csprng() : new prng[name]({ seed: 'stat' });
		const vals = Array.from({ length: 100000 }, () => p.u32());
		const counts = new Array(256).fill(0);
		for (const v of vals) ++counts[v >>> 24];
		assert.ok(chiUniform(counts).ok, `${name} chi-square`);
		for (const share of bitBalance(vals)) assert.ok(Math.abs(share - 0.5) < 0.01, `${name} bit balance ${share}`);
	});

test('stat: csprng batches are refilled with new values', () => {
	const p = new prng.csprng({ batch: 4 });
	const a = [p.u32(), p.u32(), p.u32(), p.u32()], b = [p.u32(), p.u32(), p.u32(), p.u32()];
	assert.notDeepEqual(a, b);
});
