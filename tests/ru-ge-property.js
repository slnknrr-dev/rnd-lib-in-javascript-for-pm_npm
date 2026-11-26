import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';
import { rows, records, ruRegions, geRegions, iso3166, snils, inn12, inn10, ogrn, ogrnip, accountKey } from '../lib/index.js';
import { ageAt, mrzCd, luhnOk } from './_util.js';

const NOW = '2026-11-12T12:00:00Z';
const now = Date.parse(NOW);
const r = new rndez(new prng.sfc32({ seed: 'ru-ge' }), { now: NOW });
const N = 500;
const CYR = /^[А-ЯЁа-яё -]+$/u, GEO = /^[ა-ჿ -]+$/u;

test('vector: ISO 3166-2 lists (RU 83, GE 12)', () => {
	const ru = rows(ruRegions), ge = rows(geRegions);
	assert.equal(ru.length, 83);
	assert.equal(new Set(ru.map(x => x[0])).size, 83);
	assert.ok(ru.every(x => /^RU-[A-Z]{2,3}$/.test(x[0]) && /^\d{2}$/.test(x[3])));
	assert.equal(ge.length, 12);
	assert.ok(ge.every(x => /^GE-[A-Z]{2}$/.test(x[0])));
	const codes = new Set(rows(iso3166).map(x => x[0]));
	assert.ok(codes.has('RU') && codes.has('GE'));
	//every plate code is unique across regions
	const plates = records(ruRegions).flatMap(x => x.plates.split(',').map(s => s.trim()));
	assert.equal(new Set(plates).size, plates.length);
});

test('property: names, surnames, patronymics', () => {
	assert.ok(r.name({ locale: 'ru' }, N).every(s => CYR.test(s)));
	assert.ok(r.name({ locale: 'ka' }, N).every(s => GEO.test(s)));
	assert.ok(r.name({ locale: 'ru', script: 'latin' }, N).every(s => /^[A-Z][a-z]+$/.test(s)));
	assert.ok(r.name({ locale: 'ka', script: 'latin' }, N).every(s => /^[A-Z][a-z]+$/.test(s)));
	const fem = r.family({ locale: 'ru', gender: 'female' }, 2000);
	assert.ok(fem.includes('Иванова') && fem.includes('Достоевская') && fem.includes('Толстая') && fem.includes('Черных'));
	assert.ok(!fem.includes('Иванов'));
	assert.ok(r.family({ locale: 'ru', gender: 'male' }, 2000).includes('Иванов'));
	assert.equal(r.patronymic({ gender: 'female', father: 'Илья' }), 'Ильинична');
	assert.equal(r.patronymic({ father: 'Сергей' }), 'Сергеевич');
	assert.equal(r.patronymic({ father: 'Олег' }), 'Олегович');
	assert.ok(r.patronymic('female', N).every(s => /(вна|чна)$/.test(s)));
	assert.ok(r.patronymic('male', N).every(s => /(вич|ич)$/.test(s)));
});

test('property: regions, cities by region, plates, phones', () => {
	assert.ok(r.region('RU', N).every(c => /^RU-/.test(c)));
	assert.ok(r.region({ country: 'GE', format: 'name' }, N).every(s => GEO.test(s.replace(/-/g, ''))));
	assert.ok(r.city({ country: 'RU', region: 'RU-TA' }, N).every(c => ['Казань', 'Набережные Челны'].includes(c)));
	assert.ok(r.city({ country: 'GE', region: 'TB' }, 10).every(c => c == 'თბილისი'));
	assert.ok(r.plate('RU', N).every(s => /^[АВЕКМНОРСТУХ]\d{3}[АВЕКМНОРСТУХ]{2} \d{2,3}$/.test(s) && !/000/.test(s.slice(1, 4))));
	assert.ok(r.plate({ country: 'RU', region: 'MOW' }, N).every(s => ['77', '97', '99', '177', '197', '199', '777', '797', '799', '977'].includes(s.split(' ')[1])));
	assert.ok(r.plate('GE', N).every(s => /^[A-Z]{2}-\d{3}-[A-Z]{2}$/.test(s)));
	assert.ok(r.phone('RU', N).every(s => /^\+7 9\d{2} \d{3}-\d{2}-\d{2}$/.test(s)));
	assert.ok(r.phone('GE', N).every(s => /^\+995 5\d{2} \d{2} \d{2} \d{2}$/.test(s)));
	assert.ok(r.postcode('RU', N).every(s => /^\d{6}$/.test(s)));
});

