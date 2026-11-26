import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';
import { Template } from '../lib/index.js';
import { COMP } from '../rndim-lib.js';

const r = new rndim(new prng.sfc32({ seed: 'string' }));

test('property: length never exceeds the precomputed width', () => {
	for (const tpl of ['{udecbw:-8}', '{idec:-100:pad=3}', '{uabcbw:é👨‍👩‍👧:-6}', 'x{uhexsafe:-53}y', '{smi}', '{pick:абв}{bool}']) {
		const t = new Template(tpl, rndim[COMP], r);
		assert.ok(Number.isFinite(t.width), tpl);
		for (let i = 0; i < 500; ++i) assert.ok(t.render(r, null).length <= t.width, tpl);
	}
});

test('property: fixed templates keep literals in place', () => {
	const t = new Template('{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}', rndim[COMP], r);
	assert.ok(t.fixed);
	for (let i = 0; i < 500; ++i) assert.match(t.render(r, null), /^[0-9a-f]{2}:[0-9a-f]{2}:[0-9a-f]{2}$/);
});

test('property: braces, numbers in arguments', () => {
	assert.equal(r.string('{{}}'), '{}');
	assert.match(r.string('{udecbw:0x10}'), /^\d+$/);
	assert.match(r.string('{udecbw:0b101}'), /^[0-4]$/);
	assert.match(r.string('{udec:12345678901234567890n}'), /^\d+$/);
	assert.equal(r.string(''), '');
	assert.equal(r.string('абв'), 'абв');
});

test('property: long outputs (TextDecoder path)', () => {
	const s = r.string('{uhexbw:-32:pad=8}'.repeat(500));
	assert.equal(s.length, 4000);
	assert.match(s, /^[0-9a-f]+$/);
});
