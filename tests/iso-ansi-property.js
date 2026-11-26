import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';
import { mod97, luhnOk, gtinOk, digits } from './_util.js';

const r = new rndez(new prng.sfc32({ seed: 'iso' }));
const N = 500;

test('vector: iso8601 week / ordinal edge dates', () => {
	const at = (format, d) => r.iso8601({ format, from: d, to: d });
	assert.equal(at('week', '2026-01-01'), '2026-W01-4');
	assert.equal(at('week', '2027-01-01'), '2026-W53-5');
	assert.equal(at('week', '2024-12-30'), '2025-W01-1');
	assert.equal(at('ordinal', '2024-12-31'), '2024-366');
	assert.equal(at('date', '2026-02-03'), '2026-02-03');
	assert.ok(r.iso8601({ format: 'duration' }, N).every(s => /^P(?!$)(\d+Y)?(\d+M)?(\d+D)?(T(?=\d)(\d+H)?(\d+M)?(\d+S)?)?$/.test(s)));
	assert.ok(r.iso8601({ format: 'datetime' }, N).every(s => !isNaN(Date.parse(s))));
});

test('vector: iso7064 mod 11-2 (ORCID) through the generator', () => {
	assert.ok(r.iso7064(null, N).every(s => mod97(s) == 1));
	assert.equal(new rndez(digits('000000021825009')).iso7064({ algo: 'mod11-2', length: 15 }), '0000000218250097');
});

test('property: IBAN / LEI / BIC / ISIN', () => {
	assert.ok(r.iban(null, N).every(s => mod97(s.slice(4) + s.slice(0, 4)) == 1));
	assert.ok(r.iban({ country: ['DE', 'GB', 'FR'] }, N).every(s => /^(DE|GB|FR)\d{2}/.test(s)));
	assert.match(r.iban({ country: 'DE', print: true }), /^DE\d{2}( \d{4}){4} \d{2}$/);
	assert.ok(r.lei(null, N).every(s => /^[A-Z0-9]{4}00[A-Z0-9]{12}\d{2}$/.test(s) && mod97(s) == 1));
	assert.ok(r.bic(null, N).every(s => /^[A-Z]{6}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(s)));
	assert.ok(r.bic({ branch: true }, N).every(s => s.length == 11));
	assert.ok(r.bic({ branch: false, country: 'DE' }, N).every(s => s.length == 8 && s.slice(4, 6) == 'DE'));
	assert.ok(r.isin(null, N).every(s => luhnOk([...s].map(c => parseInt(c, 36)).join(''))));
});

test('property: ISO 6346 / ISBN / EAN / VIN', () => {
	const v = {}; let x = 10;
	for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') { if (x % 11 == 0) x++; v[c] = x++ }
	const c6346 = s => [...s].reduce((a, c, i) => a + (v[c] ?? +c) * 2 ** i, 0) % 11 % 10;
	assert.ok(r.iso6346(null, N).every(s => c6346(s.slice(0, 10)) == +s[10]));
	assert.match(r.iso6346({ category: 'J', print: true }), /^[A-Z]{3}J \d{6} \d$/);

	assert.ok(r.isbn(null, N).every(s => s.length == 13 && gtinOk(s)));
	assert.ok(r.isbn({ format: 10 }, N).every(s => [...s].reduce((a, c, i) => a + (c == 'X' ? 10 : +c) * (10 - i), 0) % 11 == 0));
	assert.ok(r.ean(null, N).every(gtinOk));
	assert.ok(r.ean({ length: 8 }, N).every(s => s.length == 8 && gtinOk(s)));

	const W = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
	const T = Object.fromEntries('A1B2C3D4E5F6G7H8J1K2L3M4N5P7R9S2T3U4V5W6X7Y8Z9'.match(/../g).map(([c, n]) => [c, +n]));
	const vinOk = s => { const m = [...s].reduce((a, c, i) => a + (T[c] ?? +c) * W[i], 0) % 11; return s[8] == (m == 10 ? 'X' : String(m)) && !/[IOQ]/.test(s) };
	assert.ok(vinOk('1M8GDM9AXKP042788'));
	assert.ok(r.vin(null, N).every(s => s.length == 17 && vinOk(s)));
	assert.ok(r.vin({ check: false }, N).every(s => s.length == 17 && !/[IOQ]/.test(s)));
});

test('property: iso6709 coordinates', () => {
	assert.ok(r.iso6709(null, N).every(s => /^[+-]\d{2}\.\d{4}[+-]\d{3}\.\d{4}\/$/.test(s)));
	assert.ok(r.iso6709({ format: 'decimal' }, N).every(s => { const [a, b] = s.split(',').map(Number); return Math.abs(a) <= 90 && Math.abs(b) <= 180 }));
});

test('property: ANSI X3.4, X3.64 SGR, INCITS 38, ABA', () => {
	assert.match(r.ascii(), /^[A-Za-z0-9]{16}$/);
	assert.match(r.ansix34({ classes: ['upper', 'digit'], length: 8 }), /^[A-Z0-9]{8}$/);
	assert.ok(r.ansix34({ classes: 'punct', length: 20 }, 50).every(s => /^[!-/:-@[-`{-~]{20}$/.test(s)));
	assert.match(r.ansix364(), /^\x1b\[(3[0-7]|9[0-7])m$/);
	assert.match(r.ecma48({ mode: 'rgb', style: true, text: 'hi' }), /^\x1b\[\d;38;2;\d+;\d+;\d+mhi\x1b\[0m$/);
	assert.match(r.ansix364({ mode: 256, bg: true }), /^\x1b\[48;5;\d+m$/);
	assert.match(r.state(), /^[A-Z]{2}$/);
	assert.ok(r.state({ format: 'numeric', dc: false }, N).every(s => /^\d{2}$/.test(s) && s != '11'));
	assert.ok(r.state({ territories: true }, 3000).includes('PR'));
	const abaOk = s => { const d = [...s].map(Number); return (3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + d[2] + d[5] + d[8]) % 10 == 0 };
	assert.ok(abaOk('011000015'));
	assert.ok(r.aba(null, N).every(abaOk));
});
