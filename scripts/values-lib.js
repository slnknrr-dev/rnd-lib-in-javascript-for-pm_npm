//-------------------
// VALUES_RND.md: generated blocks from dataset meta
//-------------------
// <!-- start NAME sha256:HASH -->
// ...table generated from meta...
// <!-- end NAME sha256:HASH -->
// only blocks whose hash changed are rewritten; text outside blocks is never touched

import { createHash } from 'node:crypto';
import { rows } from '../lib/dataset-lib.js';
import * as iso3166 from '../lib/iso3166-dataset.js';
import * as iso4217 from '../lib/iso4217-dataset.js';
import * as iso639 from '../lib/iso639-dataset.js';
import * as incits38 from '../lib/incits38-dataset.js';
import * as countries from '../lib/countries-dataset.js';
import * as names from '../lib/names-dataset.js';
import * as surnames from '../lib/surnames-dataset.js';
import * as streets from '../lib/streets-dataset.js';
import * as cards from '../lib/cards-dataset.js';
import * as ruRegions from '../lib/ru-regions-dataset.js';
import * as ruNames from '../lib/ru-names-dataset.js';
import * as ruSurnames from '../lib/ru-surnames-dataset.js';
import * as geRegions from '../lib/ge-regions-dataset.js';
import * as geNames from '../lib/ge-names-dataset.js';
import * as geSurnames from '../lib/ge-surnames-dataset.js';
import * as serials from '../lib/serials-dataset.js';
import * as oui from '../lib/oui-dataset.js';
import * as geo from '../lib/geo-dataset.js';

const DATASETS = { iso3166, iso4217, iso639, incits38, countries, names, surnames, streets, cards, ruRegions, ruNames, ruSurnames, geRegions, geNames, geSurnames, serials, oui, geo };

const body = ds => [
	'| standard | source | as of | records | columns |',
	'|---|---|---|---|---|',
	`| ${ds.meta.standard} | ${ds.meta.source} | ${ds.meta.actual} | ${rows(ds).length} | ${ds.columns.join(', ')} |`,
].join('\n');

const hash = ds => createHash('sha256').update(JSON.stringify({ meta: ds.meta, columns: ds.columns, count: rows(ds).length })).digest('hex').slice(0, 16);

const blocks = () => Object.fromEntries(Object.entries(DATASETS).map(([k, ds]) => [k, { hash: hash(ds), body: body(ds) }]));

const BLOCK = /<!-- start (\w+) sha256:(\w+) -->\r?\n(?:[\s\S]*?\r?\n)?<!-- end \1 sha256:\w+ -->/g;

//rewrite changed blocks; returns { text, changed: [names] }
const apply = text => {
	const b = blocks(), changed = [];
	const out = text.replace(BLOCK, (m, name, h) => {
		const x = b[name];
		if (!x || x.hash == h) return m;
		changed.push(name);
		return `<!-- start ${name} sha256:${x.hash} -->\n${x.body}\n<!-- end ${name} sha256:${x.hash} -->`;
	});
	return { text: out, changed };
};

//names of blocks in the text with their hashes
const present = text => Object.fromEntries([...text.matchAll(BLOCK)].map(m => [m[1], m[2]]));

export { DATASETS, blocks, apply, present };
