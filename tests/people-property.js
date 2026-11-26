import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';
import { luhnOk, ageAt } from './_util.js';

const NOW = '2026-11-12T12:00:00Z';
const now = Date.parse(NOW);
const r = new rndez(new prng.sfc32({ seed: 7 }), { now: NOW });
const P = r.person(null, 300);

test('property: user schema with # references', () => {
	for (let i = 0; i < 100; ++i) {
		const o = r.object({
			gender: '{gender}',
			firstName: '{name:#gender}',
			lastName: '{family:#gender}',
			age: '{age}',
			country: '{country:europe}',
			city: '{city:#country}',
			education: '{education:#age}',
		});
		assert.ok(['male', 'female'].includes(o.gender));
		assert.equal(typeof o.age, 'number');
		assert.ok(r.city(o.country, 200).includes(o.city));
	}
});

test('property: person — linked fields are consistent', () => {
	for (const p of P) {
		assert.equal(ageAt(p.birthdate, now), p.age);
		assert.equal(p.fullName, `${p.firstName} ${p.lastName}`);
		assert.ok(p.email.startsWith(`${p.firstName}.${p.lastName}`.toLowerCase()));
		assert.ok(p.phone.startsWith('+'));

		const reg = Date.parse(p.registered);
		const min = new Date(p.birthdate); min.setUTCFullYear(min.getUTCFullYear() + 13);
		assert.ok(reg >= min.getTime() && reg <= now);
		assert.ok(Date.parse(p.lastLogin) >= reg && Date.parse(p.lastLogin) <= now);

		assert.equal(p.passport.surname, p.lastName);
		assert.equal(p.passport.givenNames, p.firstName);
		assert.equal(p.passport.birthdate, p.birthdate);
		assert.ok(p.passport.issued >= p.birthdate && Date.parse(p.passport.expires) >= now - 864e5);

		assert.ok(luhnOk(p.card.number));
		assert.equal(p.card.holder, p.fullName.toUpperCase());
	}
	assert.ok(r.person({ region: 'asia', age: 30 }, 50).every(p => p.age == 30 && ['Japan', 'India', 'China', 'South Korea', 'Singapore', 'Georgia'].includes(p.address.country)));
});

test('property: age / birthdate / education', () => {
	assert.ok(r.age('senior', 200).every(a => a >= 65 && a <= 95));
	assert.ok(r.age({ min: 30, max: 31 }, 200).every(a => a == 30 || a == 31));
	assert.equal(r.age('2000-11-13'), 25);
	assert.equal(r.age(40), 40);
	assert.ok(r.birthdate(40, 200).every(b => ageAt(b, now) == 40));
	assert.equal(r.education(3), 'none');
	assert.equal(r.education(8), 'primary');
	assert.ok(r.education(19, 200).every(e => ['secondary', 'vocational'].includes(e)));
});

test('property: names by gender, geo', () => {
	const male = new Set(r.name('male', 2000)), female = new Set(r.name('female', 2000));
	assert.ok(male.has('James') && !male.has('Mary'));
	assert.ok(female.has('Mary') && !female.has('James'));
	assert.ok(r.country('asia', 200).every(c => ['Japan', 'India', 'China', 'South Korea', 'Singapore', 'Georgia'].includes(c)));
	assert.match(r.country({ format: 'alpha3' }), /^[A-Z]{3}$/);
	assert.match(r.postcode('GB'), /^[A-Z]{2}\d{2} \d[A-Z]{2}$/);
	assert.match(r.phone('United States'), /^\+1 [2-9]\d{2}-555-01\d{2}$/);
	assert.match(r.street(), /^\d+ [A-Z][a-z]+ [A-Z][a-z]+$/);
	assert.match(r.username({ first: 'Ann', last: 'Lee' }), /^ann_lee\d*$/);
});

test('property: cards — networks, lengths, cvv, expiry', () => {
	for (const c of r.card(null, 1000)) {
		assert.ok(luhnOk(c.number));
		assert.equal(c.number.length, c.network == 'amex' ? 15 : 16);
		assert.equal(c.cvv.length, c.network == 'amex' ? 4 : 3);
		const [m, y] = c.expiry.split('/').map(Number);
		assert.ok(Date.UTC(2000 + y, m, 0) >= now - 31 * 864e5);
	}
	assert.match(r.cardNumber('visa'), /^4\d{15}$/);
	assert.ok(r.cardNumber('mastercard', 500).every(s => /^(5[1-5]|2(22[1-9]|2[3-9]\d|[3-6]\d\d|7[01]\d|720))/.test(s)));
});
