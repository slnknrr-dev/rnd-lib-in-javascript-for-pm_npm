//-------------------
// numbers: compile (N | -k, prefs) once -> gen { run, write, width, fixed, safe }
//-------------------
// N  > 0  count of values: u -> [0, N), i -> [-floor(N/2), ceil(N/2)), f -> u(N) / N in [0, 1)
// -k      N = 2^k
// suffix: bw   N <= 2^32, number
//         safe N <= 2^53, number
//         ''   any N (BigInt allowed), BigInt result (f: N <= 2^53, number)
//
// gen.run(r)            -> value, reads r._p (current prng of the instance)
// gen.write(sink, r)    -> writes text into the sink
// gen.width             -> max code units written (Infinity: unknown, write() calls sink.need)
// gen.fixed             -> always writes exactly `width` code units
// gen.safe              -> text never needs JSON escaping

import { Sink } from './buffer-sink.js';
import { alphabet, graphemes, DEC, HEX, OCT, BIN, UNSAFE } from './abc-alphabet.js';

const P32 = 4294967296;
const P53 = 2 ** 53;
const MAX_K = 1 << 20;
const MINUS = 45, DOT = 46;

const _err = msg => { throw new RangeError(msg) };

const KINDS = {
	bw: { k: 32, def: -32 },
	safe: { k: 53, def: -53 },
	'': { k: Infinity, def: -64 },
};

//-------------------
// limit: N | -k -> { N, b, pow }
//-------------------
const _bits = N => {
	if (typeof N == 'bigint') return (N - 1n).toString(2).length;
	if (N == 1) return 0;
	const x = N - 1;
	return x < P32 ? 32 - Math.clz32(x) : 64 - Math.clz32(Math.floor(x / P32));
};

const limit = (n, kind, where) => {
	const maxk = KINDS[kind].k;
	let k = -1, N;

	if (typeof n == 'bigint') {
		if (kind != '')
			_err(`${where}: BigInt limit needs a method without bw / safe suffix`);
		if (n == 0n)
			_err(`${where}: limit must be N > 0 (count of values) or -k (2^k values), got 0n`);
		if (n < 0n) {
			if (-n > BigInt(MAX_K)) _err(`${where}: -k too large`);
			k = Number(-n);
		} else
			N = n;
	} else {
		if (typeof n != 'number' || !Number.isInteger(n) || n == 0) //n == 0 covers -0
			_err(`${where}: limit must be N > 0 (count of values) or -k (2^k values), got ${String(n)}`);

		if (n < 0) {
			if (-n > MAX_K) _err(`${where}: -k too large`);
			k = -n;
		} else if (n > P53)
			_err(`${where}: N above 2^53 must be given as -k or BigInt`);
		else
			N = n;
	}

	if (k >= 0) {
		if (k > maxk) _err(`${where}: -${k} is above ${maxk} bits`);
		N = k <= 53 ? 2 ** k : 1n << BigInt(k);
	}

	if (typeof N == 'bigint' && N <= BigInt(P53)) N = Number(N);
	if (typeof N == 'number' && N > 2 ** maxk) _err(`${where}: N = ${N} is above 2^${maxk}`);

	const b = _bits(N);

	return { N, b, pow: typeof N == 'bigint' ? (N & (N - 1n)) == 0n : 2 ** b == N };
};

//-------------------
// draws (rejection sampling, uniform)
//-------------------
const drawU = (p, N, b, pow) => {
	if (b <= 32) {
		if (b == 0) return 0;
		const s = 32 - b;
		if (pow) return p.u32() >>> s;
		let v;
		do v = p.u32() >>> s; while (v >= N);
		return v;
	}

	const s = 64 - b;
	let v;
	do v = (p.u32() >>> s) * P32 + p.u32(); while (!pow && v >= N);
	return v;
};

//same bit layout as drawU: top bits of the first word, then full words
const drawBig = (p, N, b, pow) => {
	const w = Math.ceil(b / 32), sh = w * 32 - b;
	let v;

	do {
		v = BigInt(p.u32() >>> sh);
		for (let i = 1; i < w; ++i) v = (v << 32n) | BigInt(p.u32());
	} while (!pow && v >= N);

	return v;
};

const _draw = (L, big) =>
	typeof L.N == 'bigint'
		? p => drawBig(p, L.N, L.b, L.pow)
		: big
			? p => BigInt(drawU(p, L.N, L.b, L.pow))
			: p => drawU(p, L.N, L.b, L.pow);

