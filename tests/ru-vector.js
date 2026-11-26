import test from 'node:test';
import assert from 'node:assert/strict';
import { snils, inn10, inn12, ogrn, ogrnip, accountKey, ruIcao, ruMrz, geLatin, mrzBuildRu } from '../lib/index.js';
import { mrzCd } from './_util.js';

//public reference values
test('vector: СНИЛС 112-233-445 95', () => assert.equal(snils.of('112233445'), '95'));
test('vector: ИНН 7707083893 (organization)', () => assert.equal(inn10.of('770708389'), '3'));
test('vector: ИНН 500100732259 (person)', () => assert.equal(inn12.of('5001007322'), '59'));
test('vector: ОГРН 1027700132195', () => assert.equal(ogrn.of('102770013219'), '5'));
test('vector: ОГРНИП 304500116000157', () => assert.equal(ogrnip.of('30450011600015'), '7'));
test('vector: corr. account 30101810400000000225 for BIK 044525225', () => {
	assert.equal(accountKey('025', '30101810400000000225'), '4');
});

test('vector: transliteration ICAO 9303 (Russian foreign passport)', () => {
	assert.equal(ruIcao('Щукин Юрий'), 'Shchukin Iurii');
	assert.equal(ruIcao('ЖУКОВА ЯНА'), 'ZHUKOVA IANA');
	assert.equal(ruIcao('Подъячев'), 'Podieiachev');
});

test('vector: internal passport MRZ alphabet (modernized KLER)', () => {
	assert.equal(ruMrz('Ёжик Чайка Шишкин Щука Объём Ыых Эхо Юла Яйцо'), '2JIK 3AQKA 4I4KIN WUKA OBX2M YYH 6HO 7LA 8QCO');
});

test('vector: Georgian national romanization', () => {
	assert.equal(geLatin('წიკლაური'), "ts'ik'lauri"); //წ ts', კ k'
	assert.equal(geLatin('წიკლაური', false), 'tsiklauri');
	assert.equal(geLatin('ყიფიანი ჟვანია ღლონტი'), "q'ipiani zhvania ghlont'i");
});

test('property: PNRUS line layout and check digits', () => {
	const [l1, l2] = mrzBuildRu({
		series: '4509', number: '123456', last: 'Иванова', first: 'Мария', patronymic: 'Ильинична',
		birthdate: '1990-01-02', sex: 'F', issued: '2010-02-03', division: '770-001',
	});
	assert.equal(l1, 'PNRUSIVANOVA<<MARI8<ILXINI3NA'.replace('X', '9').padEnd(44, '<'));
	assert.equal(l2.length, 44);
	assert.equal(l2.slice(0, 9), '450123456');
	assert.equal(l2[9], mrzCd('450123456'));
	assert.equal(l2.slice(10, 13), 'RUS');
	assert.equal(l2.slice(13, 19), '900102');
	assert.equal(l2[19], mrzCd('900102'));
	assert.equal(l2[20], 'F');
	assert.equal(l2.slice(21, 28), '<<<<<<<');
	assert.equal(l2.slice(28, 42), '9100203770001<');
	assert.equal(l2[42], mrzCd(l2.slice(28, 42)));
	assert.equal(l2[43], mrzCd(l2.slice(0, 10) + l2.slice(13, 20) + l2.slice(21, 43)));
});
