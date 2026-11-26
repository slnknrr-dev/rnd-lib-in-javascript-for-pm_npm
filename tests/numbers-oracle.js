import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';
import { recording, replay, refU, refI, N_of } from './_oracle.js';

//same uint32 stream -> library value must equal the BigInt reference
const check = (method, limits, toRef) => {
	for (const n of limits) {
		const { p, log } = recording(new prng.sfc32({ seed: `${method}:${n}` }));
		const r = new rndim(p);
		const got = r[method](n, 300);
		const next = replay(log);
		const N = N_of(n);
		got.forEach((v, i) => assert.equal(v, toRef(next, N), `${method}(${n}) #${i}`));
	}
};

const SMALL = [1, 2, 3, 5, 10, 32, 100, 255, 256, 257, 1000, 103823, 2 ** 31, 2 ** 32 - 1, 2 ** 32, -1, -5, -8, -31, -32];
const SAFE = [...SMALL, 2 ** 32 + 1, 2 ** 40 + 7, 2 ** 53 - 1, 2 ** 53, -33, -40, -53];
const BIG = [...SAFE, -54, -64, -100, -129, 10n ** 30n, 2n ** 70n + 3n];

test('oracle: udecbw / udecsafe / udec', () => {
	check('udecbw', SMALL, (next, N) => Number(refU(next, N)));
	check('udecsafe', SAFE, (next, N) => Number(refU(next, N)));
	check('udec', BIG, (next, N) => refU(next, N));
});

test('oracle: idecbw / idecsafe / idec', () => {
	check('idecbw', SMALL, (next, N) => Number(refI(next, N)));
	check('idecsafe', SAFE, (next, N) => Number(refI(next, N)));
	check('idec', BIG, (next, N) => refI(next, N));
});

test('oracle: fdecbw / fdecsafe / fdec = u(N) / N', () => {
	check('fdecbw', SMALL, (next, N) => Number(refU(next, N)) / Number(N));
	check('fdecsafe', SAFE, (next, N) => Number(refU(next, N)) / Number(N));
	check('fdec', SAFE, (next, N) => Number(refU(next, N)) / Number(N));
});

test('oracle: udec(N) == BigInt(udecsafe(N)) on the same seed', () => {
	for (const n of [100, 2 ** 40, -53]) {
		const a = new rndim(new prng.sfc32({ seed: 3 })), b = new rndim(new prng.sfc32({ seed: 3 }));
		assert.deepEqual(a.udec(n, 50), b.udecsafe(n, 50).map(BigInt));
	}
});
