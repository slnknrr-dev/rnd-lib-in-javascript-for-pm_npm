// @slnknrr/rnd-im — types
// Idea: every method is "compile + run".
//   r.udec(-8)         one value (compile + one run)
//   new r.udec(-8)     generator compiled once: g(), g(count), g(array), g(arr, cb)
//   rndim.udec(-8)     the same on a hidden default instance (csprng)

/** N > 0 — count of values (any integer, not only a power of two); -k — N = 2^k. 0, -0 and fractions throw RangeError. */
export type Limit = number | bigint;

/** Alphabet: a string (split into graphemes with Intl.Segmenter) or an array of symbols. At least 2 unique symbols. */
export type AbcInput = string | readonly string[];

/** Generator returned by `new r.method(...)`. */
export interface Generator<R> {
	(): R;
	(count: number): R[];
	(fill: R[]): R[];
	<X>(arr: number | R[] | null, cb: (v: R | R[]) => X): X;
}

/** A method: direct call, call with count / array to fill and cb, or `new` for a compiled generator. */
export interface Method<A extends unknown[], R> {
	(...args: A): R;
	(...args: [...Required<A>, count: number]): R[];
	(...args: [...Required<A>, fill: R[]]): R[];
	<X>(...args: [...Required<A>, arr: number | R[] | null, cb: (v: R | R[]) => X]): X;
	new (...args: A): Generator<R>;
}

/** Source for `new prng(source)`: returns a batch of 32-bit values. Uint32Array is the fast path; Int32Array / array-like go through `>>> 0`; a number is a batch of one. The same array may be returned every call. */
export type PrngSource = () => Uint32Array | Int32Array | ArrayLike<number> | number;

export interface PrngPrefs {
	/** number | string | bigint (hashed with cyrb128), or exact state words { a, b, c, d } ({ a } for 32-bit algorithms). No seed: seeded from csprng. */
	seed?: number | string | bigint | { a?: number; b?: number; c?: number; d?: number };
	/** values per source call, default 64 (csprng: at most 16384) */
	batch?: number;
}

/** Built-in algorithm: `new prng.sfc32(prefs)` -> prng instance; `prng.sfc32()` -> next uint32 of the default instance. */
export interface PrngAlgorithm {
	new (prefs?: PrngPrefs): prng;
	(): number;
}

/** Wrapper over a source of 32-bit batches. rndim accepts only `instanceof prng`. */
export class prng {
	constructor(source: PrngSource, algo?: string);
	/** algorithm name ('custom' for user sources) */
	readonly algo: string;
	/** uint32 in [0, 2^32) */
	u32(): number;
	/** float in [0, 1), 32-bit resolution */
	float(): number;

	/** crypto.getRandomValues, not reproducible, not seedable */
	static csprng: PrngAlgorithm;
	/** SFC32, 128-bit state */
	static sfc32: PrngAlgorithm;
	/** xoshiro128**, 128-bit state (not all zero) */
	static xoshiro128ss: PrngAlgorithm;
	/** Mulberry32, 32-bit state */
	static mulberry32: PrngAlgorithm;
	/** SplitMix32, 32-bit state */
	static splitmix32: PrngAlgorithm;
}

export interface RndimOptions {
	/** fixed time (Date / ms / ISO string) or () => ms; default Date.now */
	now?: Date | number | string | (() => number);
	/** max compiled templates kept per instance (LRU), default 1024; 0 disables the cache */
	cache?: number;
}

export interface SmiPrefs {
	/** 31 (default): [-2^30, 2^30), Smi in every V8 build; 32: [-2^31, 2^31), Smi only on 64-bit V8 without pointer compression */
	bits?: 31 | 32;
	/** default true; false: [0, 2^30) (31) / [0, 2^31) (32) */
	signed?: boolean;
}

/** Marker made by r.many(schema, min, max) */
export interface Many { readonly schema: unknown; readonly min: number; readonly max: number }

/** Schema for object() / json(): template strings ('{m:args}', '{#path}'), functions (get, r) => v, nested objects, arrays, r.many(...), literals. Keys starting with _ are computed but hidden. */
export type Schema = { [key: string]: unknown };

/** Template:
 * `{m}` `{m:a:b}` `{m:k=v}` `{m:...:pad=N}` `{m:...:&0xfc:|0x02}` (masks, unsigned only) `{#path}` (object/json only) `{{` `}}`.
 * Numbers in arguments: 12, -5, 0x1f, 0b101, 0o17, 1.5, 12n. Errors are RangeError with the column. */
export type TemplateString = string;

export default class rndim {
	/** p: prng instance (default new prng.csprng()) */
	constructor(p?: prng, options?: RndimOptions);
	/** current prng, read by every compiled template / generator at call time */
	prng: prng;
	/** time source used by date methods */
	clock: () => number;

