//-------------------
// ICAO 9303 machine readable zone: TD3 (2 x 44), TD2 (2 x 36), TD1 (3 x 30)
//-------------------

import { mrz as cd } from './checksum-generator.js';
import { yymmdd } from './datetime-generator.js';
import { latin, ruMrz } from './translit-generator.js';
import { isInvalid, corrupt } from './gen-lib.js';

//invalid mode: composite check digit (last char of line 2) made wrong
const _out = lines => isInvalid() ? lines.map((l, i) => i == 1 ? l.slice(0, -1) + corrupt(l.slice(-1).replace('<', '0')) : l) : lines;

const _err = msg => { throw new RangeError(msg) };

//transliteration: Cyrillic by ICAO 9303, Georgian by the national system, Latin diacritics dropped; other chars -> '<'
const text = s => latin(String(s ?? ''))
	.normalize('NFD').replace(/[̀-ͯ]/g, '')
	.toUpperCase().replace(/[^A-Z0-9]/g, '<');

//fixed width field, '<' filler
const field = (s, n, what) => {
	const t = text(s);
	return t.length > n ? _err(`MRZ ${what} longer than ${n}: ${s}`) : t.padEnd(n, '<');
};

//'PRIMARY<<SECONDARY', truncated to n
const name = (last, first, n) =>
	(text(last).replace(/^<+|<+$/g, '') + '<<' + text(first).replace(/^<+|<+$/g, '')).slice(0, n).padEnd(n, '<');

const check = s => cd.of(s);

//optional data check: '<' when the field is empty
const optCheck = s => /^<*$/.test(s) ? '<' : check(s);

const sex = g => {
	const s = String(g ?? '').toLowerCase();
	return s == 'male' || s == 'm' ? 'M' : s == 'female' || s == 'f' ? 'F' : '<';
};

//d: { type, issuer, nationality (alpha-3), last, first, number, birthdate, sex, expires, optional, optional2 }
const build = (format, d) => _out(_build(format, d));

const _build = (format, d) => {
	const type = field(d.type, 2, 'type');
	const issuer = field(d.issuer, 3, 'issuer');
	const nat = field(d.nationality, 3, 'nationality');
	const num = field(d.number, 9, 'number');
	const b = yymmdd(d.birthdate), e = yymmdd(d.expires);
	const nc = num + check(num), bc = b + check(b), ec = e + check(e);

	if (format == 'td3') {
		const o = field(d.optional, 14, 'optional');
		const oc = o + optCheck(o);
		return [
			type + issuer + name(d.last, d.first, 39),
			nc + nat + bc + d.sex + ec + oc + check(nc + bc + ec + oc),
		];
	}

	if (format == 'td2') {
		const o = field(d.optional, 7, 'optional');
		return [
			type + issuer + name(d.last, d.first, 31),
			nc + nat + bc + d.sex + ec + o + check(nc + bc + ec + o),
		];
	}

	if (format != 'td1') _err(`Invalid MRZ format: ${format}`);

	const o1 = field(d.optional, 15, 'optional');
	const o2 = field(d.optional2, 11, 'optional2');
	return [
		type + issuer + nc + o1,
		bc + d.sex + ec + nat + o2 + check(nc + o1 + bc + ec + o2),
		name(d.last, d.first, 30),
	];
};

//-------------------
// Russian internal passport (PNRUS): 2 x 44, TD3 layout
//-------------------
// line 1: 'PN' 'RUS' SURNAME<<NAME<PATRONYMIC (modernized KLER: Ё=2 Ч=3 Ш=4 Щ=W Ъ=X Ь=9 Э=6 Ю=7 Я=8 Й=Q)
// line 2: 1-9 series (first 3 digits) + number (6), 10 check, 11-13 RUS, 14-19 birth date, 20 check, 21 sex,
//         22-28 '<' (no expiry), 29 last series digit, 30-35 issue date, 36-41 division code, 42 '<',
//         43 check of 29-42, 44 composite check (TD3: 1-10, 14-20, 22-43)
// check digit positions and the KLER table are confirmed by public descriptions; the field layout follows TD3
const ruText = s => ruMrz(String(s ?? '')).replace(/[^A-Z0-9]/g, '<');

const ruName = (last, first, patronymic, n) =>
	(ruText(last).replace(/^<+|<+$/g, '') + '<<' + ruText(first).replace(/^<+|<+$/g, '')
		+ (patronymic ? '<' + ruText(patronymic).replace(/^<+|<+$/g, '') : '')).slice(0, n).padEnd(n, '<');

//d: { series '4509', number '123456', last, first, patronymic, birthdate, sex, issued, division '770-001' }
const buildRu = d => _out(_buildRu(d));

const _buildRu = d => {
	const series = String(d.series), num = String(d.number), div = String(d.division).replace(/\D/g, '');

	if (!/^\d{4}$/.test(series)) _err(`Invalid series: ${d.series}`);
	if (!/^\d{6}$/.test(num)) _err(`Invalid number: ${d.number}`);
	if (!/^\d{6}$/.test(div)) _err(`Invalid division code: ${d.division}`);

	const doc = series.slice(0, 3) + num;
	const b = yymmdd(d.birthdate), i = yymmdd(d.issued);
	const nc = doc + check(doc), bc = b + check(b);
	const exp = '<<<<<<<';
	const o = series[3] + i + div + '<';
	const oc = o + check(o);

	return [
		('PNRUS' + ruName(d.last, d.first, d.patronymic, 39)),
		nc + 'RUS' + bc + d.sex + exp + oc + check(nc + bc + exp + oc),
	];
};

export { build, buildRu, text, ruText, field, name, check, sex };