//-------------------
// masks: &and |or (unsigned only)
//-------------------
const _mask = (v, name, where) => {
	if (v == null) return null;
	const ok = typeof v == 'bigint' ? v >= 0n : Number.isSafeInteger(v) && v >= 0;
	if (!ok) _err(`${where}: ${name} mask must be a non-negative integer`);
	return BigInt(v);
};

const _masked = (draw, opts, big, where) => {
	const A = _mask(opts?.and, '&', where), O = _mask(opts?.or, '|', where);

	if (A == null && O == null) return { draw, or: 0n };

	const small = !big && (A == null || A < BigInt(P32)) && (O == null || O < BigInt(P32));

	if (small) {
		const a = A == null ? -1 : Number(A), o = O == null ? 0 : Number(O);
		return { draw: p => ((draw(p) & a) | o) >>> 0, or: O ?? 0n, small: true };
	}

	return {
		draw: big
			? p => { let v = draw(p); if (A != null) v &= A; if (O != null) v |= O; return v }
			: p => { let v = BigInt(draw(p)); if (A != null) v &= A; if (O != null) v |= O; return Number(v) },
		or: O ?? 0n,
	};
};

//-------------------
// digits writer: magnitude + sign + zero padding (pad counts graphemes, sign included)
//-------------------
const _digits = (max, A) => { //digit count of max (>= 0) in base A.size
	let n = 1;
	if (typeof max == 'bigint') { const B = BigInt(A.size); while (max >= B) { max /= B; ++n } }
	else { while (max >= A.size) { max = Math.floor(max / A.size); ++n } }
	return n;
};

const _writer = (A, maxDigits, pad, signed) => {
	const scratch = new Int32Array(maxDigits);
	const zeros = Math.max(maxDigits, pad);
	const width = (signed ? 1 : 0) + zeros * A.unit;
	const codes = A.codes, glyphs = A.glyphs, B = A.size, m = A.m, mask = (1 << m) - 1;

	const emit = (sink, v, neg) => {
		let n = 0;

		if (typeof v == 'number') {
			if (m && v < P32) { do { scratch[n++] = v & mask; v >>>= m } while (v) }
			else { do { const q = Math.floor(v / B); scratch[n++] = v - q * B; v = q } while (v) }
		} else {
			const BB = BigInt(B);
			do { scratch[n++] = Number(v % BB); v /= BB } while (v);
		}

		sink.need(width);
		const buf = sink.buf;
		let at = sink.at;
		let z = pad - n;

		if (neg) { buf[at++] = MINUS; --z }

		if (codes) {
			for (; z > 0; --z) buf[at++] = codes[0];
			while (n) buf[at++] = codes[scratch[--n]];
		} else {
			for (; z > 0; --z) { buf.set(glyphs[0], at); at += glyphs[0].length }
			while (n) { const g = glyphs[scratch[--n]]; buf.set(g, at); at += g.length }
		}

		sink.at = at;
	};

	return { emit, width };
};

//-------------------
// gen helpers
//-------------------
const _text = gen => { //run() for text gens: write into a private sink
	const s = new Sink(Number.isFinite(gen.width) ? gen.width : 64);
	return r => { s.at = 0; gen.write(s, r); return s.text() };
};

const gen = (run, { width = Infinity, fixed = false, safe = false, write } = {}) => ({
	run,
	width,
	fixed,
	safe,
	write: write ?? ((sink, r, ctx) => sink.str(String(run(r, ctx)))),
});

//-------------------
// integers: u / i  ×  dec / abc  ×  '' / bw / safe
//-------------------
const _opts = (opts, where, { pad = true, masks = true } = {}) => {
	const o = opts ?? {};
	if (o.pad != null && (!pad || !Number.isSafeInteger(o.pad) || o.pad < 0))
		_err(pad ? `${where}: invalid pad ${o.pad}` : `${where}: pad is not supported`);
	if (!masks && (o.and != null || o.or != null))
		_err(`${where}: masks (& |) work only with unsigned integers`);
	return o;
};