	/** many: array of min..max values by schema (inside object() / json()) */
	many(schema: unknown, min?: number, max?: number): Many;

	/** count distinct values from a generator (new r.method(...)), a template string or (r) => value.
	 * key: identity of a value (default: primitives as is, objects by JSON). RangeError after `tries` draws (default count * 100 + 1000). */
	unique<T>(source: Generator<T>, count: number, options?: { key?: (v: T) => unknown; tries?: number }): T[];
	unique(source: TemplateString, count: number, options?: { key?: (v: string) => unknown; tries?: number }): string[];
	unique<T>(source: (r: rndim) => T, count: number, options?: { key?: (v: T) => unknown; tries?: number }): T[];

	/** template -> string; compiled once per instance (LRU) */
	string: Method<[template: TemplateString], string>;
	/** schema -> object; compiled once per schema object (WeakMap) */
	object: Method<[schema: Schema], Record<string, unknown>>;
	/** schema -> JSON text written into a buffer; JSON.stringify(r1.object(s)) === r2.json(s) for equal seeds */
	json: Method<[schema: Schema], string>;

	/** V8 small integer */
	smi: Method<[prefs?: SmiPrefs], number>;
	/** true with probability p (default 0.5) */
	bool: Method<[probability?: number], boolean>;
	/** uniform element of an array / grapheme of a string */
	pick: Method<[list: string | readonly unknown[]], any>;
	/** uniform safe integer in [min, max] (inclusive) */
	range: Method<[min?: number, max?: number], number>;

	/** unsigned integer in [0, N); BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	udec: Method<[limit?: Limit], bigint>;
	/** unsigned integer in [0, N) as hex string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	uhex: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as oct string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	uoct: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as bin string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	ubin: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as abc string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	uabc: Method<[abc: AbcInput, limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)); BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	idec: Method<[limit?: Limit], bigint>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as hex string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	ihex: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as oct string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	ioct: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as bin string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	ibin: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as abc string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	iabc: Method<[abc: AbcInput, limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k); number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	fdec: Method<[limit?: Limit], number>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as hex string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	fhex: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as oct string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	foct: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as bin string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	fbin: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as abc string; BigInt, any N (BigInt allowed). Limit: N > 0 (count of values) or -k (N = 2^k), default -64. */
	fabc: Method<[abc: AbcInput, limit?: Limit], string>;
	/** unsigned integer in [0, N); number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	udecbw: Method<[limit?: Limit], number>;
	/** unsigned integer in [0, N) as hex string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	uhexbw: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as oct string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	uoctbw: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as bin string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	ubinbw: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as abc string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	uabcbw: Method<[abc: AbcInput, limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)); number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	idecbw: Method<[limit?: Limit], number>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as hex string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	ihexbw: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as oct string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	ioctbw: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as bin string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	ibinbw: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as abc string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	iabcbw: Method<[abc: AbcInput, limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k); number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	fdecbw: Method<[limit?: Limit], number>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as hex string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	fhexbw: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as oct string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	foctbw: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as bin string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	fbinbw: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as abc string; number, N <= 2^32. Limit: N > 0 (count of values) or -k (N = 2^k), default -32. */
	fabcbw: Method<[abc: AbcInput, limit?: Limit], string>;
	/** unsigned integer in [0, N); number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	udecsafe: Method<[limit?: Limit], number>;
	/** unsigned integer in [0, N) as hex string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	uhexsafe: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as oct string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	uoctsafe: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as bin string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	ubinsafe: Method<[limit?: Limit], string>;
	/** unsigned integer in [0, N) as abc string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	uabcsafe: Method<[abc: AbcInput, limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)); number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	idecsafe: Method<[limit?: Limit], number>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as hex string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	ihexsafe: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as oct string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	ioctsafe: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as bin string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	ibinsafe: Method<[limit?: Limit], string>;
	/** signed integer in [-floor(N/2), ceil(N/2)) as abc string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	iabcsafe: Method<[abc: AbcInput, limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k); number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	fdecsafe: Method<[limit?: Limit], number>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as hex string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	fhexsafe: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as oct string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	foctsafe: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as bin string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	fbinsafe: Method<[limit?: Limit], string>;
	/** float in [0, 1) with precision 1/N (or 1/2^k) as abc string; number, N <= 2^53. Limit: N > 0 (count of values) or -k (N = 2^k), default -53. */
	fabcsafe: Method<[abc: AbcInput, limit?: Limit], string>;

	/** same methods as statics on the hidden default instance of the class */
	static [method: string]: any;
}

export { rndim };
