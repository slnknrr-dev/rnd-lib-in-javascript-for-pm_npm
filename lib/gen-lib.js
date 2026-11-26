//-------------------
// gen composition: literals, sequences, choice, templates, computed (check) slots
//-------------------
// every helper returns a gen { run, write, width, fixed, safe } of @slnknrr/rnd-im

import { gen, Sink, codesOf, limit, drawU, pickGen, Template, COMP } from '@slnknrr/rnd-im/lib';

const UNSAFE = /["\\\u0000-\u001f]/;

//text run() for gens defined by write(): private sink, fresh one on re-entry
const textRun = g => {
	const s = new Sink(Number.isFinite(g.width) ? g.width : 64);
	let busy = false;

	return (r, ctx) => {
		if (busy) { const t = new Sink(64); g.write(t, r, ctx); return t.text() }
		busy = true;
		try { s.at = 0; g.write(s, r, ctx); return s.text() } finally { busy = false }
	};
};

const _gen = o => {
	const g = gen(null, o);
	g.run = textRun(g);
	return g;
};

//literal text
const lit = s => {
	const u = codesOf(s);
	return _gen({ width: u.length, fixed: true, safe: !UNSAFE.test(s), write: sink => sink.codes(u) });
};

const _g = x => typeof x == 'string' ? lit(x) : x;

//concatenation of gens / strings
const seq = (...items) => {
	const gs = items.flat().map(_g).filter(g => !(g.fixed && g.width == 0));
	if (gs.length == 1) return gs[0];

	return _gen({
		width: gs.reduce((w, g) => w + g.width, 0),
		fixed: gs.every(g => g.fixed),
		safe: gs.every(g => g.safe),
		write(sink, r, ctx) { for (let i = 0; i < gs.length; ++i) gs[i].write(sink, r, ctx) },
	});
};

//g repeated n times
const rep = (g, n) => seq(Array.from({ length: n }, () => g));

//n symbols of an alphabet
const chars = (abc, n) => n > 0 ? rep(pickGen(abc), n) : lit('');

//uniform choice between gens (one draw for the index)
const oneOf = gens => {
	gens = gens.map(_g);
	if (gens.length == 0) throw new RangeError('oneOf: empty list');
	if (gens.length == 1) return gens[0];

	const L = limit(gens.length, 'safe', 'oneOf');
	const pick = r => gens[drawU(r._p, L.N, L.b, L.pow)];
	const w = Math.max(...gens.map(g => g.width));

	return {
		run: (r, ctx) => pick(r).run(r, ctx),
		write: (sink, r, ctx) => pick(r).write(sink, r, ctx),
		width: w,
		fixed: gens.every(g => g.fixed && g.width == w),
		safe: gens.every(g => g.safe),
	};
};

//template of an instance -> gen
const tpl = (self, src) => {
	const t = new Template(src, self.constructor[COMP], self);
	return {
		run: (r, ctx) => t.render(r, ctx),
		write: (sink, r, ctx) => t.write(sink, r, ctx),
		width: t.width,
		fixed: t.fixed,
		safe: t.safe,
	};
};

//invalid mode (negative tests): on while a generator made with { invalid: true } runs (run / write);
//every check part written meanwhile comes out wrong, the rest of the value stays well-formed
let INVALID = false;

const invalidMode = (on, f) => {
	const was = INVALID;
	INVALID = !!on;
	try { return f() } finally { INVALID = was }
};

const isInvalid = () => INVALID;

//wrong check part: every char replaced by another of its class (digit -> next digit, 'X' -> '0', letter -> next letter)
const corrupt = s => [...s].map(c =>
	/\d/.test(c) ? String((+c + 1) % 10) : c == 'X' ? '0' : /[A-Z]/.test(c) ? String.fromCharCode((c.charCodeAt(0) - 64) % 26 + 65) : c).join('');

//body, then computed tail: tail(buf, from, to) -> string of the check part
//at: position (from the body start) to overwrite instead of appending
const checked = (body, tail, { width = 1, at = null } = {}) => {
	return _gen({
	width: body.width + (at == null ? width : 0),
	fixed: body.fixed,
	safe: body.safe,
	write(sink, r, ctx) {
		const from = sink.at;
		body.write(sink, r, ctx);
		let c = tail(sink.buf, from, sink.at);
		if (INVALID) c = corrupt(c);
		if (at == null) sink.str(c);
		else for (let i = 0; i < c.length; ++i) sink.buf[from + at + i] = c.charCodeAt(i);
	},
	});
};

//text -> text (post-processing; width: new max)
const map = (g, f, width = Infinity) => _gen({
	width, safe: false,
	write(sink, r, ctx) { sink.str(f(g.run(r, ctx), r)) },
});

//arbitrary value: run(r, ctx); text written with String()
const value = (run, width = Infinity) => gen(run, { width });

export { lit, seq, rep, chars, oneOf, tpl, checked, map, value, textRun, invalidMode, isInvalid, corrupt };
