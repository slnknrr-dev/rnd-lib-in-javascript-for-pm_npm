import test from 'node:test';
import assert from 'node:assert/strict';
import rndez from '../rndez-lib.js';
import { mrzCd } from './_util.js';

const r = new rndez();

//ICAO Doc 9303 specimen
const anna = { issuer: 'UTO', number: 'L898902C3', last: 'Eriksson', first: 'Anna Maria', gender: 'female', birthdate: '740812', expires: '120415' };

test('vector: TD3 specimen', () => {
	assert.deepEqual(r.mrz({ ...anna, optional: 'ZE184226B' }), [
		'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<',
		'L898902C36UTO7408122F1204159ZE184226B<<<<<10',
	]);
});

test('vector: TD2 specimen', () => {
	assert.deepEqual(r.mrz({ ...anna, number: 'D23145890', type: 'I', format: 'td2' }), [
		'I<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<',
		'D231458907UTO7408122F1204159<<<<<<<6',
	]);
});

test('vector: TD1 specimen', () => {
	assert.deepEqual(r.mrz({ ...anna, number: 'D23145890', type: 'I', format: 'td1' }), [
		'I<UTOD231458907<<<<<<<<<<<<<<<',
		'7408122F1204159UTO<<<<<<<<<<<6',
		'ERIKSSON<<ANNA<MARIA<<<<<<<<<<',
	]);
});

test('property: generated passports — TD3 check digits', () => {
	for (const { mrz: [l1, l2] } of r.passport(null, 500)) {
		assert.equal(l1.length, 44);
		assert.equal(l2.length, 44);
		assert.match(l1 + l2, /^[A-Z0-9<]+$/);
		assert.equal(mrzCd(l2.slice(0, 9)), l2[9]);
		assert.equal(mrzCd(l2.slice(13, 19)), l2[19]);
		assert.equal(mrzCd(l2.slice(21, 27)), l2[27]);
		assert.equal(mrzCd(l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43)), l2[43]);
	}
});

test('property: generated ID cards — TD1 check digits, TD2 length', () => {
	for (const { mrz: [a, b, c] } of r.idcard(null, 500)) {
		assert.ok([a, b, c].every(l => l.length == 30));
		assert.equal(mrzCd(a.slice(5, 14)), a[14]);
		assert.equal(mrzCd(b.slice(0, 6)), b[6]);
		assert.equal(mrzCd(b.slice(8, 14)), b[14]);
		assert.equal(mrzCd(a.slice(5, 30) + b.slice(0, 7) + b.slice(8, 15) + b.slice(18, 29)), b[29]);
	}
	assert.ok(r.idcard({ format: 'td2' }, 100).every(d => d.mrz.every(l => l.length == 36)));
});

test('property: Germany D<<, transliteration, join, minors 5 years', () => {
	assert.equal(r.passport('Germany').mrz[0].slice(0, 5), 'P<D<<');
	assert.equal(r.mrz({ last: 'Müller-Lüdenscheidt', first: 'José', issuer: 'FR' })[0].slice(0, 30), 'P<FRAMULLER<LUDENSCHEIDT<<JOSE');
	assert.equal(r.mrz({ format: 'td1', join: '\n' }).split('\n').length, 3);
	assert.equal(r.passport({ mrz: false }).mrz, undefined);

	const plus = (s, y) => { const d = new Date(s); d.setUTCFullYear(d.getUTCFullYear() + y); return new Date(d - 864e5).toISOString().slice(0, 10) };
	assert.ok(r.passport({ birthdate: r.birthdate(8) }, 200).every(x => x.expires == plus(x.issued, 5)));
	assert.throws(() => r.mrz({ number: 'TOOLONG1234' }), RangeError);
});
