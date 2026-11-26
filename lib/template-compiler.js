//-------------------
// templates: parse once -> slots + literals in a Uint16Array sink
//-------------------
// {m}                    m()
// {m:a:b}                m(a, b)                 a: number (12, -5, 0x1f, 0b101, 0o17, 1.5) | 12n | true | false | null | word | #ref
// {m:k=v:k2=#ref}        m({ k: v, k2: ref })
// {m:...:pad=N}          zero padding to N graphemes (sign included; abc methods pad with abc[0])
// {m:...:&0xfc:|0x02}    AND / OR masks (unsigned integer methods)
// {#path}                value of another field (object() / json() only)
// {{ }}                  literal braces

import { Sink, codesOf } from './buffer-sink.js';
import { graphemes, UNSAFE } from './abc-alphabet.js';
import { gen } from './number-generator.js';

const DENY = new Set(['constructor', 'string', 'object', 'json', 'many', 'unique']);
const NAME = /^(#[\w.]+|\w+)$/;
const NUM = /^-?(?:0x[0-9a-f]+|0b[01]+|0o[0-7]+|\d+(?:\.\d+)?(?:e[+-]?\d+)?)$/i;
const BIG = /^-?\d+n$/;

class Ref {
	constructor(path) { this.path = path }
}

const _fail = (tpl, col, msg) => {
	throw new RangeError(`Template error at col ${col}: ${msg}\n  ${tpl}\n  ${' '.repeat(Math.max(0, col - 1))}^`);
};

const _lev = (a, b) => {
	const d = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; ++i) {
		let prev = d[0];
		d[0] = i;
		for (let j = 1; j <= b.length; ++j) {
			const t = d[j];
			d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] == b[j - 1] ? 0 : 1));
			prev = t;
		}
	}
	return d[b.length];
};

const _suggest = (name, names) => {
	let best = null, bd = 3;
	for (const n of names) { const d = _lev(name, n); if (d < bd) { bd = d; best = n } }
	return best ? ` (did you mean '${best}'?)` : '';
};

const _num = s => {
	const neg = s[0] == '-', t = neg ? s.slice(1) : s;
	const v = /^0[xbo]/i.test(t) ? Number(t) : Number(t);
	return neg ? -v : v;
};

const value = s =>
	s === '' ? undefined
		: s[0] == '#' ? new Ref(s.slice(1))
		: BIG.test(s) ? BigInt(s.slice(0, -1))
		: NUM.test(s) ? _num(s)
		: s == 'true' ? true
		: s == 'false' ? false
		: s == 'null' ? null
		: s;

//-------------------
// parse: template -> [string | { name, args, col }]
//-------------------
const parse = tpl => {
	const parts = [];
	let lit = '', i = 0;

	while (i < tpl.length) {
		const c = tpl[i];

		if (c == '{') {
			if (tpl[i + 1] == '{') { lit += '{'; i += 2; continue }

			const j = tpl.indexOf('}', i + 1);
			const k = tpl.indexOf('{', i + 1);

			if (j < 0) _fail(tpl, i + 1, 'unclosed {');
			if (k >= 0 && k < j) _fail(tpl, k + 1, 'nested { inside a placeholder (use {{ for a literal brace)');

			const [name, ...args] = tpl.slice(i + 1, j).split(':');

			if (!NAME.test(name)) _fail(tpl, i + 2, `invalid placeholder name '${name}'`);

			if (lit) { parts.push(lit); lit = '' }
			parts.push({ name, args, col: i + 1 });
			i = j + 1;
		} else if (c == '}') {
			if (tpl[i + 1] == '}') { lit += '}'; i += 2; continue }
			_fail(tpl, i + 1, 'unmatched } (use }} for a literal brace)');
		} else {
			lit += c;
			++i;
		}
	}

	if (lit) parts.push(lit);

	return parts;
};

//-------------------
// slot -> gen
//-------------------
const _resolve = (v, ctx) => {
	if (v instanceof Ref) {
		if (!ctx?.get) throw new RangeError(`References (#${v.path}) work only inside object() / json()`);
		return ctx.get(v.path);
	}
	return v;
};

const _padText = (s, pad) => {
	const n = /[^\x00-\x7f]/.test(s) ? graphemes(s).length : s.length;
	if (n >= pad) return s;
	return s[0] == '-' ? '-' + '0'.repeat(pad - n) + s.slice(1) : '0'.repeat(pad - n) + s;
};

