import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';
import { rows, records } from '../lib/index.js';
import * as GEO from '../lib/geo-dataset.js';

const r = new rndez(new prng.sfc32({ seed: 'web-geo' }));
const N = 500;

//great-circle distance, km (independent check)
const dist = (a, b, c, d) => {
	const R = 6371, rad = x => x * Math.PI / 180;
	const h = Math.sin(rad(c - a) / 2) ** 2 + Math.cos(rad(a)) * Math.cos(rad(c)) * Math.sin(rad(d - b) / 2) ** 2;
	return 2 * R * Math.asin(Math.sqrt(h));
};

test('property: User-Agent — real browser / OS pairs, versions in range', () => {
	const all = r.userAgent(null, N);
	assert.ok(all.every(s => s.startsWith('Mozilla/5.0 (')));
	assert.ok(r.userAgent('chrome', N).every(s => /Chrome\/(1[2-4]\d)\.0\.0\.0/.test(s) && !/Edg\//.test(s)));
	assert.ok(r.userAgent('edge', N).every(s => / Edg\/\d+\.0\.0\.0$/.test(s)));
	assert.ok(r.userAgent({ browser: 'firefox', os: 'linux' }, N).every(s => /^Mozilla\/5\.0 \(X11; Linux x86_64; rv:(\d+)\.0\) Gecko\/20100101 Firefox\/\1\.0$/.test(s)));
	assert.ok(r.userAgent({ browser: 'safari', os: 'ios' }, N).every(s => /iPhone OS (1[6-8])_(\d) .*Version\/\1\.\2 Mobile/.test(s)));
	assert.ok(r.userAgent({ os: 'android' }, N).every(s => /Android/.test(s)));
	assert.throws(() => r.userAgent({ browser: 'safari', os: 'windows' }), RangeError);
	assert.throws(() => r.userAgent('opera'), RangeError);
});

test('property: geo — points within the radius of a city centre', () => {
	const centres = records(GEO);
	for (const g of r.geo({ country: 'RU', radius: 25 }, N)) {
		const c = centres.find(x => x.city == g.city);
		assert.equal(g.country, 'RU');
		assert.ok(dist(+c.lat, +c.lon, g.lat, g.lon) <= 25.2, `${g.city} ${g.lat},${g.lon}`);
	}
	assert.ok(r.geo({ city: 'Tbilisi', radius: 3, format: 'decimal' }, N).every(s => {
		const [a, b] = s.split(',').map(Number);
		return dist(41.7151, 44.8271, a, b) <= 3.05;
	}));
	assert.ok(r.geo({ format: 'iso6709', precision: 4 }, N).every(s => /^[+-]\d{2}\.\d{4}[+-]\d{3}\.\d{4}\/$/.test(s)));
	assert.ok(rows(GEO).every(([c, , a, b]) => Math.abs(a) <= 90 && Math.abs(b) <= 180 && /^[A-Z]{2}$/.test(c)));
	assert.throws(() => r.geo({ city: 'Atlantis' }), RangeError);
	assert.throws(() => r.geo({ radius: -1 }), RangeError);
});

test('contract: unique with rndez generators', () => {
	const ids = r.unique(new r.inn('company'), 200);
	assert.equal(new Set(ids).size, 200);
	const people = r.unique(new r.object({ name: '{name}', city: '{city:US}' }), 30, { key: p => p.name });
	assert.equal(new Set(people.map(p => p.name)).size, 30);
	assert.throws(() => r.unique(new r.gender(), 3), RangeError); //only 2 genders
});
