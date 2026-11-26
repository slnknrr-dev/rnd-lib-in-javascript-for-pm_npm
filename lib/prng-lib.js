//-------------------
// prng-lib: gateway for prng contract and algorithms
//-------------------
// new prng.xoshiro128ss()                        seeded from csprng
// new prng.xoshiro128ss({ seed: 42 })            number | string | bigint -> cyrb128
// new prng.xoshiro128ss({ seed: { a, b, c, d } }) exact state
// new prng.xoshiro128ss({ batch: 64 })           values per source call (default 64)
// prng.xoshiro128ss()                            next uint32 of the default instance
//
// every algorithm returns a plain `prng` instance: one class, one map, monomorphic u32()

import { prng } from './prng-contract.js';
import { cyrb128 } from './cyrb128-prng-algorithm.js';
import * as csprng from './csprng-prng-algorithm.js';
import * as sfc32 from './sfc32-prng-algorithm.js';
import * as xoshiro128ss from './xoshiro128ss-prng-algorithm.js';
import * as mulberry32 from './mulberry32-prng-algorithm.js';
import * as splitmix32 from './splitmix32-prng-algorithm.js';

const BATCH = 64;
const WARMUP = 15;
const KEYS = ['a', 'b', 'c', 'd'];

const _batch = (name, algo, prefs) => {
	const n = prefs.batch ?? BATCH;
	const max = algo.MAX_BATCH ?? 2 ** 24;

	if (!Number.isSafeInteger(n) || n < 1 || n > max)
		throw new RangeError(`Invalid batch for prng.${name}: ${prefs.batch} (integer 1..${max})`);

	return n;
};

const _state = (name, algo, prefs) => {
	const s = new Int32Array(algo.words);
	const seed = prefs.seed;
	let hashed = false;

	if (seed == null) {
		do crypto.getRandomValues(s); while (!algo.zeroOk && s.every(x => x == 0));
		return { s, hashed: true };
	}

	if (typeof seed == 'object') {
		const keys = KEYS.slice(0, algo.words);

		for (const k of Object.keys(seed))
			if (!keys.includes(k))
				throw new RangeError(`Unknown state word for prng.${name}: ${k} (${keys.join(', ')})`);

		keys.forEach((k, i) => {
			const v = seed[k] ?? 0;
			if (!Number.isInteger(v) || v < -(2 ** 31) || v >= 2 ** 32)
				throw new RangeError(`Invalid state word ${k} for prng.${name}: ${v} (32-bit integer)`);
			s[i] = v;
		});
	} else if (['number', 'string', 'bigint'].includes(typeof seed)) {
		const h = cyrb128(typeof seed == 'string' ? seed : `${typeof seed}:${String(seed)}`);
		for (let i = 0; i < s.length; ++i) s[i] = h[i];
		if (!algo.zeroOk && s.every(x => x == 0)) s[0] = 1;
		hashed = true;
	} else
		throw new TypeError(`Invalid seed for prng.${name}: number | string | bigint | { ${KEYS.slice(0, algo.words).join(', ')} }`);

	if (!algo.zeroOk && s.every(x => x == 0))
		throw new RangeError(`prng.${name} state must not be all zero`);

	return { s, hashed };
};

const _make = (name, algo, prefs = {}) => {
	if (prefs == null || typeof prefs != 'object')
		throw new TypeError(`prng.${name} prefs must be an object: { seed, batch }`);

	const out = new Uint32Array(_batch(name, algo, prefs));

	if (algo.seedable === false) {
		if (prefs.seed != null)
			throw new RangeError(`prng.${name} is not seedable`);
		return new prng(() => (algo.fill(null, out), out), name);
	}

	const { s, hashed } = _state(name, algo, prefs);

	if (hashed) //warm up hashed seeds
		algo.fill(s, new Uint32Array(WARMUP));

	return new prng(() => (algo.fill(s, out), out), name);
};

const _define = (name, algo) => {
	let fallback = null;

	const A = function (prefs) {
		if (!new.target)
			return (fallback ??= _make(name, algo)).u32();

		return _make(name, algo, prefs);
	};

	Object.defineProperty(A, 'name', { value: name });
	Object.defineProperty(prng, name, { value: A, writable: true, configurable: true, enumerable: true });
};

const ALGOS = { csprng, sfc32, xoshiro128ss, mulberry32, splitmix32 };

for (const [name, algo] of Object.entries(ALGOS))
	_define(name, algo);

export { prng, cyrb128, ALGOS };
export default prng;
