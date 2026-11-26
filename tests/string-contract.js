import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

test('contract: template cache is per instance, LRU-bounded', () => {
	const a = new rndim(new prng.sfc32({ seed: 1 }), { cache: 2 }), b = new rndim();
	a.string('{udecbw:1}'); a.string('{udecbw:2}'); a.string('{udecbw:3}');
	assert.equal(a._tpl.map.size, 2);
	assert.ok(!a._tpl.map.has('{udecbw:1}'));
	assert.equal(b._tpl.map.size, 0);
	const c = new rndim(undefined, { cache: 0 });
	c.string('{udecbw:1}');
	assert.equal(c._tpl.map.size, 0);
});

test('contract: compiled templates read r.prng at call time', () => {
	const r = new rndim(new prng.sfc32({ seed: 1 }));
	const g = new r.string('{udecbw:-32}');
	r.prng = new prng(() => 7);
	assert.equal(g(), '7');
	assert.equal(r.string('{udecbw:-32}'), '7');
});

test('contract: new r.string(tpl) is not stored in the LRU', () => {
	const r = new rndim();
	new r.string('{udecbw:9}');
	assert.equal(r._tpl.map.size, 0);
});

test('contract: direct calls reuse compiled gens per distinct prefs', () => {
	const r = new rndim(new prng.sfc32({ seed: 1 }), { cache: 8 });
	r.udecbw(10); r.udecbw(10); r.udecbw(11); r.smi({ bits: 32 }); r.smi({ bits: 32 });
	assert.equal(r._gens.map.size, 3);
	r.pick([{}, {}]); //non-primitive list: not cached
	assert.equal(r._gens.map.size, 3);
	//same values with and without the cache
	const a = new rndim(new prng.sfc32({ seed: 2 })), b = new rndim(new prng.sfc32({ seed: 2 }), { cache: 0 });
	assert.deepEqual(Array.from({ length: 50 }, () => a.udecbw(1000)), Array.from({ length: 50 }, () => b.udecbw(1000)));
	//cached gens still read r.prng at call time
	a.prng = new prng(() => 3);
	assert.equal(a.udecbw(-32), 3);
});

test('contract: statics and new on the class', () => {
	assert.match(rndim.string('{uhexbw:-8:pad=2}'), /^[0-9a-f]{2}$/);
	const g = new rndim.string('{udecbw:10}');
	assert.equal(g(3).length, 3);
});
