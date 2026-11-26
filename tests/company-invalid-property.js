import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';
import { inn10, ogrn, accountKey, snils, s10, records, ruRegions } from '../lib/index.js';
import { luhnOk, gtinOk, mod97, mrzCd } from './_util.js';

const r = new rndez(new prng.sfc32({ seed: 'company' }), { now: '2026-11-12T12:00:00Z' });
const N = 300;

test('property: company ru — linked registration data', () => {
	for (const c of r.company('ru', N)) {
		const reg = records(ruRegions).find(x => x.code == c.address.region);
		const base = reg.plates.split(',')[0].trim().slice(-2);
		assert.match(c.name, /^(ООО|АО|ПАО) «[А-ЯЁ][а-яё]+»$/);
		assert.ok(c.fullName.endsWith(c.name.slice(c.legalForm.length + 1)));
		assert.ok(c.inn.length == 10 && inn10.of(c.inn.slice(0, 9)) == c.inn[9] && c.inn.startsWith(base));
		assert.ok(c.kpp.startsWith(base) && /^\d{4}01\d{3}$/.test(c.kpp));
		assert.ok(c.ogrn.length == 13 && ogrn.of(c.ogrn.slice(0, 12)) == c.ogrn[12] && c.ogrn.slice(3, 5) == base);
		assert.match(c.okved.code, /^\d{2}\.\d{2}$/);
		assert.ok(reg.capital == c.address.city || reg.cities.includes(c.address.city));
		assert.equal(c.bank.bik.slice(2, 4), reg.okato);
		assert.ok(c.bank.account.startsWith('40702810') && accountKey(c.bank.bik.slice(6), c.bank.account) == c.bank.account[8]);
		assert.ok(c.bank.corrAccount.endsWith(c.bank.bik.slice(6)));
		assert.match(c.email, /^info@[a-z]+\.example$/);
		assert.ok(c.director.lastName && c.director.patronymic);
	}
	assert.ok(r.company({ locale: 'ru', region: 'RU-TA' }, 20).every(c => c.address.region == 'RU-TA' && c.inn.startsWith('16')));
});

test('property: company ka / en', () => {
	for (const c of r.company('ka', N)) {
		assert.match(c.name, /^(შპს|სს) „[A-Za-z]+“$/);
		assert.match(c.identificationCode, /^\d{9}$/);
		assert.ok(c.iban.startsWith('GE') && mod97(c.iban.slice(4) + c.iban.slice(0, 4)) == 1);
		assert.match(c.address.region, /^GE-/);
	}
	for (const c of r.company(null, N)) {
		assert.ok(c.name.endsWith(c.legalForm));
		assert.match(c.email, /@[a-z0-9]+\.example\.com$/);
		if (c.country == 'United States') assert.match(c.ein, /^\d{2}-\d{7}$/);
	}
	assert.ok(r.company({ country: 'DE' }, 20).every(c => c.country == 'Germany' && c.phone.startsWith('+49 ')));
});

test('property: invalid mode — same format, wrong check digits', () => {
	assert.ok(r.cardNumber({ network: 'visa', invalid: true }, N).every(s => /^4\d{15}$/.test(s) && !luhnOk(s)));
	assert.ok(r.isbn({ invalid: true }, N).every(s => s.length == 13 && !gtinOk(s)));
	assert.ok(r.iban({ country: 'DE', invalid: true }, N).every(s => /^DE\d{20}$/.test(s) && mod97(s.slice(4) + s.slice(0, 4)) != 1));
	assert.ok(r.snils({ invalid: true }, N).every(s => /^\d{3}-\d{3}-\d{3} \d{2}$/.test(s) && snils.of(s.replace(/\D/g, '').slice(0, 9)) != s.slice(-2)));
	assert.ok(r.inn({ type: 'company', invalid: true }, N).every(s => inn10.of(s.slice(0, 9)) != s[9]));
	assert.ok(r.s10({ invalid: true }, N).every(s => /^[A-Z]{2}\d{9}[A-Z]{2}$/.test(s) && s10.of(s.slice(2, 10)) != s[10]));
	assert.ok(r.account({ invalid: true }, N).every(a => a.length == 20));
	for (const m of r.mrz({ invalid: true }, N)) {
		const l2 = m[1];
		assert.equal(l2.length, 44);
		assert.equal(mrzCd(l2.slice(0, 9)), l2[9]); //field checks intact
		assert.notEqual(mrzCd(l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43)), l2[43]); //composite wrong
	}
	assert.ok(r.company({ locale: 'ru', invalid: true }, 50).every(c => inn10.of(c.inn.slice(0, 9)) != c.inn[9]));
	//the flag does not leak: later valid calls are valid
	assert.ok(r.cardNumber('visa', N).every(luhnOk));
	assert.ok(r.isbn(null, N).every(gtinOk));
});
