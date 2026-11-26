import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';
import { s10 } from '../lib/index.js';
import { luhnOk } from './_util.js';

const r = new rndez(new prng.sfc32({ seed: 'telecom' }));
const N = 500;

//independent S10 check
const s10Ok = s => {
	const sum = [...s.slice(2, 10)].reduce((a, d, i) => a + d * [8, 6, 4, 2, 3, 5, 9, 7][i], 0);
	const c = 11 - sum % 11;
	return +s[10] == (c == 10 ? 0 : c == 11 ? 5 : c);
};

test('vector: UPU S10 RA123456785RU', () => {
	assert.equal(s10.of('12345678'), '5');
	assert.ok(s10Ok('RA123456785RU'));
});

test('property: IMEI, ICCID, IMSI, S10', () => {
	assert.ok(r.imei(null, N).every(s => /^35\d{13}$/.test(s) && luhnOk(s)));
	assert.ok(r.iccid(null, N).every(s => /^89\d{17}$/.test(s) && luhnOk(s)));
	assert.ok(r.iccid('RU', N).every(s => s.startsWith('897') && luhnOk(s)));
	assert.ok(r.iccid('GE', N).every(s => s.startsWith('89995')));
	assert.ok(r.imsi('RU', N).every(s => /^250\d{12}$/.test(s)));
	assert.ok(r.imsi('GE', N).every(s => /^282\d{12}$/.test(s)));
	assert.ok(r.imsi(null, N).every(s => /^\d{15}$/.test(s)));
	assert.ok(r.s10(null, N).every(s => /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(s) && s10Ok(s)));
	assert.ok(r.s10({ country: 'RU', service: 'EA' }, N).every(s => /^EA\d{9}RU$/.test(s)));
});

test('error: telecom prefs and locale codes', () => {
	assert.throws(() => r.s10({ service: 'R1' }), RangeError);
	assert.throws(() => r.imsi('Atlantis'), RangeError);
	assert.throws(() => r.name({ locale: 'ge' }), /Georgian is 'ka'/);
});
