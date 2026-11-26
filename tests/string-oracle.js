import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

//naive renderer: regex + direct method calls on a twin instance, string concatenation
const TPL = /\{\{|\}\}|\{(\w+)((?::[^:{}]*)*)\}/g;
const val = s => s === '' ? undefined : /^-?\d+$/.test(s) ? Number(s) : /^-?0x[0-9a-f]+$/i.test(s) ? Number(s) : s;

const naive = (r, tpl) => tpl.replace(TPL, (m, name, args) => {
	if (!name) return m[0];
	const pos = [];
	let pad = 0, and = null, or = null;
	for (const a of args ? args.slice(1).split(':') : []) {
		if (a.startsWith('pad=')) pad = Number(a.slice(4));
		else if (a[0] == '&') and = Number(a.slice(1));
		else if (a[0] == '|') or = Number(a.slice(1));
		else pos.push(val(a));
	}
	let v = r[name](...pos);
	if (and != null) v = (v & and) >>> 0;
	if (or != null) v = (v | or) >>> 0;
	let s = String(v);
	if (s.length < pad) s = s[0] == '-' ? '-' + s.slice(1).padStart(pad - 1, '0') : s.padStart(pad, '0');
	return s;
});

const TEMPLATES = [
	'{udecbw:10}',
	'plain text',
	'{{literal}} {udecbw:-4}',
	'{udecbw:-8:pad=3}.{udecbw:-8:pad=3}.{udecbw:-8}.{udecbw:-8}',
	'{udecbw:-8:&0xfc:|0x02}-{udecbw:-8}',
	'{idecbw:1000:pad=5}|{idecbw:7}',
	'{udecsafe:103823} {udecsafe:-53}',
	'{pick:abc}{pick:xyz}{bool}',
	'{range:-5:5:pad=3}',
];

test('oracle: compiled .string equals naive concatenation on the same seed', () => {
	for (const tpl of TEMPLATES) {
		const a = new rndim(new prng.sfc32({ seed: tpl })), b = new rndim(new prng.sfc32({ seed: tpl }));
		for (let i = 0; i < 300; ++i) assert.equal(a.string(tpl), naive(b, tpl), tpl);
	}
});

test('oracle: new r.string(tpl) generator equals r.string(tpl)', () => {
	for (const tpl of TEMPLATES) {
		const a = new rndim(new prng.sfc32({ seed: 1 })), b = new rndim(new prng.sfc32({ seed: 1 }));
		const g = new a.string(tpl);
		assert.deepEqual(g(50), b.string(tpl, 50), tpl);
	}
});
