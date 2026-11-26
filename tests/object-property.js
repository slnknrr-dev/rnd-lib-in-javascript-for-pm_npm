import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 'object' }));

test('property: references, order independence, hidden keys', () => {
	for (let i = 0; i < 200; ++i) {
		const o = r.object({ full: '{#first} {#last}', first: '{pick:AB}', last: '{pick:CD}', _x: '{udecbw:10}', x2: '{#_x}{#_x}' });
		assert.equal(o.full, `${o.first} ${o.last}`);
		assert.ok(!('_x' in o));
		assert.equal(o.x2.length, 2);
		assert.equal(o.x2[0], o.x2[1]);
	}
});

test('property: single placeholder keeps the raw type', () => {
	const o = r.object({ n: '{udecbw:10}', b: '{bool}', big: '{udec:-64}', s: 'n={udecbw:10}', ref: '{#n}' });
	assert.equal(typeof o.n, 'number');
	assert.equal(typeof o.b, 'boolean');
	assert.equal(typeof o.big, 'bigint');
	assert.equal(typeof o.s, 'string');
	assert.equal(o.ref, o.n);
});

test('property: nested scopes and paths', () => {
	const o = r.object({ id: '{udecbw:1000}', user: { id: '{udecbw:1000}', own: '{#id}', parent: { x: '{#id}' } }, path: '{#user.id}' });
	assert.equal(o.user.own, o.user.id);
	assert.equal(o.path, o.user.id);
	assert.equal(o.user.parent.x, o.user.id);
});

test('property: many, arrays, functions, literals', () => {
	for (let i = 0; i < 100; ++i) {
		const o = r.object({ list: r.many({ v: '{udecbw:10}' }, 1, 3), arr: [1, '{bool}'], f: (get, rr) => rr instanceof rndim && get('lit'), lit: 42 });
		assert.ok(o.list.length >= 1 && o.list.length <= 3);
		assert.equal(o.arr[0], 1);
		assert.equal(o.f, 42);
	}
});

test('property: arguments by reference', () => {
	for (let i = 0; i < 100; ++i) {
		const o = r.object({ n: '{range:1:5}', v: '{udecbw:#n}' });
		assert.ok(o.v < o.n);
	}
});