const _textGen = (run, pad) => gen(
	pad == null ? run : (r, ctx) => _padText(String(run(r, ctx)), pad),
);

const slot = (tpl, s, cls, r) => {
	const where = `{${[s.name, ...s.args].join(':')}}`;
	const pos = [], named = {}, opts = {};
	const raw = cls.compilers[s.name]?.raw ?? [];
	let hasNamed = false, dynamic = false;

	for (const a of s.args) {
		if (a[0] == '&' || a[0] == '|') {
			const t = a.slice(1);
			if (!NUM.test(t) && !BIG.test(t)) _fail(tpl, s.col, `mask must be a number literal: ${where}`);
			opts[a[0] == '&' ? 'and' : 'or'] = BIG.test(t) ? BigInt(t.slice(0, -1)) : _num(t);
			continue;
		}

		const m = /^(\w+)=(.*)$/s.exec(a);

		if (m && m[1] == 'pad') {
			const p = value(m[2]);
			if (!Number.isSafeInteger(p) || p < 0) _fail(tpl, s.col, `invalid pad: ${where}`);
			opts.pad = p;
		} else if (m) {
			named[m[1]] = value(m[2]);
			hasNamed = true;
			dynamic ||= named[m[1]] instanceof Ref;
		} else {
			//raw positions (alphabets, pick lists) keep the text: '01' stays '01'
			const v = raw.includes(pos.length) && a !== '' && a[0] != '#' ? a : value(a);
			pos.push(v);
			dynamic ||= v instanceof Ref;
		}
	}

	//reference
	if (s.name[0] == '#') {
		if (pos.length || hasNamed || opts.and != null || opts.or != null)
			_fail(tpl, s.col, `reference takes only pad: ${where}`);
		const ref = new Ref(s.name.slice(1));
		const g = _textGen((r, ctx) => _resolve(ref, ctx), opts.pad);
		g.ref = ref.path;
		return g;
	}

	const name = s.name;

	if (name[0] == '_' || DENY.has(name) || name in Object.prototype || !cls.methods.has(name))
		_fail(tpl, s.col + 1, `unknown method '${name}'${_suggest(name, cls.methods)}`);

	if (hasNamed && pos.length)
		_fail(tpl, s.col, `use positional arguments or k=v, not both: ${where}`);

	const args = hasNamed ? [named] : pos;
	const comp = cls.compilers[name];

	if (comp && args.length > comp.arity)
		_fail(tpl, s.col, `too many arguments (${args.length} > ${comp.arity}): ${where}`);

	const full = comp ? Array.from({ length: comp.arity }, (_, i) => args[i]) : args;
	const refs = [];
	const scan = v => v instanceof Ref ? refs.push(v.path) : 0;
	full.forEach(v => v && typeof v == 'object' && !(v instanceof Ref) ? Object.values(v).forEach(scan) : scan(v));

	const deep = (v, ctx) => v && typeof v == 'object' && !(v instanceof Ref)
		? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, _resolve(x, ctx)]))
		: _resolve(v, ctx);

	let g;

	try {
		if (comp && !dynamic)
			g = comp.c.call(r, ...full, opts);
		else if (comp) //arguments by reference: compiled per distinct resolved value (instance LRU)
			g = gen((r, ctx) => compiled(r, name, comp, [...full.map(v => deep(v, ctx)), opts]).run(r, ctx));
		else {
			if (opts.and != null || opts.or != null) _fail(tpl, s.col, `masks are not supported by ${name}`);
			g = _textGen((r, ctx) => r[name](...full.map(v => deep(v, ctx))), opts.pad);
		}
	} catch (e) {
		if (e instanceof RangeError && !e.message.startsWith('Template error'))
			_fail(tpl, s.col, `${e.message}`);
		throw e;
	}

	if (refs.length) g = { ...g, refs };

	return g;
};

