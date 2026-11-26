//independent slow references (BigInt / strings); no library code except the prng wrapper for recording
import { prng } from '../lib/prng-lib.js';

//prng that records every uint32 it gives out
export const recording = inner => {
	const log = [];
	return { p: new prng(() => { const v = inner.u32(); log.push(v); return v }), log };
};

//replays a recorded stream
export const replay = log => {
	let i = 0;
	return () => {
		if (i >= log.length) throw new Error('oracle: stream exhausted');
		return log[i++];
	};
};

export const bitlen = n => n <= 0n ? 0 : n.toString(2).length;

//uniform [0, N): top bits of the first word, then full words, rejection
export const refU = (next, N) => {
	N = BigInt(N);
	const b = bitlen(N - 1n);
	if (b == 0) return 0n;
	const w = Math.ceil(b / 32), sh = BigInt(w * 32 - b);

	for (;;) {
		let v = BigInt(next()) >> sh;
		for (let i = 1; i < w; ++i) v = (v << 32n) + BigInt(next());
		if (v < N) return v;
	}
};

export const N_of = n => typeof n == 'bigint' ? (n < 0n ? 1n << -n : n) : n < 0 ? 1n << BigInt(-n) : BigInt(n);

export const refI = (next, N) => refU(next, N) - N / 2n;

//digits of a non-negative BigInt in an alphabet (array of symbols)
export const refDigits = (v, syms) => {
	const B = BigInt(syms.length);
	let s = '';
	do { s = syms[Number(v % B)] + s; v /= B } while (v > 0n);
	return s;
};

export const refPad = (s, n, zero = '0') => {
	const g = [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].length;
	if (g >= n) return s;
	return s[0] == '-' ? '-' + zero.repeat(n - g) + s.slice(1) : zero.repeat(n - g) + s;
};

//reference PRNGs written with BigInt arithmetic
const M = (1n << 32n) - 1n;
const rotl = (x, k) => ((x << BigInt(k)) | (x >> BigInt(32 - k))) & M;
const u = x => BigInt.asUintN(32, BigInt(x));

export const refXoshiro = (a, b, c, d) => {
	[a, b, c, d] = [a, b, c, d].map(u);
	return () => {
		const r = (rotl((b * 5n) & M, 7) * 9n) & M;
		const t = (b << 9n) & M;
		c ^= a; d ^= b; b ^= c; a ^= d; c ^= t;
		d = rotl(d, 11);
		return Number(r);
	};
};

export const refSfc = (a, b, c, d) => {
	[a, b, c, d] = [a, b, c, d].map(u);
	return () => {
		const t = (a + b + d) & M;
		d = (d + 1n) & M;
		a = b ^ (b >> 9n);
		b = (c + (c << 3n)) & M;
		c = (rotl(c, 21) + t) & M;
		return Number(t);
	};
};

export const refSplitmix = a => {
	a = u(a);
	return () => {
		a = (a + 0x9e3779b9n) & M;
		let t = a ^ (a >> 16n);
		t = (t * 0x21f0aaadn) & M;
		t ^= t >> 15n;
		t = (t * 0x735a2d97n) & M;
		return Number(t ^ (t >> 15n));
	};
};

export const refMulberry = a => {
	a = u(a);
	return () => {
		a = (a + 0x6d2b79f5n) & M;
		let t = ((a ^ (a >> 15n)) * (1n | a)) & M;
		t = ((t + (((t ^ (t >> 7n)) * (61n | t)) & M)) & M) ^ t;
		return Number(t ^ (t >> 14n));
	};
};
