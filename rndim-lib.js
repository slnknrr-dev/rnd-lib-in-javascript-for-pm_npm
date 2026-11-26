//-------------------
// rndim: compile + run
//-------------------
// r.udec(-8)              -> value                (compile + one run)
// new r.udec(-8)          -> generator (arr, cb)  (compiled once)
// rndim.udec(-8)          -> value of the hidden default instance of the class
// new rndim.udec(-8)      -> generator of the hidden default instance
//
// every compiled thing reads r.prng at call time, so `r.prng = other` applies at once

import { prng } from './lib/prng-lib.js';
import { COMPILERS } from './lib/number-generator.js';
import { Template, Lru, compiled } from './lib/template-compiler.js';
import { Schema, Many, plain } from './lib/schema-compiler.js';

const COMP = Symbol('rndim.compilers');
const METHODS = Symbol('rndim.methods');

const _check = p => {
	if (!(p instanceof prng))
		throw new TypeError('rndim needs a prng instance: new rndim(new prng.sfc32({ seed })) or new rndim(new prng(source))');
	return p;
};

const _time = now => {
	if (now == null) return () => Date.now();
	if (typeof now == 'function') return now;
	const t = +new Date(now);
	if (!Number.isFinite(t)) throw new RangeError(`Invalid now: ${now}`);
	return () => t;
};

// arr == null  -> one value
// arr: number  -> new array of arr values
// arr: array   -> fill passed array
const run = (f, arr, cb) => {
	let v;

	if (arr == null)
		v = f();
	else if (typeof arr == 'number') {
		if (!Number.isSafeInteger(arr) || arr < 0) throw new RangeError(`Invalid count: ${arr}`);
		v = new Array(arr);
		for (let i = 0; i < arr; ++i) v[i] = f();
	} else {
		for (let i = 0; i < arr.length; ++i) arr[i] = f();
		v = arr;
	}

	return cb ? cb(v) : v;
};

class rndim {
	//p: prng instance (default new prng.csprng())
	//now: fixed time (date / ms) or function () => ms (default Date.now)
	//cache: max compiled templates / direct-call generators kept per instance (LRU each, default 1024)
	constructor(p = new prng.csprng(), { now, cache = 1024 } = {}) {
		this._p = _check(p);
		this.clock = _time(now);
		this._tpl = new Lru(cache);
		this._gens = new Lru(cache);
		this._sch = new WeakMap();
		this._b = null;
	}

	get prng() { return this._p }
	set prng(p) { this._p = _check(p) }

	//template / schema compilers with per-instance cache
	_template(src) {
		const s = String(src);
		return this._tpl.get(s, () => new Template(s, this.constructor[COMP], this));
	}

	_schema(schema) {
		if (!plain(schema)) throw new TypeError('Schema must be a plain object');
		let c = this._sch.get(schema);
		if (!c) this._sch.set(schema, c = new Schema(schema, this.constructor[COMP], this));
		return c;
	}

	//one value / array / fill array, then cb (for subclasses)
	_gen(f, arr = null, cb = false) {
		return run(f, arr, cb);
	}

	_t(x) {
		return x == null || x === 'now' ? this.clock() : +new Date(x);
	}

	many(schema, min = 1, max = min) {
		return new Many(schema, min, max);
	}

	//count values without repeats
	//source: generator (new r.method(...)), template string, or function (r) => value
	//key: value -> identity (default: primitives as is, objects by JSON with BigInt support)
	//tries: max draws before RangeError (default count * 100 + 1000)
	unique(source, count, { key = _key, tries } = {}) {
		if (!Number.isSafeInteger(count) || count < 0) throw new RangeError(`unique: invalid count ${count}`);

		const next = typeof source == 'string' ? (t => () => t.render(this, null))(this._template(source))
			: typeof source == 'function' ? (source.length ? () => source(this) : source)
			: null;
		if (!next) throw new TypeError('unique: source must be a generator, a template string or a function');

		const max = tries ?? count * 100 + 1000;
		const seen = new Set(), out = [];

		for (let i = 0; out.length < count; ++i) {
			if (i >= max) throw new RangeError(`unique: only ${out.length} of ${count} distinct values after ${max} draws (value space too small?)`);
			const v = next(), k = key(v);
			if (!seen.has(k)) { seen.add(k); out.push(v) }
		}

		return out;
	}
}

const _key = v => v !== null && typeof v == 'object'
	? JSON.stringify(v, (k, x) => typeof x == 'bigint' ? `${x}n` : x)
	: typeof v == 'bigint' ? `${v}n` : v;