test('property: Russian identifiers with check digits', () => {
	assert.ok(r.snils(null, N).every(s => /^\d{3}-\d{3}-\d{3} \d{2}$/.test(s) && snils.of(s.replace(/\D/g, '').slice(0, 9)) == s.slice(-2)));
	assert.ok(r.inn(null, N).every(s => s.length == 12 && inn12.of(s.slice(0, 10)) == s.slice(10)));
	assert.ok(r.inn('company', N).every(s => s.length == 10 && inn10.of(s.slice(0, 9)) == s[9]));
	assert.ok(r.inn({ region: 'MOW' }, N).every(s => s.startsWith('77')));
	assert.ok(r.ogrn(null, N).every(s => s.length == 13 && /^[15]/.test(s) && ogrn.of(s.slice(0, 12)) == s[12]));
	assert.ok(r.ogrn('ip', N).every(s => s.length == 15 && s[0] == '3' && ogrnip.of(s.slice(0, 14)) == s[14]));
	assert.ok(r.kpp(null, N).every(s => /^\d{4}01\d{3}$/.test(s)));
	assert.ok(r.bik(null, N).every(s => /^04\d{7}$/.test(s) && +s.slice(6) >= 50));
	for (let i = 0; i < N; ++i) {
		const bik = r.bik(), acc = r.account(bik), corr = r.corrAccount(bik);
		assert.equal(acc.length, 20);
		assert.equal(accountKey(bik.slice(6), acc), acc[8]);
		assert.equal(accountKey('0' + bik.slice(4, 6), corr), corr[8]);
		assert.ok(corr.startsWith('30101810') && corr.endsWith(bik.slice(6)));
	}
	assert.equal(r.corrAccount('044525225'), '30101810400000000225');
	assert.ok(r.cardNumber('mir', N).every(s => /^220[0-4]\d{12}$/.test(s) && luhnOk(s)));
	assert.ok(r.oms(null, N).every(s => /^\d{16}$/.test(s)));
	assert.ok(r.driverLicense(null, N).every(s => /^\d{2} \d{2} \d{6}$/.test(s)));
	assert.ok(r.sts(null, N).every(s => /^\d{2} [АВЕКМНОРСТУХ]{2} \d{6}$/.test(s)));
});

test('property: internal passport — age rules, series, division, PNRUS', () => {
	for (const p of r.ruPassport(null, N)) {
		const age = ageAt(p.birthdate, now), at = ageAt(p.birthdate, p.issued);
		const reg = records(ruRegions).find(x => x.code == p.region);
		assert.ok(age >= 14);
		assert.ok(at >= (age >= 45 ? 45 : age >= 20 ? 20 : 14), `${p.birthdate} ${p.issued}`);
		assert.ok(p.issued <= NOW.slice(0, 10));
		assert.equal(p.series, reg.okato + p.issued.slice(2, 4));
		assert.match(p.division, /^\d{3}-\d{3}$/);
		assert.equal(p.division.slice(0, 2), reg.plates.split(',')[0].trim().slice(-2));
		const [l1, l2] = p.mrz;
		assert.ok(l1.startsWith('PNRUS') && l1.length == 44 && l2.length == 44);
		assert.match(l1 + l2, /^[A-Z0-9<]+$/);
		assert.equal(l2[9], mrzCd(l2.slice(0, 9)));
		assert.equal(l2[42], mrzCd(l2.slice(28, 42)));
		assert.equal(l2[43], mrzCd(l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43)));
	}
	assert.throws(() => r.ruPassport({ birthdate: '2020-01-01' }), RangeError);
});

test('property: foreign passports RU / GE transliterate native names', () => {
	for (const p of r.passport('RU', 200)) {
		assert.ok(CYR.test(p.surname));
		assert.match(p.mrz[0], /^P<RUS[A-Z<]+$/);
	}
	for (const p of r.passport('GE', 200)) {
		assert.ok(GEO.test(p.surname));
		assert.match(p.mrz[0], /^P<GEO[A-Z<]+$/);
	}
	for (const d of r.geIdcard(null, 200)) {
		assert.match(d.personalNumber, /^\d{11}$/);
		assert.equal(d.mrz[0].slice(15, 26), d.personalNumber);
		assert.ok(d.mrz.every(l => l.length == 30));
	}
});

