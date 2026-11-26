import test from 'node:test';
import assert from 'node:assert/strict';
import { prng } from '../rnd-im.js';

const take = (p, n = 200) => Array.from({ length: n }, () => p.u32());

for (const name of ['sfc32', 'xoshiro128ss', 'mulberry32', 'splitmix32'])
	test(`determinism: ${name}`, () => {
		assert.deepEqual(take(new prng[name]({ seed: 42 })), take(new prng[name]({ seed: 42 })));
		assert.deepEqual(take(new prng[name]({ seed: 'abc', batch: 1 })), take(new prng[name]({ seed: 'abc', batch: 333 })));
		assert.notDeepEqual(take(new prng[name]({ seed: 1 })), take(new prng[name]({ seed: 2 })));
		//types are kept apart: 1, '1', 1n
		assert.notDeepEqual(take(new prng[name]({ seed: 1 })), take(new prng[name]({ seed: '1' })));
		assert.notDeepEqual(take(new prng[name]({ seed: 1 })), take(new prng[name]({ seed: 1n })));
		//no seed -> csprng seeding, differs
		assert.notDeepEqual(take(new prng[name]()), take(new prng[name]()));
	});

test('determinism: instances do not share state', () => {
	const a = new prng.sfc32({ seed: 5 }), b = new prng.sfc32({ seed: 5 });
	const x = take(a, 10);
	take(a, 10);
	assert.deepEqual(take(b, 10), x);
});
