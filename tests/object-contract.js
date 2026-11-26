import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

test('contract: schema cache per instance (WeakMap by schema object)', () => {
	const a = new rndim(), b = new rndim();
	const s = { x: '{udecbw:10}' };
	a.object(s);
	a.json(s);
	assert.ok(a._sch.has(s));
	assert.ok(!b._sch.has(s));
});

test('contract: new r.object / new r.json are generators', () => {
	const r = new rndim(new prng.sfc32({ seed: 1 }));
	const go = new r.object({ x: '{udecbw:10}' }), gj = new r.json({ x: '{udecbw:10}' });
	assert.equal(typeof go().x, 'number');
	assert.match(gj(), /^\{"x":\d\}$/);
	assert.equal(gj(4).length, 4);
});

test('contract: object values read r.prng at call time', () => {
	const r = new rndim(new prng.sfc32({ seed: 1 }));
	const g = new r.json({ x: '{udecbw:-32}' });
	r.prng = new prng(() => 5);
	assert.equal(g(), '{"x":5}');
});