test('property: person ru / ge — linked fields', () => {
	for (const p of r.person({ locale: 'ru' }, 200)) {
		assert.equal(p.fullName, `${p.lastName} ${p.firstName} ${p.patronymic}`);
		assert.equal(ageAt(p.birthdate, now), p.age);
		assert.equal(p.passport.region, p.address.region);
		assert.equal(p.passport.surname, p.lastName);
		assert.equal(p.passport.patronymic, p.patronymic);
		assert.ok(p.inn.startsWith(p.passport.division.slice(0, 2)));
		const reg = records(ruRegions).find(x => x.code == p.address.region);
		assert.ok(reg.plates.split(',').map(s => s.trim()).includes(p.plate.split(' ')[1]));
		assert.equal(p.card.network, 'mir');
		if (p.gender == 'female') assert.match(p.patronymic, /на$/);
	}
	for (const p of r.person({ locale: 'ka' }, 200)) {
		assert.ok(GEO.test(p.firstName) && GEO.test(p.lastName));
		assert.equal(p.idcard.surname, p.lastName);
		assert.match(p.phone, /^\+995 /);
	}
	assert.ok(r.person({ locale: 'ru', region: 'MOW' }, 20).every(p => p.address.city == 'Москва'));
});

test('vector: OUI dataset from the IEEE registry (16 vendors)', async () => {
	const { oui } = await import('../lib/index.js');
	const list = rows(oui);
	assert.equal(new Set(list.map(x => x[0])).size, 16);
	assert.ok(list.every(([, o]) => /^[0-9a-f]{6}$/.test(o)));
	for (const v of ['intel', 'amd', 'nvidia', 'asus', 'gigabyte']) assert.ok(list.some(x => x[0] == v), v);
	assert.ok(list.every(([, o]) => (parseInt(o.slice(0, 2), 16) & 3) == 0)); //MA-L: universal, unicast
});

test('property: mac({ vendor }) uses the vendor OUI, global unicast', async () => {
	const { oui } = await import('../lib/index.js');
	const intel = new Set(rows(oui).filter(x => x[0] == 'intel').map(x => x[1]));
	const nv = new Set(rows(oui).filter(x => x[0] == 'nvidia' || x[0] == 'amd').map(x => x[1]));
	assert.ok(r.mac({ vendor: 'intel' }, N).every(s => /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(s) && intel.has(s.replace(/:/g, '').slice(0, 6))));
	assert.ok(r.mac({ vendor: ['nvidia', 'amd'], sep: '-', upper: true }, N).every(s => /^([0-9A-F]{2}-){5}[0-9A-F]{2}$/.test(s) && nv.has(s.replace(/-/g, '').slice(0, 6).toLowerCase())));
	assert.ok(r.mac({ vendor: 'asus', size: 64, sep: '.' }, N).every(s => /^[0-9a-f]{4}(\.[0-9a-f]{4}){3}$/.test(s)));
	assert.throws(() => r.mac({ vendor: 'nokia' }), RangeError);
	assert.throws(() => r.mac({ vendor: 'intel', doc: true }), RangeError);
});

test('property: serial numbers (look-alike)', () => {
	assert.ok(r.serial('dell', N).every(s => /^[A-HJ-NP-Z0-9]{7}$/.test(s)));
	assert.ok(r.serial('gigabyte', N).every(s => /^SN\d{12}$/.test(s)));
	assert.ok(r.serial('apple', N).every(s => /^[A-HJ-NP-Z0-9]{10}([A-HJ-NP-Z0-9]{2})?$/.test(s)));
	assert.ok(r.serial(null, N).every(s => s.length >= 7));
	assert.throws(() => r.serial('nokia'), RangeError);
});

test('error: RU / GE prefs', () => {
	for (const f of [
		() => r.name({ locale: 'fr' }), () => r.name({ locale: 'ru', script: 'cyr' }), () => r.region('US'),
		() => r.plate('DE'), () => r.inn('x'), () => r.ogrn('x'), () => r.city({ country: 'RU', region: 'XX' }),
		() => r.city({ country: 'DE', region: 'BY' }), () => r.account('123'),
	]) assert.throws(f, RangeError, String(f));
});
