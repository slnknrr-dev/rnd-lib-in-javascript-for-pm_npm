import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

//invariant: JSON.stringify(r1.object(s)) === r2.json(s) for equal seeds
const twin = seed => [new rndim(new prng.sfc32({ seed })), new rndim(new prng.sfc32({ seed }))];
const m = new rndim();

const SCHEMAS = {
	flat: { id: '{udecbw:100000}', hex: '{uhexbw:-32:pad=8}', ok: '{bool}', n: 5, s: 'lit', nul: null },
	refs: { g: '{pick:mf}', name: '{#g}-{udecbw:100}', _hidden: '{udecbw:9}', shown: 'h{#_hidden}', raw: '{#_hidden}' },
	nested: { a: { b: { c: '{udecbw:10}', d: '{#c}' }, e: '{#b.c}' }, top: '{udecbw:3}' },
	arrays: { list: ['{udecbw:5}', 1, { x: '{bool}' }, ['{uhexbw:-4}']], many: m.many({ v: '{smi}', w: m.many('{pick:ab}', 0, 3) }, 0, 4) },
	escaping: { q: 'say "{udecbw:10}"', bs: 'a\\b{udecbw:10}', nl: 'line\n{udecbw:10}', uni: 'абв {uabcbw:"\\x:-4}', emoji: '{uabcbw:👍🏽é:-5}' },
	fns: { a: '{udecbw:100}', b: get => get('a') * 2, u: () => undefined, f: () => () => 1, arr: () => [undefined, 1], date: () => new Date(0) },
	big: { b: '{udecbw:10}', k: '{uhex:-100}' },
	keys: { 2: '{udecbw:10}', b: '{udecbw:10}', 1: '{udecbw:10}', 'with "quote"': '{udecbw:10}', 'é': 1 },
	single: { n: '{udecbw:10}', i: '{idecsafe:1000}', f: '{fdecbw:-8}', s: '{smi}' },
};

for (const [name, schema] of Object.entries(SCHEMAS))
	test(`oracle: json == JSON.stringify(object) — ${name}`, () => {
		const [a, b] = twin(name);
		for (let i = 0; i < 200; ++i) assert.equal(b.json(schema), JSON.stringify(a.object(schema)), name);
	});

test('oracle: BigInt values throw in both', () => {
	const [a, b] = twin('bigint');
	const s = { v: '{udec:-64}' };
	assert.throws(() => JSON.stringify(a.object(s)), TypeError);
	assert.throws(() => b.json(s), TypeError);
});

test('oracle: new r.json(s) generator', () => {
	const [a, b] = twin('gen');
	const g = new b.json(SCHEMAS.refs);
	assert.deepEqual(g(20), a.object(SCHEMAS.refs, 20).map(x => JSON.stringify(x)));
});
