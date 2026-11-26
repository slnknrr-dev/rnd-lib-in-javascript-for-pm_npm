//-------------------
// alphabet: string (split into graphemes) or array of symbols -> compiled glyph table
//-------------------
// every symbol is a grapheme; width math uses the longest symbol in UTF-16 code units (worst case)

import { codesOf } from './buffer-sink.js';

const SEG = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const LONE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const UNSAFE = /["\\\u0000-\u001f]/; //needs escaping in JSON

const graphemes = s => Array.from(SEG.segment(s), x => x.segment);

const CACHE = new Map();
const CACHE_MAX = 256;

class Alphabet {
	constructor(symbols) {
		if (symbols.length < 2)
			throw new RangeError(`Alphabet needs at least 2 symbols: ${JSON.stringify(symbols.join(''))}`);

		const seen = new Set();

		for (const g of symbols) {
			if (typeof g != 'string' || g === '')
				throw new RangeError('Alphabet symbols must be non-empty strings');
			if (LONE.test(g))
				throw new RangeError(`Alphabet has a lone surrogate: ${JSON.stringify(g)}`);
			if (seen.has(g))
				throw new RangeError(`Alphabet has a repeated symbol: ${JSON.stringify(g)}`);
			seen.add(g);
		}

		this.symbols = symbols;
		this.size = symbols.length;
		this.glyphs = symbols.map(codesOf);
		this.unit = Math.max(...symbols.map(g => g.length)); //longest symbol, code units
		this.uniform = symbols.every(g => g.length == this.unit);
		this.codes = this.unit == 1 ? Uint16Array.from(symbols, g => g.charCodeAt(0)) : null; //fast path
		this.safe = !symbols.some(g => UNSAFE.test(g));

		let m = 0;
		while (2 ** m < this.size) ++m;
		this.m = 2 ** m == this.size ? m : 0; //bits per digit for 2^m alphabets
	}
}

const alphabet = abc => {
	if (abc instanceof Alphabet) return abc;

	if (typeof abc == 'string') {
		let a = CACHE.get(abc);
		if (!a) {
			a = new Alphabet(graphemes(abc));
			if (CACHE.size >= CACHE_MAX) CACHE.delete(CACHE.keys().next().value);
			CACHE.set(abc, a);
		}
		return a;
	}

	if (Array.isArray(abc))
		return new Alphabet(abc.map(String));

	throw new TypeError('Alphabet must be a string or an array of symbols');
};

const DEC = alphabet('0123456789');
const HEX = alphabet('0123456789abcdef');
const OCT = alphabet('01234567');
const BIN = alphabet('01');

export { Alphabet, alphabet, graphemes, DEC, HEX, OCT, BIN, UNSAFE, LONE };