const intGen = (where, signed, kind, n, abc, opts) => {
	const o = _opts(opts, where, { masks: !signed });
	const L = limit(n ?? KINDS[kind].def, kind, where);
	const big = kind == '';
	const A = abc == null ? DEC : alphabet(abc);
	const text = abc != null;

	let { draw, or } = signed ? { draw: _draw(L, big), or: 0n } : _masked(_draw(L, big), o, big, where);

	if (signed) {
		const H = typeof L.N == 'bigint' ? L.N / 2n : Math.floor(L.N / 2);
		const u = draw;
		draw = big && typeof H == 'number' ? p => u(p) - BigInt(H) : p => u(p) - H;
	}

	//largest magnitude: unsigned max(N - 1, with OR bits), signed max(floor(N/2), ceil(N/2) - 1)
	let maxv;
	if (signed) maxv = typeof L.N == 'bigint' ? L.N / 2n : Math.floor(L.N / 2);
	else {
		const bits = Math.max(L.b, or ? or.toString(2).length : 0);
		maxv = bits <= 53 ? Math.max(0, 2 ** bits - 1) : (1n << BigInt(bits)) - 1n;
		if (typeof L.N == 'number' && bits == L.b && !or) maxv = L.N - 1;
	}

	const pad = o.pad ?? 0;
	const W = _writer(A, _digits(maxv, A), pad, signed);
	const fixed = !signed && A.uniform && pad >= _digits(maxv, A);

	const write = signed
		? (sink, r) => { const v = draw(r._p); v < 0 ? W.emit(sink, -v, true) : W.emit(sink, v, false) }
		: (sink, r) => W.emit(sink, draw(r._p), false);

	const g = gen(r => draw(r._p), { width: W.width, fixed, safe: A.safe, write });

	if (text) g.run = _text(g);

	return g;
};

//-------------------
// floats: f × dec / abc × '' / bw / safe, always [0, 1), argument = precision
//-------------------
const floatGen = (where, kind, n, abc, opts) => {
	const o = _opts(opts, where, { pad: false, masks: false });
	const k = kind == '' && abc == null ? 'safe' : kind; //fdec: number, at most 53 bits
	const L = limit(n ?? KINDS[k].def, k, where);

	if (abc == null) {
		if (typeof L.N == 'bigint') _err(`${where}: precision above 2^53`);
		const N = L.N;
		return gen(r => drawU(r._p, N, L.b, L.pow) / N, { width: 25, safe: true });
	}

	//text: '0.' + d fraction digits
	const A = alphabet(abc);
	const d = _digits(typeof L.N == 'bigint' ? L.N - 1n : L.N - 1, A);
	const bigDraw = typeof L.N == 'bigint' ? p => drawBig(p, L.N, L.b, L.pow) : p => drawU(p, L.N, L.b, L.pow);
	const W = _writer(A, d, d, false);
	const NB = BigInt(L.N), BD = BigInt(A.size) ** BigInt(d);
	const exact = typeof L.N == 'number' && (A.size ** d) * L.N <= P53; //u * B^d fits in a double exactly
	const N = L.N, Bd = A.size ** d;

	const frac = exact
		? p => Math.floor(drawU(p, N, L.b, L.pow) * Bd / N)
		: p => (BigInt(bigDraw(p)) * BD) / NB;

	const zero = A.glyphs[0];
	const width = A.unit + 1 + W.width;

	const write = (sink, r) => {
		sink.need(width);
		sink.buf.set(zero, sink.at);
		sink.at += zero.length;
		sink.buf[sink.at++] = DOT;
		W.emit(sink, frac(r._p), false);
	};

	const g = gen(null, { width, fixed: A.uniform, safe: A.safe, write });
	g.run = _text(g);

	return g;
};

//-------------------
// smi: V8 small integers (31 bits by default)
//-------------------
const smiGen = (prefs, opts, where = 'smi') => {
	_opts(opts, where, { masks: false });
	const p = prefs ?? {};
	const bits = p.bits ?? 31, signed = p.signed ?? true;

	if (bits !== 31 && bits !== 32) _err(`${where}: bits must be 31 or 32`);
	if (typeof signed != 'boolean') _err(`${where}: signed must be boolean`);

	const draw = bits == 31
		? signed ? q => (q.u32() << 1) >> 1 : q => q.u32() >>> 2
		: signed ? q => q.u32() | 0 : q => q.u32() >>> 1;

	const W = _writer(DEC, 10, opts?.pad ?? 0, signed);
	const write = (sink, r) => { const v = draw(r._p); v < 0 ? W.emit(sink, -v, true) : W.emit(sink, v, false) };

	return gen(r => draw(r._p), { width: W.width, safe: true, write });
};

