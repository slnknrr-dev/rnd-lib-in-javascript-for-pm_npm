import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 'abc' }));
const SEG = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const syms = s => Array.from(SEG.segment(s), x => x.segment);

test('property: every symbol comes from the alphabet', () => {
	for (const abc of ['01', 'ABCDEFGH', 'абвгд', '👍🏽👨‍👩‍👧é', 'xyz']) {
		const set = new Set(syms(abc));
		for (const s of r.uabcbw(abc, 1000, 500)) for (const g of syms(s)) assert.ok(set.has(g), `${abc}: ${g}`);
	}
});

test('property: array alphabets', () => {
	const out = r.uabcbw(['zero', 'one'], -4, 200);
	assert.ok(out.every(s => /^(zero|one)+$/.test(s)));
});

test('property: fixed width with pad for 2^m alphabets', () => {
	for (const s of r.uhexbw(-32, 300).map(x => x.padStart(8, '0'))) assert.equal(s.length, 8);
	for (const s of r.string('{uhexbw:-32:pad=8}|'.repeat(300)).split('|').slice(0, -1)) assert.match(s, /^[0-9a-f]{8}$/);
	for (const s of r.fhexbw(-32, 300)) assert.match(s, /^0\.[0-9a-f]{8}$/);
	for (const s of r.fbinbw(-5, 300)) assert.match(s, /^0\.[01]{5}$/);
});

test('property: signed abc', () => {
	const out = r.ihexbw(-16, 2000);
	assert.ok(out.some(s => s[0] == '-') && out.some(s => s[0] != '-'));
	for (const s of out) {
		const v = s[0] == '-' ? -parseInt(s.slice(1), 16) : parseInt(s, 16);
		assert.ok(v >= -32768 && v < 32768);
	}
});
