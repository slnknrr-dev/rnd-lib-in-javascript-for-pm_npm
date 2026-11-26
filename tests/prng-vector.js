import test from 'node:test';
import assert from 'node:assert/strict';
import { prng } from '../rnd-im.js';
import { refXoshiro, refSfc, refSplitmix, refMulberry } from './_oracle.js';

//exact state -> output must match BigInt reference implementations, across batch sizes
const STATE = { a: 0x9e3779b9, b: 0x243f6a88, c: 0xb7e15162, d: 0x01234567 };
const N = 5000;

const cases = [
	['xoshiro128ss', () => refXoshiro(STATE.a, STATE.b, STATE.c, STATE.d), STATE],
	['sfc32', () => refSfc(STATE.a, STATE.b, STATE.c, STATE.d), STATE],
	['splitmix32', () => refSplitmix(STATE.a), { a: STATE.a }],
	['mulberry32', () => refMulberry(STATE.a), { a: STATE.a }],
];

for (const [name, ref, seed] of cases)
	test(`vector: ${name} matches BigInt reference`, () => {
		for (const batch of [1, 7, 64, 1000]) {
			const p = new prng[name]({ seed, batch }), r = ref();
			for (let i = 0; i < N; ++i) assert.equal(p.u32(), r(), `${name} batch ${batch} at ${i}`);
		}
	});

test('vector: xoshiro128** reference state {1,2,3,4}', () => {
	//first outputs for state (1, 2, 3, 4), computed by the BigInt reference
	const p = new prng.xoshiro128ss({ seed: { a: 1, b: 2, c: 3, d: 4 } });
	const r = refXoshiro(1, 2, 3, 4);
	for (let i = 0; i < 100; ++i) assert.equal(p.u32(), r());
	assert.equal(refXoshiro(1, 2, 3, 4)(), 11520); //rotl(2 * 5, 7) * 9
});
