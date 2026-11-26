import test from 'node:test';
import assert from 'node:assert/strict';
import { luhn, luhnAlnum, gtin, mod97, mod97rem, mod112, iso6346, vin, aba, isbn10, mrz } from '../lib/index.js';
import { mod97 as m97 } from './_util.js';

//reference values from the standards / public specimens
test('vector: Luhn 7992739871 -> 3', () => assert.equal(luhn.of('7992739871'), '3'));
test('vector: ISIN US0378331005 (Apple)', () => assert.equal(luhnAlnum.of('US037833100'), '5'));
test('vector: EAN-13 400638133393 -> 1', () => assert.equal(gtin.of('400638133393'), '1'));
test('vector: ISBN-13 978030640615 -> 7', () => assert.equal(gtin.of('978030640615'), '7'));
test('vector: ISBN-10 030640615 -> 2', () => assert.equal(isbn10.of('030640615'), '2'));
test('vector: ORCID 0000-0002-1825-0097 (MOD 11-2)', () => assert.equal(mod112.of('000000021825009'), '7'));
test('vector: ISO 6346 CSQU3054383', () => assert.equal(iso6346.of('CSQU305438'), '3'));
test('vector: VIN 1M8GDM9AXKP042788', () => assert.equal(vin.of('1M8GDM9AXKP042788'), 'X'));
test('vector: ABA 011000015', () => assert.equal(aba.of('01100001'), '5'));

test('vector: ICAO 9303 L898902C3 -> 6, 740812 -> 2, 120415 -> 9', () => {
	assert.equal(mrz.of('L898902C3'), '6');
	assert.equal(mrz.of('740812'), '2');
	assert.equal(mrz.of('120415'), '9');
});

test('vector: IBAN GB82 WEST 1234 5698 7654 32 (MOD 97-10)', () => {
	assert.equal(98 - mod97rem.of('WEST12345698765432GB00'), 82);
	assert.equal(m97('WEST12345698765432GB82'), 1);
	assert.equal(mod97.of('WEST12345698765432GB'), '82');
});
