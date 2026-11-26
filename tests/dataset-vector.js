import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';
import { rows, records, iso3166, iso639, iso4217, countries, incits38, names, surnames, streets, cards } from '../lib/index.js';

const r = new rndez(new prng.sfc32({ seed: 'data' }));

test('vector: ISO 3166 / 639 / 4217 known to ICU', () => {
	const region = new Intl.DisplayNames(['en'], { type: 'region' });
	const lang = new Intl.DisplayNames(['en'], { type: 'language' });
	const codes = rows(iso3166).map(x => x[0]);
	assert.equal(new Set(codes).size, 249);
	assert.ok(codes.every(c => region.of(c) != c));
	assert.ok(rows(iso3166).every(([a2, a3, n]) => /^[A-Z]{2}$/.test(a2) && /^[A-Z]{3}$/.test(a3) && /^\d{3}$/.test(n)));
	assert.ok(rows(iso639).every(([c]) => lang.of(c) != c));
	const currencies = new Set(Intl.supportedValuesOf('currency'));
	assert.ok(rows(iso4217).every(([c]) => currencies.has(c) || c == 'VED')); //VED newer than ICU tables
	assert.equal(new Set(r.iso3166(null, 20000)).size, 249);
});

test('vector: countries reference ISO 3166 by alpha2', () => {
	const a2 = new Set(rows(iso3166).map(x => x[0]));
	for (const c of records(countries)) {
		assert.ok(a2.has(c.alpha2), c.alpha2);
		assert.ok(c.cities.split(',').length >= 1);
		assert.match(c.code, /^\d{1,3}$/);
	}
});

test('vector: every dataset has meta with an actuality date', () => {
	for (const ds of [iso3166, iso639, iso4217, countries, incits38, names, surnames, streets, cards]) {
		assert.ok(ds.meta.title && ds.meta.standard && ds.meta.source, ds.meta.title);
		assert.match(ds.meta.actual, /^\d{4}-\d{2}-\d{2}$/);
		assert.ok(rows(ds).length > 0);
	}
});
