//-------------------
// schema: compile once -> object() values or json() text with the same draws
//-------------------
//  'template'        single placeholder -> raw value, otherwise string
//  (get, r) => v     function, get('path') reads other fields
//  { ... }           nested object, refs look in own level first, then parents
//  [ ... ]           array of values
//  r.many(s, a, b)   array of a..b values by schema s
//  _key              computed, can be referenced, not in output
//  other             as is
//
// invariant: JSON.stringify(r1.object(s)) === r2.json(s) for equal seeds

import { Sink } from './buffer-sink.js';
import { Template } from './template-compiler.js';
import { drawU, limit } from './number-generator.js';

class Many {
	constructor(schema, min, max) {
		if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || min < 0 || max < min)
			throw new RangeError(`Invalid many() count: ${min}..${max}`);
		this.schema = schema;
		this.min = min;
		this.max = max;
	}
}

const plain = v =>
	v != null && typeof v == 'object' && (Object.getPrototypeOf(v) === Object.prototype || Object.getPrototypeOf(v) === null);

const LBRACE = 123, RBRACE = 125, LBRACK = 91, RBRACK = 93, COMMA = 44, QUOTE = 34;

//-------------------
// compile
//-------------------
const compile = (root, cls, r) => {
	if (!plain(root))
		throw new TypeError('Schema must be a plain object');

	const info = { refs: new Set(), fns: false };

	const node = v => {
		if (typeof v == 'string') {
			const t = new Template(v, cls, r);
			t.refs.forEach(x => info.refs.add(x));
			return { t: 'tpl', tpl: t };
		}
		if (typeof v == 'function') { info.fns = true; return { t: 'fn', f: v } }
		if (v instanceof Many) {
			const n = node(v.schema);
			const L = limit(v.max - v.min + 1, 'safe', 'many');
			return { t: 'many', node: n, min: v.min, L };
		}
		if (Array.isArray(v)) return { t: 'arr', items: v.map(node) };
		if (plain(v)) return obj(v);
		return { t: 'lit', v };
	};

	const obj = schema => {
		const keys = Object.keys(schema);
		return {
			t: 'obj',
			keys,
			nodes: Object.fromEntries(keys.map(k => [k, node(schema[k])])),
			heads: keys.map(k => `${JSON.stringify(k)}:`),
		};
	};

	const tree = obj(root);

	return { tree, info };
};

//-------------------
// run: lazy fields with reference lookup
//-------------------
class Scope {
	constructor(node, parent) {
		this.node = node;
		this.parent = parent;
		this.done = new Map();
		this.busy = new Set();
	}
}

class Run {
	constructor(r, compiled) {
		this.r = r;
		this.c = compiled;
		this.stack = [];
	}

	lookup(s, path) {
		const dot = path.indexOf('.');
		const head = dot < 0 ? path : path.slice(0, dot);

		for (let c = s; c; c = c.parent)
			if (Object.hasOwn(c.node.nodes, head)) {
				let v = this.field(c, head);
				if (dot >= 0) for (const k of path.slice(dot + 1).split('.')) v = v?.[k];
				return v;
			}

		throw new RangeError(`Unknown reference: #${path} (in ${this.stack.join('.') || '<root>'})`);
	}

	field(s, key) {
		if (s.done.has(key)) return s.done.get(key);

		if (s.busy.has(key))
			throw new RangeError(`Reference cycle: ${[...this.stack, key].join(' -> ')}`);

		s.busy.add(key);
		this.stack.push(key);
		const v = this.value(s, s.node.nodes[key]);
		this.stack.pop();
		s.busy.delete(key);
		s.done.set(key, v);

		return v;
	}

	ctx(s) {
		return { get: path => this.lookup(s, path) };
	}

	count(n) {
		return n.min + drawU(this.r._p, n.L.N, n.L.b, n.L.pow);
	}

	value(s, n) {
		switch (n.t) {
			case 'tpl': return n.tpl.value(this.r, this.ctx(s));
			case 'fn': { const c = this.ctx(s); return n.f(c.get, this.r) }
			case 'many': {
				const len = this.count(n), out = new Array(len);
				for (let i = 0; i < len; ++i) { this.stack.push(i); out[i] = this.value(s, n.node); this.stack.pop() }
				return out;
			}
			case 'arr': return n.items.map((x, i) => { this.stack.push(i); const v = this.value(s, x); this.stack.pop(); return v });
			case 'obj': return this.build(new Scope(n, s));
			default: return n.v;
		}
	}

	build(s) {
		const out = {};
		for (const k of s.node.keys) {
			const v = this.field(s, k);
			if (k[0] != '_') out[k] = v;
		}
		return out;
	}

	//-------------------
	// json: stream into the sink when the field cannot be referenced
	//-------------------
	referable(key) {
		return this.c.info.fns || this.c.info.refs.has(key);
	}

	//write value of node n (scope s); false if nothing written (undefined in an object)
	emit(sink, s, n) {
		switch (n.t) {
			case 'tpl':
				if (!n.tpl.single && n.tpl.safe) {
					sink.ch(QUOTE);
					n.tpl.write(sink, this.r, this.ctx(s));
					sink.ch(QUOTE);
					return true;
				}
				break;
			case 'obj': {
				this.emitObj(sink, new Scope(n, s));
				return true;
			}
			case 'many': {
				const len = this.count(n);
				sink.ch(LBRACK);
				for (let i = 0; i < len; ++i) {
					if (i) sink.ch(COMMA);
					this.stack.push(i);
					this.emit(sink, s, n.node) || sink.str('null');
					this.stack.pop();
				}
				sink.ch(RBRACK);
				return true;
			}
			case 'arr': {
				sink.ch(LBRACK);
				n.items.forEach((x, i) => {
					if (i) sink.ch(COMMA);
					this.stack.push(i);
					this.emit(sink, s, x) || sink.str('null');
					this.stack.pop();
				});
				sink.ch(RBRACK);
				return true;
			}
		}

		return this.raw(sink, this.value(s, n));
	}

	raw(sink, v) {
		const t = JSON.stringify(v);
		if (t === undefined) return false;
		sink.str(t);
		return true;
	}

	emitObj(sink, s) {
		const { keys, nodes, heads } = s.node;
		let first = true;

		sink.ch(LBRACE);

		for (let i = 0; i < keys.length; ++i) {
			const k = keys[i];

			if (k[0] == '_') { this.field(s, k); continue }

			const at = sink.at;
			if (!first) sink.ch(COMMA);
			sink.str(heads[i]);

			let ok;

			if (!s.done.has(k) && !this.referable(k)) {
				s.busy.add(k);
				this.stack.push(k);
				ok = this.emit(sink, s, nodes[k]);
				this.stack.pop();
				s.busy.delete(k);
			} else
				ok = this.raw(sink, this.field(s, k));

			if (ok) first = false;
			else sink.at = at; //undefined: drop the key like JSON.stringify
		}

		sink.ch(RBRACE);
	}
}

class Schema {
	constructor(root, cls, r) {
		this.c = compile(root, cls, r);
		this.sink = new Sink(256);
		this.busy = false;
	}

	object(r) {
		const run = new Run(r, this.c);
		return run.build(new Scope(this.c.tree, null));
	}

	json(r) {
		const sink = this.busy ? new Sink(256) : this.sink;
		const was = this.busy;
		this.busy = true;

		try {
			sink.at = 0;
			new Run(r, this.c).emitObj(sink, new Scope(this.c.tree, null));
			return sink.text();
		} finally {
			this.busy = was;
		}
	}
}

export { Schema, Many, plain };