//-------------------
// bool, pick, range
//-------------------
const T = 'true', F = 'false';

const boolGen = (probability = 0.5, opts, where = 'bool') => {
	_opts(opts, where, { pad: false, masks: false });
	if (typeof probability != 'number' || !(probability >= 0 && probability <= 1))
		_err(`${where}: probability must be in [0, 1]`);

	const t = probability * P32;
	return gen(r => r._p.u32() < t, {
		width: 5, safe: true,
		write: (sink, r) => sink.str(r._p.u32() < t ? T : F),
	});
};

const pickGen = (list, opts, where = 'pick') => {
	_opts(opts, where, { pad: false, masks: false });
	const l = typeof list == 'string' ? graphemes(list) : list;

	if (!l || typeof l != 'object' || !Number.isSafeInteger(l.length) || l.length == 0)
		_err(`${where}: empty list`);

	const L = limit(l.length, 'safe', where);
	const strs = Array.prototype.every.call(l, x => typeof x == 'string');
	const draw = p => l[drawU(p, L.N, L.b, L.pow)];

	if (!strs) return gen(r => draw(r._p));

	const width = Math.max(...Array.prototype.map.call(l, x => x.length));
	const safe = !Array.prototype.some.call(l, x => UNSAFE.test(x));
	const lens = Array.prototype.map.call(l, x => x.length);

	return gen(r => draw(r._p), {
		width, safe, fixed: lens.every(x => x == width),
		write: (sink, r) => {
			const s = draw(r._p);
			sink.need(s.length);
			const buf = sink.buf;
			let at = sink.at;
			for (let i = 0; i < s.length; ++i) buf[at++] = s.charCodeAt(i);
			sink.at = at;
		},
	});
};

const rangeGen = (min = 0, max = P32 - 1, opts, where = 'range') => {
	_opts(opts, where, { masks: false });
	if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || max < min || max - min >= P53)
		_err(`${where}: invalid range [${min}, ${max}]`);

	const L = limit(max - min + 1, 'safe', where);
	const draw = p => min + drawU(p, L.N, L.b, L.pow);
	const W = _writer(DEC, _digits(Math.max(Math.abs(min), Math.abs(max)), DEC), opts?.pad ?? 0, min < 0);
	const write = (sink, r) => { const v = draw(r._p); v < 0 ? W.emit(sink, -v, true) : W.emit(sink, v, false) };

	return gen(r => draw(r._p), { width: W.width, safe: true, write });
};

//-------------------
// registry: method name -> { arity, c(...args, opts) }
//-------------------
const BASES = { dec: null, hex: HEX, oct: OCT, bin: BIN };
const COMPILERS = {};

for (const kind of ['', 'bw', 'safe']) {
	for (const [base, A] of Object.entries(BASES)) {
		for (const s of ['u', 'i']) {
			const name = `${s}${base}${kind}`;
			COMPILERS[name] = { arity: 1, c: (n, opts) => intGen(name, s == 'i', kind, n, A, opts) };
		}
		const fname = `f${base}${kind}`;
		COMPILERS[fname] = { arity: 1, c: (n, opts) => floatGen(fname, kind, n, A, opts) };
	}

	for (const s of ['u', 'i']) {
		const name = `${s}abc${kind}`;
		COMPILERS[name] = { arity: 2, raw: [0], c: (abc, n, opts) => intGen(name, s == 'i', kind, n, abc ?? _err(`${name}: alphabet required`), opts) };
	}
	const fname = `fabc${kind}`;
	COMPILERS[fname] = { arity: 2, raw: [0], c: (abc, n, opts) => floatGen(fname, kind, n, abc ?? _err(`${fname}: alphabet required`), opts) };
}

COMPILERS.smi = { arity: 1, c: (prefs, opts) => smiGen(prefs, opts) };
COMPILERS.bool = { arity: 1, c: (pr, opts) => boolGen(pr, opts) };
COMPILERS.pick = { arity: 1, raw: [0], c: (list, opts) => pickGen(list, opts) };
COMPILERS.range = { arity: 2, c: (min, max, opts) => rangeGen(min, max, opts) };

export { COMPILERS, gen, limit, drawU, drawBig, intGen, floatGen, smiGen, boolGen, pickGen, rangeGen, KINDS };