//-------------------
// core compilers: string / object / json (+ numbers from number-generator)
//-------------------
const CORE = {
	...COMPILERS,
	string: {
		arity: 1,
		c(tpl) {
			const t = new Template(String(tpl), this.constructor[COMP], this);
			return { run: r => t.render(r, null) };
		},
		direct(tpl) { const t = this._template(tpl); return () => t.render(this, null) },
	},
	object: {
		arity: 1,
		c(schema) { const s = new Schema(schema, this.constructor[COMP], this); return { run: r => s.object(r) } },
		direct(schema) { const s = this._schema(schema); return () => s.object(this) },
	},
	json: {
		arity: 1,
		c(schema) { const s = new Schema(schema, this.constructor[COMP], this); return { run: r => s.json(r) } },
		direct(schema) { const s = this._schema(schema); return () => s.json(this) },
	},
};

//-------------------
// install: methods from compilers, `new`, statics
//-------------------
const _public = name => typeof name == 'string' && name != 'constructor' && name[0] != '_';
const _hidden = new WeakMap();

const _instance = cls => {
	let i = _hidden.get(cls);
	if (!i) _hidden.set(cls, i = new cls());
	return i;
};

const _method = (name, comp) => {
	const { arity } = comp;
	const direct = comp.direct;

	const f = {
		[name](...a) {
			if (a.length > arity + 2) throw new RangeError(`${name}: too many arguments`);
			const args = a.slice(0, arity);
			if (direct) return run(direct.apply(this, args), a[arity], a[arity + 1]);

			const g = compiled(this, name, comp, args); //once per distinct prefs (LRU per instance)
			return run(() => g.run(this, null), a[arity], a[arity + 1]);
		},
	}[name];

	f.compiler = comp;
	return f;
};

function install(cls, compilers = {}) {
	const proto = cls.prototype;
	const parent = Object.getPrototypeOf(cls);

	cls[COMP] = Object.assign(Object.create(parent?.[COMP] ?? null), compilers);
	const comps = cls[COMP];

	//methods for own compilers that have no hand-written method
	for (const name of Object.keys(compilers))
		if (!Object.hasOwn(proto, name))
			Object.defineProperty(proto, name, { configurable: true, writable: true, value: _method(name, compilers[name]) });

	//own public methods -> getters returning per-instance wrappers (direct call or `new` -> generator)
	for (const name of Object.getOwnPropertyNames(proto)) {
		const d = Object.getOwnPropertyDescriptor(proto, name);
		if (!_public(name) || typeof d.value != 'function') continue;

		const impl = d.value;

		Object.defineProperty(proto, name, {
			configurable: true,
			enumerable: false,
			get() {
				const b = this._b ??= Object.create(null);
				return b[name] ??= _wrap(this, name, impl, comps);
			},
		});
	}

	//method names of the whole chain (templates + statics)
	const names = new Set();
	for (let p = proto; p && p !== Object.prototype; p = Object.getPrototypeOf(p))
		for (const n of Object.getOwnPropertyNames(p)) {
			const d = Object.getOwnPropertyDescriptor(p, n);
			if (_public(n) && n != 'prng' && (typeof d.value == 'function' || d.get && !d.set)) names.add(n);
		}

	comps.methods = names;
	Object.defineProperty(comps, 'methods', { enumerable: false });
	cls[METHODS] = names;
	comps.compilers = comps;
	Object.defineProperty(comps, 'compilers', { enumerable: false });

	for (const name of names) {
		const s = function (...a) {
			const f = _instance(cls)[name];
			return new.target ? new f(...a) : f(...a);
		};
		Object.defineProperty(s, 'name', { value: name });
		Object.defineProperty(cls, name, { configurable: true, writable: true, value: s });
	}

	return cls;
}

const _wrap = (self, name, impl, comps) => {
	const w = function (...a) {
		if (!new.target) return impl.apply(self, a);

		const comp = comps[name];

		if (comp && typeof comp.c == 'function') {
			const g = comp.c.apply(self, a.slice(0, comp.arity));
			return function generator(arr = null, cb = false) { return run(() => g.run(self, null), arr, cb) };
		}

		return function generator(arr = null, cb = false) { return run(() => impl.apply(self, a), arr, cb) };
	};

	Object.defineProperty(w, 'name', { value: name });
	return w;
};

install(rndim, CORE);

export default rndim;
export { rndim, install, prng, run, COMP, METHODS };