//-------------------
// Template
//-------------------
class Template {
	constructor(src, cls, r) {
		this.src = src;
		this.parts = parse(src).map(p => typeof p == 'string' ? { lit: codesOf(p), str: p } : { gen: slot(src, p, cls, r) });

		const gens = this.parts.filter(p => p.gen).map(p => p.gen);

		this.single = this.parts.length == 1 && this.parts[0].gen ? this.parts[0].gen : null;
		this.width = this.parts.reduce((w, p) => w + (p.lit ? p.lit.length : p.gen.width), 0);
		this.fixed = gens.every(g => g.fixed && Number.isFinite(g.width));
		this.safe = gens.every(g => g.safe) && !this.parts.some(p => p.str && UNSAFE.test(p.str));
		this.refs = new Set(gens.flatMap(g => [g.ref, ...(g.refs ?? [])]).filter(Boolean).map(x => x.split('.')[0]));

		this.sink = new Sink(Number.isFinite(this.width) ? this.width : 64);
		this.busy = false;

		if (this.fixed) { //literals written once, slots overwrite their offsets
			this.offsets = [];
			let at = 0;
			for (const p of this.parts) {
				if (p.lit) { this.sink.buf.set(p.lit, at); at += p.lit.length }
				else { this.offsets.push(at); at += p.gen.width }
			}
			this.slots = gens;
		}
	}

	//write into an outside sink (json)
	write(sink, r, ctx) {
		for (const p of this.parts)
			p.lit ? sink.codes(p.lit) : p.gen.write(sink, r, ctx);
	}

	//string
	render(r, ctx) {
		if (this.busy) { //re-entrant call: fresh sink
			const s = new Sink(64);
			this.write(s, r, ctx);
			return s.text();
		}

		this.busy = true;
		const s = this.sink;

		try {
			if (this.fixed) {
				const o = this.offsets, g = this.slots;
				for (let i = 0; i < g.length; ++i) { s.at = o[i]; g[i].write(s, r, ctx) }
				s.at = this.width;
			} else {
				s.at = 0;
				this.write(s, r, ctx);
			}
			return s.text();
		} finally {
			this.busy = false;
		}
	}

	//object(): single placeholder -> raw value
	value(r, ctx) {
		return this.single ? this.single.run(r, ctx) : this.render(r, ctx);
	}
}

//-------------------
// compiled gens of an instance, keyed by method + arguments
//-------------------
//key: primitives and plain objects / arrays of primitives; anything else -> null (not cached)
const keyOf = v => {
	if (v === undefined) return 'u';
	if (v === null) return 'n';
	switch (typeof v) {
		case 'number': return Object.is(v, -0) ? 'd-0' : 'd' + v;
		case 'bigint': return 'b' + v;
		case 'string': return 's' + JSON.stringify(v);
		case 'boolean': return v ? 't' : 'f';
		case 'object': {
			if (Array.isArray(v)) {
				const p = v.map(keyOf); //primitives only: objects inside must keep their identity
				return p.some(x => x === null || x[0] == '{' || x[0] == '[') ? null : '[' + p.join(',') + ']';
			}
			const proto = Object.getPrototypeOf(v);
			if (proto !== Object.prototype && proto !== null) return null;
			const p = [];
			for (const k of Object.keys(v)) {
				const x = keyOf(v[k]);
				if (x === null || x[0] == '{') return null; //nested objects: not cached
				p.push(JSON.stringify(k) + ':' + x);
			}
			return '{' + p.join(',') + '}';
		}
		default: return null;
	}
};

const compiled = (r, name, comp, args) => {
	let key = name;
	for (const x of args) {
		const k = keyOf(x);
		if (k === null) return comp.c.apply(r, args);
		key += '\u0000' + k;
	}
	return r._gens ? r._gens.get(key, () => comp.c.apply(r, args)) : comp.c.apply(r, args);
};

//-------------------
// LRU cache of templates (per rndim instance)
//-------------------
class Lru {
	constructor(max) {
		if (!Number.isSafeInteger(max) || max < 0) throw new RangeError(`Invalid cache size: ${max}`);
		this.max = max;
		this.map = new Map();
	}

	get(key, make) {
		const m = this.map;
		let v = m.get(key);

		if (v !== undefined) {
			if (m.size > 1) { m.delete(key); m.set(key, v) }
			return v;
		}

		v = make();

		if (this.max > 0) {
			if (m.size >= this.max) m.delete(m.keys().next().value);
			m.set(key, v);
		}

		return v;
	}
}

export { Template, Lru, Ref, parse, value, DENY, keyOf, compiled };
