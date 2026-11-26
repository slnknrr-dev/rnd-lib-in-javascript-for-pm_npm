// @slnknrr/rnd-im/lib — public building blocks (explicit path only)
import rndim, { prng, Limit } from '../rnd-im.js';

export { prng };
export function cyrb128(str: string): [number, number, number, number];
export const ALGOS: Record<string, { words: number; fill(state: Int32Array | null, out: Uint32Array): void }>;

/** Uint16Array (UTF-16 code units) output buffer */
export class Sink {
	constructor(size?: number);
	buf: Uint16Array;
	at: number;
	/** make room for n more code units */
	need(n: number): void;
	str(s: string): void;
	codes(u: Uint16Array): void;
	ch(c: number): void;
	text(): string;
}
export function codesOf(s: string): Uint16Array;
export function text(buf: Uint16Array, n: number): string;

export class Alphabet {
	readonly symbols: string[];
	readonly size: number;
	readonly glyphs: Uint16Array[];
	/** longest symbol in code units */
	readonly unit: number;
	readonly uniform: boolean;
	readonly safe: boolean;
	/** bits per digit for 2^m alphabets, else 0 */
	readonly m: number;
}
export function alphabet(abc: string | readonly string[] | Alphabet): Alphabet;
export function graphemes(s: string): string[];
export const DEC: Alphabet, HEX: Alphabet, OCT: Alphabet, BIN: Alphabet;

/** Generator contract for templates (public): text is written straight into the sink. */
export interface Gen<R = unknown> {
	/** value; reads r.prng at call time */
	run(r: rndim, ctx?: { get(path: string): unknown } | null): R;
	/** writes text at sink.at and advances it; with width Infinity it must call sink.need(n) */
	write(sink: Sink, r: rndim, ctx?: { get(path: string): unknown } | null): void;
	/** max code units written, Infinity if unknown */
	width: number;
	/** always writes exactly `width` code units */
	fixed: boolean;
	/** text never needs JSON escaping */
	safe: boolean;
}
export function gen<R>(run: Gen<R>['run'], o?: Partial<Omit<Gen<R>, 'run'>>): Gen<R>;
/** ready gens (same as the template methods) */
export function intGen(where: string, signed: boolean, kind: '' | 'bw' | 'safe', n?: Limit, abc?: string | readonly string[] | null, opts?: { pad?: number; and?: number | bigint; or?: number | bigint }): Gen;
export function floatGen(where: string, kind: '' | 'bw' | 'safe', n?: Limit, abc?: string | readonly string[] | null, opts?: object): Gen;
export function smiGen(prefs?: { bits?: 31 | 32; signed?: boolean }, opts?: object): Gen<number>;
export function boolGen(probability?: number, opts?: object): Gen<boolean>;
export function pickGen<T>(list: string | readonly T[], opts?: object): Gen<T>;
export function rangeGen(min?: number, max?: number, opts?: { pad?: number }): Gen<number>;
export function limit(n: Limit, kind: '' | 'bw' | 'safe', where: string): { N: number | bigint; b: number; pow: boolean };
export function drawU(p: prng, N: number, b: number, pow: boolean): number;
export function drawBig(p: prng, N: bigint, b: number, pow: boolean): bigint;

/** compiler registry entry: method name -> { arity, c(...args, opts) => Gen } (opts: { pad, and, or } from templates) */
export interface Compiler { arity: number; c(this: rndim, ...args: any[]): Gen }
export const COMPILERS: Record<string, Compiler>;

/** install(subclass, compilers?) — public methods become usable with `new`, in templates and as statics; compilers add fast template slots. */
export function install<T extends abstract new (...a: any) => any>(cls: T, compilers?: Record<string, Compiler>): T;
export function run<R>(f: () => R, arr?: number | R[] | null, cb?: ((v: any) => any) | false): any;
export const COMP: unique symbol;

export class Template { constructor(src: string, cls: unknown, r: rndim) }
export function parse(tpl: string): (string | { name: string; args: string[]; col: number })[];
export class Schema { constructor(root: object, cls: unknown, r: rndim) }
export class Many { constructor(schema: unknown, min: number, max: number) }
