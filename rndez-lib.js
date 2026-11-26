//-------------------
// rndez: standards-correct test data on top of @slnknrr/rnd-im
//-------------------
// every method is a compiler: prefs are checked once, masks / templates / tables prepared once
//   r.rfc7042(prefs)        one value
//   new r.rfc7042(prefs)    generator compiled once
//   rndez.rfc7042(prefs)    hidden default instance
// scalar prefs are a shortcut for templates: {name:#gender} -> name({ gender })

import rndim, { prng } from '@slnknrr/rnd-im';
import { install, limit, drawU, pickGen, rangeGen, boolGen, floatGen } from '@slnknrr/rnd-im/lib';

import { AZ, az, D09, AZ09, HEX, HEXU, X34, FILL } from './lib/alphabet-constants.js';
import { B4648 } from './lib/rfc4648-constants.js';
import { VIN, VIN_YEAR } from './lib/vin-constants.js';
import { CATEGORIES } from './lib/iso6346-constants.js';
import { PORTS } from './lib/ports-constants.js';
import { SGR_FG, SGR_BG, SGR_STYLE } from './lib/sgr-constants.js';
import { RFC2606, RFC6761 } from './lib/rfc2606-constants.js';
import { IBAN } from './lib/iso13616-constants.js';
import { ABA_PREFIX } from './lib/aba-constants.js';
import { GENDERS, AGES, EDUCATION, STREET_SUFFIX } from './lib/people-constants.js';

import * as ISO3166 from './lib/iso3166-dataset.js';
import * as ISO4217 from './lib/iso4217-dataset.js';
import * as ISO639 from './lib/iso639-dataset.js';
import * as INCITS38 from './lib/incits38-dataset.js';
import * as COUNTRIES from './lib/countries-dataset.js';
import * as NAMES from './lib/names-dataset.js';
import * as SURNAMES from './lib/surnames-dataset.js';
import * as STREETS from './lib/streets-dataset.js';
import * as CARDS from './lib/cards-dataset.js';
import * as RU_REGIONS from './lib/ru-regions-dataset.js';
import * as RU_NAMES from './lib/ru-names-dataset.js';
import * as RU_SURNAMES from './lib/ru-surnames-dataset.js';
import * as GE_REGIONS from './lib/ge-regions-dataset.js';
import * as GE_NAMES from './lib/ge-names-dataset.js';
import * as GE_SURNAMES from './lib/ge-surnames-dataset.js';
import * as SERIALS from './lib/serials-dataset.js';
import * as OUI from './lib/oui-dataset.js';
import { RU_PLATE } from './lib/translit-constants.js';
import { MCC, MNC3, S10_SERVICE } from './lib/telecom-constants.js';
import * as CO from './lib/company-constants.js';
import { UA } from './lib/useragent-constants.js';
import * as GEO_CITIES from './lib/geo-dataset.js';
import { ruIcao, geLatin, title } from './lib/translit-generator.js';

import { rows, records, column } from './lib/dataset-lib.js';
import { lit, seq, chars, oneOf, tpl, checked, map, value, invalidMode, isInvalid, corrupt } from './lib/gen-lib.js';
import * as CK from './lib/checksum-generator.js';
import { encode, encodedLength, v4cidr, v6 } from './lib/codec-generator.js';
import { DAY, p2, ymd, toMs, day, addYears, ageAt, datetime, ordinal, week } from './lib/datetime-generator.js';
import * as MRZ from './lib/mrz-generator.js';

//-------------------
// helpers
//-------------------
const _err = msg => { throw new RangeError(msg) };

//prefs: object as is, scalar -> { [key]: scalar }
const _o = (p, key) => p && typeof p == 'object' ? p : p != null && key ? { [key]: p } : {};

const _list = (v, def) => [].concat(v ?? def);

//uniform integer in [lo, hi]
const rnd = (r, lo, hi) => {
	const L = limit(hi - lo + 1, 'safe', 'range');
	return lo + drawU(r._p, L.N, L.b, L.pow);
};

const days = (r, lo, hi) => rnd(r, Math.ceil(lo / DAY), Math.floor(Math.max(lo, hi) / DAY)) * DAY;

const once = f => { let v; return () => v ??= f() };
const memo = f => { const m = new Map(); return k => { if (!m.has(k)) m.set(k, f(k)); return m.get(k) } };

//tables (parsed on first use)
const T = {
	iso3166: once(() => rows(ISO3166)),
	alpha3: once(() => new Map(rows(ISO3166).map(([a2, a3]) => [a2, a3]))),
	countries: once(() => records(COUNTRIES).map(c => ({ ...c, cities: c.cities.split(',').map(s => s.trim()) }))),
	regions: once(() => [...new Set(T.countries().map(c => c.region))]),
	cards: once(() => Object.fromEntries(records(CARDS).map(c => [c.network, {
		ranges: c.ranges.split(',').map(x => x.trim().split('-').map(Number)),
		length: Number(c.length),
	}]))),
};

const _country = x => {
	if (x == null) return null;
	const s = String(x).toLowerCase();
	return T.countries().find(c => c.name.toLowerCase() == s || c.alpha2.toLowerCase() == s)
		?? _err(`No data for country: ${x}`);
};

//RU / GE subdivisions (ISO 3166-2), cities = centre + listed cities
const _cities = r => [r.capital, ...(r.cities == '-' ? [] : r.cities.split(',').map(s => s.trim()))];

const SUB = {
	RU: once(() => records(RU_REGIONS).map(r => ({ ...r, plates: r.plates.split(',').map(s => s.trim()), cities: _cities(r) }))),
	GE: once(() => records(GE_REGIONS).map(r => ({ ...r, cities: _cities(r) }))),
};

//'RU-TA' | 'TA' | 'Tatarstan' | 'Республика Татарстан'
const _sub = (country, x) => {
	const s = String(x).toLowerCase();
	return SUB[country]().find(r => [r.code, r.code.slice(3), r.en, r.name].some(v => v.toLowerCase() == s))
		?? _err(`Unknown ${country} region: ${x}`);
};

//pattern: # digit, N 2-9, A letter, C letter or digit, X letter or digit without I O, \c literal c, other - literal
const fill = memo(pattern => {
	const out = [], a = [...pattern];
	for (let i = 0; i < a.length; ++i)
		out.push(a[i] == '\\' ? lit(a[++i] ?? '') : FILL[a[i]] ? pickGen(FILL[a[i]]) : lit(a[i]));
	return seq(out);
});

//per-key gens (pure, shared by all instances)
const G = {
	name: memo(g => column(NAMES, 'name', g == null ? null : row => row[0] == g).gen()),
	surname: once(() => column(SURNAMES, 'name').gen()),
	street: once(() => seq(rangeGen(1, 250), ' ', column(STREETS, 'name').gen(), ' ', pickGen(STREET_SUFFIX))),
	city: memo(c => c == null ? oneOf(T.countries().map(x => pickGen(x.cities))) : pickGen(_country(c).cities)),
	postcode: memo(c => c == null ? oneOf(T.countries().map(x => fill(x.postcode))) : fill(_country(c).postcode)),
	phone: memo(c => c == null
		? oneOf(T.countries().map(x => seq(`+${x.code} `, fill(x.phone))))
		: seq(`+${_country(c).code} `, fill(_country(c).phone))),
	bool: boolGen(0.5),
	f53: floatGen('fdecsafe', 'safe', -53),
};

//ICAO 9303 issuing state / nationality: alpha-3 (Germany - 'D')
const _alpha3 = x => {
	const s = String(x);
	if (s == 'D' || /^[A-Z]{3}$/.test(s)) return s == 'DEU' ? 'D' : s;
	const a2 = /^[A-Z]{2}$/.test(s) ? s : _country(s).alpha2;
	const a3 = T.alpha3().get(a2) ?? _err(`Unknown country: ${x}`);
	return a3 == 'DEU' ? 'D' : a3;
};

//-------------------
// compilers: name -> { arity: 1, c(prefs) -> gen }
//-------------------
const C = {};

//{ invalid: true }: the generator runs in invalid mode (wrong check digits, well-formed otherwise)
const _invalid = g => ({
	...g,
	run: (r, ctx) => invalidMode(true, () => g.run(r, ctx)),
	write: (sink, r, ctx) => invalidMode(true, () => g.write(sink, r, ctx)),
	safe: false,
});

const def = (name, key, c) => {
	C[name] = {
		arity: 1,
		c(prefs) {
			const p = _o(prefs, key);
			const g = c.call(this, p, prefs);
			return p.invalid ? _invalid(g) : g;
		},
	};
};

//================= RFC =================

//MAC EUI-48 / EUI-64: U/L and I/G bits as masks, OUI / doc ranges as literals, one template per size x sep
def('rfc7042', 'size', function (p) {
	const sizes = _list(p.size, 48), seps = _list(p.sep, ':');

	sizes.forEach(s => s == 48 || s == 64 || _err(`Invalid size: ${s}`));
	seps.forEach(s => [':', '-', '.', ''].includes(s) || _err(`Invalid sep: ${s}`));

	const oui = p.oui == null ? null : String(p.oui).replace(/[^0-9a-f]/gi, '').toLowerCase();
	if (oui != null && (oui.length % 2 || oui.length == 0 || oui.length > 12)) _err(`Invalid oui: ${p.oui}`);

	const H = p.upper ? HEXU : HEX;

	//vendor OUI from the IEEE registry (lib/oui-dataset.js, npm run oui): universally administered, unicast
	if (p.vendor != null) {
		if (p.oui != null || p.doc) _err('vendor cannot be combined with oui / doc');
		const all = rows(OUI);
		if (!all.length) _err('No OUI data: run npm run oui (downloads the IEEE MA-L registry)');
		const vs = _list(p.vendor).map(v => String(v).toLowerCase());
		const ouis = all.filter(r => vs.includes(r[0])).map(r => r[1]);
		vs.forEach(v => all.some(r => r[0] == v) || _err(`Unknown vendor: ${v} (${[...new Set(all.map(r => r[0]))].join(', ')})`));
		const pick = pickGen(ouis), size = pickGen(sizes), sp = pickGen(seps);

		return value(r => {
			const n = size.run(r) / 8, sep = sp.run(r);
			let hex = pick.run(r);
			while (hex.length < n * 2) hex += (r._p.u32() >>> 24).toString(16).padStart(2, '0');
			if (p.upper) hex = hex.toUpperCase();
			return hex.match(sep == '.' ? /.{4}/g : /.{2}/g).join(sep);
		}, 23);
	}

	const flags = (p.multicast ? 1 : 0) | ((p.local ?? true) ? 2 : 0);
	const gens = [];

	for (const size of sizes)
		for (const sep of seps) {
			const n = size / 8;
			const fixed = p.doc ? (size == 48 ? '00005e0053' : '00005eef10') : oui ?? '';
			const bytes = Array.from({ length: n }, (_, i) =>
				i < fixed.length / 2 ? (p.upper ? fixed.slice(2 * i, 2 * i + 2).toUpperCase() : fixed.slice(2 * i, 2 * i + 2))
					: i == 0 ? `{uabcbw:${H}:-8:pad=2:&0xfc:|${flags}}`
					: `{uabcbw:${H}:-8:pad=2}`);

			const src = bytes.map((b, i) => i == n - 1 ? b : b + (sep == '.' ? (i % 2 ? '.' : '') : sep)).join('');
			gens.push(tpl(this, src));
		}

	return oneOf(gens);
});

//IPv4: CIDR host bits as AND / OR masks per octet
def('rfc791', 'cidr', function (p) {
	if (p.cidr == null) return tpl(this, '{udecbw:-8}.{udecbw:-8}.{udecbw:-8}.{udecbw:-8}');

	return oneOf(_list(p.cidr).map(v4cidr).map(([base, bits]) => {
		const host = bits == 32 ? 0 : 2 ** (32 - bits) - 1;
		const oct = [24, 16, 8, 0].map(s => {
			const b = (base >>> s) & 255, h = (host >>> s) & 255;
			return h == 0 ? String(b) : h == 255 ? '{udecbw:-8}' : `{udecbw:-8:&${h}:|${b}}`;
		});
		return tpl(this, oct.join('.'));
	}));
});

def('rfc1918', null, function () { return C.rfc791.c.call(this, { cidr: ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16'] }) });
def('rfc5737', null, function () { return C.rfc791.c.call(this, { cidr: ['192.0.2.0/24', '198.51.100.0/24', '203.0.113.0/24'] }) });
def('rfc6598', null, function () { return C.rfc791.c.call(this, { cidr: '100.64.0.0/10' }) });

//IPv6: template for the full form, logic for canonical / zero groups / EUI-64
const _v6 = function (p, prefix) {
	const H = p.upper ? HEXU : HEX;

	if (!p.canonical && !p.zero && !p.eui64) {
		const g = Array.from({ length: 8 }, () => `{uabcbw:${H}:-16:pad=4}`);
		if (prefix == 'doc') { g[0] = '2001'; g[1] = p.upper ? '0DB8' : '0db8' }
		if (prefix == 'ula') g[0] = (p.upper ? 'FD' : 'fd') + `{uabcbw:${H}:-8:pad=2}`;
		return tpl(this, g.join(':'));
	}

	const zero = p.zero ? boolGen(p.zero) : null;
	const mac = p.eui64 ? C.rfc7042.c.call(this, { sep: '' }) : null;

	return value(r => {
		const g = new Array(8);
		for (let i = 0; i < 8; ++i) g[i] = r._p.u32() >>> 16;
		if (zero) for (let i = 0; i < 8; ++i) if (zero.run(r)) g[i] = 0;

		if (mac) { //modified EUI-64 (RFC 4291 2.5.1): FF-FE inserted, U/L flipped
			const b = mac.run(r).match(/../g).map(h => parseInt(h, 16));
			b[0] ^= 2;
			g[4] = b[0] << 8 | b[1];
			g[5] = b[2] << 8 | 0xff;
			g[6] = 0xfe << 8 | b[3];
			g[7] = b[4] << 8 | b[5];
		}

		if (prefix == 'doc') { g[0] = 0x2001; g[1] = 0x0db8 }
		if (prefix == 'ula') g[0] = 0xfd00 | (g[0] & 0xff);

		return v6(g, !!p.canonical, !!p.upper);
	}, 39);
};

def('rfc4291', null, function (p) { return _v6.call(this, p) });
def('rfc5952', null, function (p) { return _v6.call(this, { ...p, canonical: true }) });
def('rfc3849', null, function (p) { return _v6.call(this, p, 'doc') });
def('rfc4193', null, function (p) { return _v6.call(this, p, 'ula') });

//UUID v4 / v7 / v8: version as literal, variant as mask, v7 time as a slot
def('rfc9562', 'version', function (p) {
	const v = p.version ?? 4;
	if (![4, 7, 8].includes(v)) _err(`Invalid version: ${v}`);

	const H = p.upper ? HEXU : HEX;
	const h = (bits, pad, m = '') => `{uabcbw:${H}:-${bits}:pad=${pad}${m}}`;
	const tail = `-${v}${h(12, 3)}-${h(16, 4, ':&0x3fff:|0x8000')}-${h(16, 4)}${h(32, 8)}`;

	if (v != 7) return tpl(this, `${h(32, 8)}-${h(16, 4)}${tail}`);

	const time = value(r => {
		const t = Math.floor(r._t(p.time));
		if (!(t >= 0 && t < 2 ** 48)) _err('Invalid time');
		const s = t.toString(16).padStart(12, '0');
		const x = `${s.slice(0, 8)}-${s.slice(8)}`;
		return p.upper ? x.toUpperCase() : x;
	}, 13);

	return seq(time, tpl(this, tail));
});

def('rfc4122', null, function (p) { return C.rfc9562.c.call(this, { ...p, version: 4 }) });

//base16 / base32 / base32hex / base64 / base64url of random bytes
def('rfc4648', 'encoding', function (p) {
	const enc = p.encoding ?? 'base64';
	if (!B4648[enc]) _err(`Invalid encoding: ${enc}`);
	const n = p.bytes ?? 16;
	if (!Number.isSafeInteger(n) || n < 0) _err(`Invalid bytes: ${n}`);
	const pad = p.pad ?? enc != 'base64url';
	const bytes = new Uint8Array(n);

	return value(r => {
		for (let i = 0; i < n; ++i) bytes[i] = r._p.u32() >>> 24;
		return encode(bytes, enc, pad);
	}, encodedLength(n, enc, pad));
});

def('rfc6238', 'bytes', function (p) { return C.rfc4648.c.call(this, { encoding: 'base32', bytes: p.bytes ?? 20, pad: false }) });

//date-time
const _ms = (r, p) => {
	const f = p.from == null ? 0 : r._t(p.from);
	const t = p.to == null ? Date.UTC(2100, 0, 1) : r._t(p.to);
	if (t < f) _err('Invalid from / to');
	return rnd(r, Math.ceil(f), Math.floor(t));
};

def('rfc3339', null, function (p) {
	if (p.offset != null && p.offset != 'Z' && p.offset != 'random' && !Number.isFinite(+p.offset)) _err(`Invalid offset: ${p.offset}`);

	return value(r => {
		const off = p.offset == null || p.offset == 'Z' ? null
			: p.offset == 'random' ? rnd(r, -48, 56) * 15
			: Math.trunc(+p.offset);
		return datetime(_ms(r, p), off, !!p.ms);
	}, 29);
});

//hostnames
const LBL = { first: pickGen(az), firstD: pickGen(az + D09), mid: pickGen(az + D09 + '-'), last: pickGen(az + D09) };

const _label = (r, min, max, letterFirst) => {
	const len = rnd(r, min, max);
	let s = (letterFirst ? LBL.first : LBL.firstD).run(r);
	if (len == 1) return s;
	for (let i = 0; i < len - 2; ++i) s += LBL.mid.run(r);
	return s + LBL.last.run(r);
};

const _host = (p, letterFirst, tld) => {
	const n = p.labels ?? 2, min = p.min ?? 3, max = p.max ?? 10;
	if (!(n >= 1 && min >= 1 && min <= max && max <= 63)) _err('Invalid labels / min / max');
	const tlds = tld ?? (p.tld == null ? null : _list(p.tld));
	const t = tlds ? pickGen(tlds) : null;

	return value(r => {
		const labels = Array.from({ length: n }, () => _label(r, min, max, letterFirst));
		if (t) labels.push(t.run(r));
		const s = labels.join('.');
		return s.length > 253 ? _err('Hostname longer than 253') : s;
	});
};

def('rfc1123', 'labels', function (p) { return _host(p, false) });
def('rfc1035', 'labels', function (p) { return _host(p, true) });
def('rfc2606', null, function (p) { return _host({ labels: 1, ...p }, true, RFC2606) });
def('rfc6761', null, function (p) { return _host({ labels: 1, ...p }, true, RFC6761) });

//email (dot-atom local part); first / last -> 'john.smith42@...'
def('rfc5322', 'domain', function (p) {
	const dom = p.domain == null ? C.rfc2606.c.call(this, {}) : pickGen(_list(p.domain));
	const named = p.first != null || p.last != null ? C.username.c.call(this, { ...p, sep: '.' }) : null;
	const part = value(r => { let s = ''; const n = rnd(r, 3, 8); for (let i = 0; i < n; ++i) s += LBL.last.run(r); return s });

	return value(r => {
		const local = named ? named.run(r) : Array.from({ length: rnd(r, 1, 2) }, () => part.run(r)).join('.');
		return local + '@' + dom.run(r);
	});
});

def('rfc6335', 'range', function (p) {
	const r = p.range ?? 'dynamic';
	return rangeGen(...(PORTS[r] ?? _err(`Invalid range: ${r}`)));
});

//================= ISO =================

def('iso8601', 'format', function (p) {
	const f = p.format ?? 'date';
	if (!['date', 'datetime', 'week', 'ordinal', 'duration'].includes(f)) _err(`Invalid format: ${f}`);

	if (f == 'datetime') return C.rfc3339.c.call(this, p);

	if (f == 'duration') {
		const parts = [['Y', 1, 10], ['M', 1, 11], ['D', 1, 30], ['H', 1, 23], ['M', 1, 59], ['S', 1, 59]];
		return value(r => {
			const on = parts.map(() => G.bool.run(r));
			if (!on.includes(true)) on[rnd(r, 0, 5)] = true;
			const v = parts.map(([u, a, b], i) => on[i] ? rnd(r, a, b) + u : '');
			const t = v.slice(3).join('');
			return 'P' + v.slice(0, 3).join('') + (t ? 'T' + t : '');
		});
	}

	const fmt = f == 'date' ? ms => ymd(new Date(ms)) : f == 'ordinal' ? ordinal : week;
	return value(r => fmt(_ms(r, p)), 11);
});

def('iso3166', 'format', function (p) {
	const f = p.format ?? 'alpha2';
	if (!['alpha2', 'alpha3', 'numeric'].includes(f)) _err(`Invalid format: ${f}`);
	return column(ISO3166, f).gen();
});

def('iso4217', null, function () { return column(ISO4217, 'code').gen() });
def('iso639', null, function () { return column(ISO639, 'code').gen() });

//digits + check: mod97-10 (2 digits) / mod11-2 (1 char), computed over the written body
def('iso7064', 'algo', function (p) {
	const algo = p.algo ?? 'mod97-10';
	if (!['mod97-10', 'mod11-2'].includes(algo)) _err(`Invalid algo: ${algo}`);
	const body = chars(D09, p.length ?? 10);
	return algo == 'mod97-10' ? checked(body, CK.mod97, { width: 2 }) : checked(body, CK.mod112);
});

//IBAN: CC + check pair + BBAN, check from BBAN + CC + '00' over the buffer
def('iso13616', 'country', function (p) {
	const cs = _list(p.country, Object.keys(IBAN));
	cs.forEach(c => IBAN[c] || _err(`Unsupported country: ${c}`));

	const one = cc => {
		const bban = seq(IBAN[cc].match(/\d+[nac]/g).map(x => chars(x.endsWith('n') ? D09 : x.endsWith('a') ? AZ : AZ09, parseInt(x))));
		const head = seq(cc, '00');
		const tail = new Uint16Array([...cc + '00'].map(c => c.charCodeAt(0)));

		return checked(seq(head, bban), (buf, from, to) => {
			const rem = CK.mod97rem(tail, 0, tail.length, CK.mod97rem(buf, from + 4, to));
			return p2(98 - rem);
		}, { at: 2 });
	};

	const g = oneOf(cs.map(one));
	return p.print ? map(g, s => s.match(/.{1,4}/g).join(' '), 42) : g;
});

//LEI
def('iso17442', null, function () {
	return checked(seq(chars(AZ09, 4), '00', chars(AZ09, 12)), CK.mod97, { width: 2 });
});

const _alpha2s = p => p.country == null ? column(ISO3166, 'alpha2').gen() : pickGen(_list(p.country));

//BIC (SWIFT)
def('iso9362', 'country', function (p) {
	const branch = p.branch === true ? chars(AZ09, 3) : p.branch === false ? lit('') : oneOf([lit(''), chars(AZ09, 3)]);
	return seq(chars(AZ, 4), _alpha2s(p), chars(AZ09, 2), branch);
});

//container code
def('iso6346', 'category', function (p) {
	const cats = _list(p.category, 'U');
	cats.forEach(c => c.length == 1 && CATEGORIES.includes(c) || _err(`Invalid category: ${c}`));
	const g = checked(seq(chars(AZ, 3), pickGen(cats), chars(D09, 6)), CK.iso6346);
	return p.print ? map(g, s => `${s.slice(0, 4)} ${s.slice(4, 10)} ${s[10]}`, 13) : g;
});

//ISBN-13 (default) / ISBN-10
def('iso2108', 'format', function (p) {
	const f = p.format ?? 13;
	if (f != 10 && f != 13) _err(`Invalid format: ${f}`);
	return f == 10 ? checked(chars(D09, 9), CK.isbn10) : checked(seq(pickGen(['978', '979']), chars(D09, 9)), CK.gtin);
});

//EAN-13 (default) / EAN-8
def('iso15420', 'length', function (p) {
	const n = p.length ?? 13;
	if (n != 8 && n != 13) _err(`Invalid length: ${n}`);
	return checked(chars(D09, n - 1), CK.gtin);
});

//VIN: check digit overwrites position 9
def('iso3779', null, function (p) {
	if (!(p.check ?? true)) return seq(chars(VIN, 8), pickGen(VIN), pickGen(VIN_YEAR), chars(VIN, 7));
	return checked(seq(chars(VIN, 8), '0', pickGen(VIN_YEAR), chars(VIN, 7)), CK.vin, { at: 8 });
});

//ISIN
def('iso6166', 'country', function (p) {
	return checked(seq(_alpha2s(p), chars(AZ09, 9)), CK.luhnAlnum);
});

//coordinates, uniform on the sphere
def('iso6709', null, function (p) {
	const pr = p.precision ?? 4;
	const deg = (v, w) => (v < 0 ? '-' : '+') + Math.abs(v).toFixed(pr).padStart(w + (pr ? pr + 1 : 0), '0');

	return value(r => {
		const lat = Math.asin(2 * G.f53.run(r) - 1) * 180 / Math.PI;
		const lon = G.f53.run(r) * 360 - 180;
		return p.format == 'decimal' ? `${lat.toFixed(pr)},${lon.toFixed(pr)}` : deg(lat, 2) + deg(lon, 3) + '/';
	});
});

//================= ANSI =================

def('ansix34', 'length', function (p) {
	const abc = p.abc ?? [...new Set(_list(p.classes, 'alnum').map(c => X34[c] ?? _err(`Invalid class: ${c}`)).join(''))].join('');
	return chars(abc, p.length ?? 16);
});

//SGR escape (ECMA-48)
def('ansix364', 'mode', function (p) {
	const mode = p.mode ?? 16;
	if (![16, 256, 'rgb'].includes(mode)) _err(`Invalid mode: ${mode}`);
	const style = pickGen(SGR_STYLE), col = pickGen(p.bg ? SGR_BG : SGR_FG);

	return value(r => {
		const a = p.style ? [style.run(r)] : [];
		if (mode == 16) a.push(col.run(r));
		else if (mode == 256) a.push(p.bg ? 48 : 38, 5, r._p.u32() >>> 24);
		else a.push(p.bg ? 48 : 38, 2, r._p.u32() >>> 24, r._p.u32() >>> 24, r._p.u32() >>> 24);
		const s = `\x1b[${a.join(';')}m`;
		return p.text == null ? s : s + p.text + '\x1b[0m';
	});
});

//US state
def('incits38', 'format', function (p) {
	const f = p.format ?? 'alpha';
	if (f != 'alpha' && f != 'numeric') _err(`Invalid format: ${f}`);
	const dc = p.dc ?? true, terr = !!p.territories;
	return column(INCITS38, f, row => row[2] == 'state' || row[2] == 'district' && dc || row[2] == 'territory' && terr).gen();
});

//ABA routing transit number
def('aba', null, function () {
	return checked(seq(pickGen(ABA_PREFIX), chars(D09, 6)), CK.aba);
});

//================= people (English) =================

def('gender', 'values', function (p) { return pickGen(_list(p.values, GENDERS)) });

//locale: ISO 639-1 language — en (default) | ru | ka; script: native (default) | latin (ru: ICAO 9303, ka: national 2002 without apostrophes)
const LOCALES = ['en', 'ru', 'ka'];

const _loc = p => {
	const l = String(p.locale ?? 'en').toLowerCase();
	if (!LOCALES.includes(l))
		_err(`Invalid locale: ${p.locale} (ISO 639-1 language: ${LOCALES.join(', ')})${l == 'ge' ? "; Georgian is 'ka' (GE is the country code)" : ''}`);
	const s = p.script ?? 'native';
	if (s != 'native' && s != 'latin') _err(`Invalid script: ${s} (native, latin)`);
	return { locale: l, latin: s == 'latin' };
};

const _toLatin = (locale, s) => locale == 'ru' ? ruIcao(s) : locale == 'ka' ? title(geLatin(s, false)) : s;

//Russian feminine surname: -ов / -ев / -ёв / -ин / -ын +а, -ский / -цкий -> -ская / -цкая, -ой -> -ая, others unchanged
const ruFemale = s =>
	/(ов|ев|ёв|ин|ын)$/.test(s) ? s + 'а'
		: /(ск|цк)ий$/.test(s) ? s.slice(0, -2) + 'ая'
		: /ой$/.test(s) ? s.slice(0, -2) + 'ая'
		: s;

const NAMES_OF = {
	ru: g => rows(RU_NAMES).filter(r => g == null || r[0] == g).map(r => r[1]),
	ka: g => rows(GE_NAMES).filter(r => g == null || r[0] == g).map(r => r[1]),
};

const SURNAMES_OF = {
	ru: g => rows(RU_SURNAMES).map(r => g == 'female' ? ruFemale(r[0]) : r[0]),
	ka: () => rows(GE_SURNAMES).map(r => r[0]),
};

const _people = memo(key => {
	const [kind, locale, g, latin] = key.split('|');
	const gender = g || null;
	if (locale == 'en') return kind == 'name' ? G.name(gender) : G.surname();
	const list = (kind == 'name' ? NAMES_OF : SURNAMES_OF)[locale](gender);
	return pickGen(latin == '1' ? list.map(s => _toLatin(locale, s)) : list);
});

def('name', 'gender', function (p) {
	const { locale, latin } = _loc(p);
	return _people(`name|${locale}|${GENDERS.includes(p.gender) ? p.gender : ''}|${latin ? 1 : 0}`);
});

//gendered surnames for ru (Иванов / Иванова); en and ka: same form for all
def('family', 'gender', function (p) {
	const { locale, latin } = _loc(p);
	const g = locale == 'ru' && p.gender == 'female' ? 'female' : '';
	return _people(`family|${locale}|${g}|${latin ? 1 : 0}`);
});

//Russian patronymic: from father's name (or a random one), by gender
def('patronymic', 'gender', function (p) {
	const latin = _loc({ ...p, locale: 'ru' }).latin;
	const col = p.gender == 'female' ? 3 : 2;
	const male = rows(RU_NAMES).filter(r => r[0] == 'male');

	const of = father => {
		const row = male.find(r => r[1] == father);
		if (row) return row[col];
		//rule for names outside the list: consonant + ович / овна, -й -> -евич / -евна
		const f = String(father);
		const base = /[йь]$/.test(f) ? f.slice(0, -1) + 'е' : /[аяиыо]$/.test(f) ? f.slice(0, -1) + 'о' : f + 'о';
		return base + (col == 3 ? 'вна' : 'вич');
	};

	const fix = s => latin ? ruIcao(s) : s;
	if (p.father != null) return lit(fix(of(p.father)));
	return pickGen(male.map(r => fix(r[col])));
});

def('age', 'group', function (p, raw) {
	if (typeof raw == 'string' && !AGES[raw]) p = { birthdate: raw };
	if (typeof raw == 'number') p = { min: raw, max: raw }; //{age:40} -> exactly 40

	if (p.birthdate != null) {
		const b = toMs(p.birthdate);
		return value(r => ageAt(b, r._t(p.now)), 3);
	}

	const [a, b] = AGES[p.group ?? 'adult'] ?? _err(`Invalid age group: ${p.group}`);
	return rangeGen(p.min ?? a, p.max ?? b);
});

const _age = C.age.c.call.bind(C.age.c);

def('birthdate', 'age', function (p) {
	const age = p.age == null ? _age(this, {}) : null;

	return value(r => {
		const now = day(r._t(p.now));
		const a = p.age ?? age.run(r);
		return ymd(new Date(days(r, addYears(now, -(a + 1)) + DAY, addYears(now, -a))));
	}, 10);
});

def('education', 'age', function (p) {
	const age = p.age == null ? _age(this, {}) : null;

	return value(r => {
		const a = p.age ?? age.run(r);
		if (a < 6) return 'none';
		if (a < 12) return 'primary';
		if (a < 18) return 'secondary';
		const opts = EDUCATION.filter(([, min]) => a >= min);
		let w = rnd(r, 1, opts.reduce((s, [, , x]) => s + x, 0));
		return opts.find(([, , x]) => (w -= x) <= 0)[0];
	});
});

//country by region; format: name / alpha2 / alpha3
def('country', 'region', function (p) {
	const regions = _list(p.region, T.regions());
	regions.forEach(r => T.regions().includes(r) || _err(`Invalid region: ${r} (${T.regions().join(', ')})`));
	const f = p.format ?? 'name';
	if (!['name', 'alpha2', 'alpha3'].includes(f)) _err(`Invalid format: ${f}`);
	const list = T.countries().filter(c => regions.includes(c.region));
	return pickGen(list.map(c => f == 'alpha2' ? c.alpha2 : f == 'alpha3' ? T.alpha3().get(c.alpha2) : c.name));
});

//city of a country; RU / GE with script native or region (ISO 3166-2 code): native names by region
def('city', 'country', function (p) {
	const c = p.country == null ? null : _country(p.country).alpha2;
	if ((c == 'RU' || c == 'GE') && (p.region != null || p.script != null)) {
		const list = p.region == null ? SUB[c]() : [_sub(c, p.region)];
		const cities = list.flatMap(x => x.cities);
		return pickGen(p.script == 'latin' ? cities.map(s => _toLatin(c == 'RU' ? 'ru' : 'ka', s)) : cities);
	}
	if (p.region != null) _err('region works only for RU / GE');
	return G.city(c);
});
def('street', null, function () { return G.street() });
def('postcode', 'country', function (p) { return G.postcode(p.country == null ? null : _country(p.country).alpha2) });

//'+49 151 23456789' (US / CA: fictional 555-01xx)
def('phone', 'country', function (p) { return G.phone(p.country == null ? null : _country(p.country).alpha2) });

def('username', 'first', function (p) {
	const slug = s => String(s).normalize('NFD').toLowerCase().replace(/[^a-z0-9]/g, '');
	const first = G.name(null), last = G.surname(), n = rangeGen(1, 99);

	return value(r => {
		const parts = [p.first ?? first.run(r), p.last ?? last.run(r)].map(slug).filter(Boolean);
		return parts.join(p.sep ?? '_') + (G.bool.run(r) ? n.run(r) : '');
	});
});

//account registration: from (default 10 years ago) .. now, not before birthdate + minAge (13)
def('registered', 'birthdate', function (p) {
	return value(r => {
		const now = r._t(p.now);
		let lo = p.from != null ? toMs(p.from) : addYears(now, -10);
		if (p.birthdate != null) lo = Math.max(lo, addYears(toMs(p.birthdate), p.minAge ?? 13));
		return datetime(rnd(r, Math.ceil(Math.min(lo, now)), Math.floor(now)), null, false);
	}, 20);
});

def('lastLogin', 'registered', function (p) {
	return value(r => {
		const now = r._t(p.now);
		const lo = p.registered == null ? addYears(now, -1) : toMs(p.registered);
		return datetime(rnd(r, Math.ceil(Math.min(lo, now)), Math.floor(now)), null, false);
	}, 20);
});

def('passportNumber', 'country', function (p) {
	return fill(p.country == null ? 'AA#######' : _country(p.country).passport);
});

//ICAO 9303 MRZ
def('mrz', 'format', function (p) {
	const f = p.format ?? 'td3';
	if (!['td1', 'td2', 'td3'].includes(f)) _err(`Invalid format: ${f}`);

	const gender = C.gender.c.call(this, {}), fam = G.surname(), birth = C.birthdate.c.call(this, {});
	const country = C.country.c.call(this, { format: 'alpha2' });
	const number = fill(f == 'td3' ? 'A########' : 'CCCCCCCCC');

	return value(r => {
		const g = p.gender ?? gender.run(r);
		const issuer = _alpha3(p.issuer ?? p.country ?? country.run(r));
		const now = r.clock();

		const lines = MRZ.build(f, {
			type: p.type ?? (f == 'td3' ? 'P' : 'I'),
			issuer,
			nationality: p.nationality == null ? issuer : _alpha3(p.nationality),
			number: p.number ?? number.run(r),
			last: p.last ?? fam.run(r),
			first: p.first ?? G.name(GENDERS.includes(g) ? g : null).run(r),
			sex: MRZ.sex(g),
			birthdate: p.birthdate ?? birth.run(r),
			expires: p.expires ?? ymd(new Date(days(r, now + DAY, addYears(now, 10)))),
			optional: p.optional,
			optional2: p.optional2,
		});

		return p.join == null ? lines : lines.join(p.join);
	});
});

//valid document: 10 years (5 if issued under 16)
const _doc = function (p, format, type, number) {
	const gender = C.gender.c.call(this, {}), fam = G.surname();
	const anyCountry = pickGen(T.countries());

	return value(r => {
		const now = day(r._t(p.now));
		const c = _country(p.country) ?? anyCountry.run(r);
		const birth = toMs(p.birthdate ?? C.birthdate.c.call(this, { now }).run(r));
		const g = p.gender ?? gender.run(r);
		//native names for RU / GE: Иванова Мария, MRZ transliterated by ICAO 9303 / the national system
		const loc = c.alpha2 == 'RU' ? 'ru' : c.alpha2 == 'GE' ? 'ka' : 'en';
		const gg = GENDERS.includes(g) ? g : '';
		const last = p.last ?? _people(`family|${loc}|${loc == 'ru' && gg == 'female' ? 'female' : ''}|0`).run(r);
		const first = p.first ?? _people(`name|${loc}|${gg}|0`).run(r);

		let issued = days(r, Math.max(birth, addYears(now, -10) + DAY), now);
		if (ageAt(birth, issued) < 16 && issued <= addYears(now, -5))
			issued = days(r, Math.max(birth, addYears(now, -5) + DAY), now);

		const doc = {
			number: p.number ?? number(c).run(r),
			country: T.alpha3().get(c.alpha2),
			surname: last,
			givenNames: first,
			sex: MRZ.sex(g),
			birthdate: ymd(new Date(birth)),
			issued: ymd(new Date(issued)),
			expires: ymd(new Date(addYears(issued, ageAt(birth, issued) < 16 ? 5 : 10) - DAY)),
		};

		if (p.mrz ?? true)
			doc.mrz = MRZ.build(format, {
				type, issuer: _alpha3(doc.country), nationality: _alpha3(doc.country), number: doc.number,
				last, first, sex: doc.sex, birthdate: doc.birthdate, expires: doc.expires,
			});

		return doc;
	});
};

def('passport', 'country', function (p) { return _doc.call(this, p, 'td3', 'P', c => fill(c.passport)) });

def('idcard', 'country', function (p) {
	const f = p.format ?? 'td1';
	if (f != 'td1' && f != 'td2') _err(`Invalid format: ${f}`);
	return _doc.call(this, p, f, 'I', () => fill('CCCCCCCCC'));
});

//card number (Luhn valid) by network
def('cardNumber', 'network', function (p) {
	const cards = T.cards();
	const nets = _list(p.network, Object.keys(cards));
	nets.forEach(n => cards[n] || _err(`Invalid network: ${n}`));

	return oneOf(nets.map(n => {
		const { ranges, length } = cards[n];
		return oneOf(ranges.map(([a, b]) => checked(seq(rangeGen(a, b), chars(D09, length - String(a).length - 1)), CK.luhn)));
	}));
});

//'MM/YY', 1..60 months ahead
def('cardExpiry', 'now', function (p) {
	return value(r => {
		const d = new Date(r._t(p.now));
		d.setUTCDate(1);
		d.setUTCMonth(d.getUTCMonth() + rnd(r, 1, 60));
		return `${p2(d.getUTCMonth() + 1)}/${p2(d.getUTCFullYear() % 100)}`;
	}, 5);
});

def('cvv', 'network', function (p) { return chars(D09, p.network == 'amex' ? 4 : 3) });

def('card', 'network', function (p) {
	const net = pickGen(_list(p.network, Object.keys(T.cards())));
	const num = memo(n => C.cardNumber.c.call(this, n));
	const exp = C.cardExpiry.c.call(this, { now: p.now });
	const first = G.name(null), last = G.surname();

	return value(r => {
		const network = net.run(r);
		return {
			network,
			number: num(network).run(r),
			expiry: exp.run(r),
			cvv: chars(D09, network == 'amex' ? 4 : 3).run(r),
			holder: String(p.holder ?? `${first.run(r)} ${last.run(r)}`).toUpperCase(),
		};
	});
});

//Russian / Georgian profiles: native names, region-linked city, plate, documents
const PERSON = {
	ru: p => ({
		id: '{uuid}',
		gender: '{gender}',
		lastName: '{family:gender=#gender:locale=ru}',
		firstName: '{name:gender=#gender:locale=ru}',
		patronymic: '{patronymic:#gender}',
		fullName: '{#lastName} {#firstName} {#patronymic}',
		age: p.age == null ? '{age}' : `{age:${p.age}}`,
		birthdate: '{birthdate:#age}',
		address: {
			region: p.region == null ? '{region:RU}' : _sub('RU', p.region).code,
			city: '{city:country=RU:region=#region}',
			postcode: '{postcode:RU}',
		},
		phone: '{phone:RU}',
		snils: '{snils}',
		inn: '{inn:type=person:region=#address.region}',
		passport: '{ruPassport:region=#address.region:birthdate=#birthdate:last=#lastName:first=#firstName:patronymic=#patronymic:gender=#gender}',
		foreignPassport: '{passport:country=RU:birthdate=#birthdate:last=#lastName:first=#firstName:gender=#gender}',
		plate: '{plate:country=RU:region=#address.region}',
		card: '{card:network=mir:holder=#fullName}',
	}),
	ka: p => ({
		id: '{uuid}',
		gender: '{gender}',
		firstName: '{name:gender=#gender:locale=ka}',
		lastName: '{family:locale=ka}',
		fullName: '{#firstName} {#lastName}',
		age: p.age == null ? '{age}' : `{age:${p.age}}`,
		birthdate: '{birthdate:#age}',
		address: {
			region: p.region == null ? '{region:GE}' : _sub('GE', p.region).code,
			city: '{city:country=GE:region=#region}',
			postcode: '{postcode:GE}',
		},
		phone: '{phone:GE}',
		idcard: '{geIdcard:birthdate=#birthdate:last=#lastName:first=#firstName:gender=#gender}',
		passport: '{passport:country=GE:birthdate=#birthdate:last=#lastName:first=#firstName:gender=#gender}',
		plate: '{plate:GE}',
	}),
};

//full profile: object() schema with # references, compiled once; locale en (default) | ru | ge
def('person', 'region', function (p) {
	const { locale } = _loc(p);

	if (locale != 'en') {
		const g = new this.object(PERSON[locale](p));
		return value(() => g());
	}

	const schema = {
		id: '{uuid}',
		gender: '{gender}',
		firstName: '{name:#gender}',
		lastName: '{family:#gender}',
		fullName: '{#firstName} {#lastName}',
		age: p.age == null ? '{age}' : `{age:${p.age}}`,
		birthdate: '{birthdate:#age}',
		education: '{education:#age}',
		address: {
			country: p.region == null ? '{country}' : `{country:${p.region}}`,
			city: '{city:#country}',
			street: '{street}',
			postcode: '{postcode:#country}',
		},
		phone: '{phone:#address.country}',
		username: '{username:first=#firstName:last=#lastName}',
		email: '{email:first=#firstName:last=#lastName}',
		registered: '{registered:#birthdate}',
		lastLogin: '{lastLogin:#registered}',
		passport: '{passport:country=#address.country:birthdate=#birthdate:first=#firstName:last=#lastName:gender=#gender}',
		card: '{card:holder=#fullName}',
	};

	const g = new this.object(schema);
	return value(() => g());
});

//================= Russia / Georgia =================

const _ccOf = (p, def = 'RU') => {
	const c = p.country == null ? def : _country(p.country).alpha2;
	if (c != 'RU' && c != 'GE') _err(`Only RU / GE: ${p.country}`);
	return c;
};

//subdivision: format code (ISO 3166-2, default) | name (native) | en
def('region', 'country', function (p) {
	const c = _ccOf(p);
	const f = p.format ?? 'code';
	if (!['code', 'name', 'en'].includes(f)) _err(`Invalid format: ${f}`);
	return pickGen(SUB[c]().map(r => r[f]));
});

const _ruRegion = (p, r, any) => p.region == null ? any.run(r) : _sub('RU', p.region);
const _base = reg => reg.plates[0].slice(-2); //base vehicle code = tax / division region code

const DIGITS = n => chars(D09, n);
const _nn = (lo, hi, w) => value(r => String(rnd(r, lo, hi)).padStart(w, '0'), w);

//vehicle plates: RU 'А123ВС 77' (only letters shared with Latin), GE 'AA-123-BB'
def('plate', 'country', function (p) {
	const c = _ccOf(p);
	const num = _nn(1, 999, 3);

	if (c == 'GE') return seq(chars(AZ, 2), '-', num, '-', chars(AZ, 2));

	const L = pickGen(RU_PLATE);
	const regions = p.region == null ? SUB.RU() : [_sub('RU', p.region)];
	const code = pickGen(regions.flatMap(x => x.plates));
	return seq(L, num, L, L, ' ', code);
});

//СНИЛС 'XXX-XXX-XXX YY' (numbers above 001-001-998 carry a check pair)
def('snils', null, function (p) {
	const body = _nn(1001999, 999999999, 9);
	const g = checked(body, CK.snils, { width: 2 });
	return p.format == 'digits' ? g : map(g, s => `${s.slice(0, 3)}-${s.slice(3, 6)}-${s.slice(6, 9)} ${s.slice(9)}`, 14);
});

const _anyRu = once(() => pickGen(SUB.RU()));

//region prefix (2 digits) of tax numbers: base vehicle code of the region
const _taxRegion = p => p.region == null ? pickGen([...new Set(SUB.RU().map(_base))]) : lit(_base(_sub('RU', p.region)));

//ИНН: type person (12 digits, default) | company (10 digits)
def('inn', 'type', function (p) {
	const t = p.type ?? 'person';
	if (t != 'person' && t != 'company') _err(`Invalid type: ${t} (person, company)`);
	const head = seq(_taxRegion(p), _nn(1, 99, 2));
	return t == 'person' ? checked(seq(head, DIGITS(6)), CK.inn12, { width: 2 }) : checked(seq(head, DIGITS(5)), CK.inn10);
});

//ОГРН (13, company) / ОГРНИП (15, ip): sign + year + region + number + check
def('ogrn', 'type', function (p) {
	const t = p.type ?? 'company';
	if (t != 'company' && t != 'ip') _err(`Invalid type: ${t} (company, ip)`);
	const year = value(r => String(rnd(r, 2, new Date(r.clock()).getUTCFullYear() % 100)).padStart(2, '0'), 2);
	return t == 'company'
		? checked(seq(pickGen(['1', '5']), year, _taxRegion(p), DIGITS(7)), CK.ogrn)
		: checked(seq('3', year, _taxRegion(p), DIGITS(9)), CK.ogrnip);
});

//КПП: region + inspection + reason 01 + number
def('kpp', null, function (p) { return seq(_taxRegion(p), _nn(1, 99, 2), '01', DIGITS(3)) });

//полис ОМС: 16 digits (format only; the check digit is not computed)
def('oms', null, function () { return DIGITS(16) });

//БИК: 04 + OKATO region + 2 digits + 3 digits (050..999)
def('bik', 'region', function (p) {
	const ok = p.region == null ? pickGen([...new Set(SUB.RU().map(x => x.okato))]) : lit(_sub('RU', p.region).okato);
	return seq('04', ok, DIGITS(2), _nn(50, 999, 3));
});

//settlement account with the key for the BIK; type person (40817 810, default) | company (40702 810), RUB
def('account', 'bik', function (p) {
	const bik = p.bik == null ? C.bik.c.call(this, {}) : lit(String(p.bik));
	const rest = DIGITS(11);
	const t = p.type ?? 'person';
	if (t != 'person' && t != 'company') _err(`Invalid type: ${t} (person, company)`);
	const acc = t == 'person' ? '40817810' : '40702810';
	return value(r => {
		const b = bik.run(r), a = acc + '0' + rest.run(r);
		if (!/^\d{9}$/.test(b)) _err(`Invalid BIK: ${b}`);
		const k = CK.accountKey(b.slice(6), a);
		return a.slice(0, 8) + (isInvalid() ? corrupt(k) : k) + a.slice(9);
	}, 20);
});

//correspondent account 30101 810 K 00000000 + last 3 BIK digits
def('corrAccount', 'bik', function (p) {
	const bik = p.bik == null ? C.bik.c.call(this, {}) : lit(String(p.bik));
	return value(r => {
		const b = bik.run(r);
		if (!/^\d{9}$/.test(b)) _err(`Invalid BIK: ${b}`);
		const a = '30101810' + '0' + '00000000' + b.slice(6);
		const k = CK.accountKey('0' + b.slice(4, 6), a);
		return a.slice(0, 8) + (isInvalid() ? corrupt(k) : k) + a.slice(9);
	}, 20);
});

//водительское удостоверение 'NN NN NNNNNN' (region + 2 digits + number), look-alike
def('driverLicense', 'region', function (p) { return seq(_taxRegion(p), ' ', DIGITS(2), ' ', DIGITS(6)) });

//СТС / ПТС 'NN AA NNNNNN' (letters shared with Latin), look-alike
const _vehicleDoc = () => seq(DIGITS(2), ' ', pickGen(RU_PLATE), pickGen(RU_PLATE), ' ', DIGITS(6));
def('sts', null, function () { return _vehicleDoc() });
def('pts', null, function () { return _vehicleDoc() });

//Russian internal passport: issued at 14, replaced at 20 and 45; series = OKATO + year of issue; PNRUS MRZ
def('ruPassport', 'region', function (p) {
	const gender = C.gender.c.call(this, {}), birth = C.birthdate.c.call(this, {});
	const any = _anyRu(), num = DIGITS(6), div = _nn(1, 999, 3), kind = pickGen(['0', '1', '2', '3']);

	return value(r => {
		const now = day(r._t(p.now));
		const reg = _ruRegion(p, r, any);
		const b = toMs(p.birthdate ?? birth.run(r));
		const age = ageAt(b, now);
		if (age < 14) _err(`No internal passport under 14 (age ${age})`);

		const from = addYears(b, age >= 45 ? 45 : age >= 20 ? 20 : 14);
		const issued = days(r, from, now);
		const g = p.gender ?? gender.run(r);
		const gg = GENDERS.includes(g) ? g : 'male';
		const last = p.last ?? _people(`family|ru|${gg == 'female' ? 'female' : ''}|0`).run(r);
		const first = p.first ?? _people(`name|ru|${gg}|0`).run(r);
		const patronymic = p.patronymic ?? C.patronymic.c.call(this, { gender: gg }).run(r);

		const series = reg.okato + String(new Date(issued).getUTCFullYear() % 100).padStart(2, '0');
		const number = num.run(r);
		const division = `${_base(reg)}${kind.run(r)}-${div.run(r)}`;

		const doc = {
			series, number, region: reg.code,
			surname: last, givenNames: first, patronymic,
			sex: MRZ.sex(gg) == 'F' ? 'Ж' : 'М',
			birthdate: ymd(new Date(b)),
			issued: ymd(new Date(issued)),
			division,
		};

		if (p.mrz ?? true)
			doc.mrz = MRZ.buildRu({ series, number, last, first, patronymic, birthdate: doc.birthdate, sex: MRZ.sex(gg), issued: doc.issued, division });

		return doc;
	});
});

//Georgian personal number: 11 digits (look-alike, no public check digit)
def('gePersonalNumber', null, function () { return seq(_nn(1, 62, 2), DIGITS(9)) });

//Georgian ID card: TD1 MRZ with the personal number in the optional field
def('geIdcard', null, function (p) {
	const doc = _doc.call(this, { ...p, country: 'GE', mrz: false }, 'td1', 'I', () => fill('##AA#####'));
	const pn = C.gePersonalNumber.c.call(this, {});

	return value(r => {
		const d = doc.run(r);
		d.personalNumber = p.personalNumber ?? pn.run(r);
		if (p.mrz ?? true)
			d.mrz = MRZ.build('td1', {
				type: 'ID', issuer: 'GEO', nationality: 'GEO', number: d.number, last: d.surname, first: d.givenNames,
				sex: d.sex, birthdate: d.birthdate, expires: d.expires, optional: d.personalNumber,
			});
		return d;
	});
});

//================= telecom / post =================

const _cc2 = p => p.country == null ? null : _country(p.country).alpha2;
const _mccOf = c => MCC[c] ?? _err(`No MCC for country: ${c}`);

//IMEI: TAC (8, '35' + 6, look-alike) + serial (6) + Luhn
def('imei', null, function () { return checked(seq('35', DIGITS(12)), CK.luhn) });

//ICCID: 89 + E.164 country code + issuer + account, 19 digits with Luhn
def('iccid', 'country', function (p) {
	const one = c => checked(seq('89', c.code, DIGITS(16 - c.code.length)), CK.luhn);
	const c = _cc2(p);
	return c == null ? oneOf(T.countries().map(one)) : one(_country(c));
});

//IMSI: MCC (E.212) + MNC (2, 3 for US / CA / MX / IN) + MSIN, 15 digits
def('imsi', 'country', function (p) {
	const one = c => seq(_mccOf(c), DIGITS(MNC3.has(c) ? 3 : 2), DIGITS(MNC3.has(c) ? 9 : 10));
	const c = _cc2(p);
	return c == null ? oneOf(Object.keys(MCC).map(one)) : one(c);
});

//UPU S10 tracking number 'RA123456785RU': service + 8 digits + check + ISO 3166 alpha-2
def('s10', 'country', function (p) {
	const svc = pickGen(_list(p.service, S10_SERVICE).map(s => /^[A-Z]{2}$/.test(s) ? s : _err(`Invalid service: ${s}`)));
	const cc = p.country == null ? column(ISO3166, 'alpha2').gen() : lit(_country(p.country).alpha2);
	return seq(svc, checked(DIGITS(8), CK.s10), cc);
});

//================= companies =================

//company: locale en (default, country from countries) | ru | ka; linked fields share one region
def('company', 'locale', function (p) {
	const { locale } = _loc(p);
	const ifs = p.invalid ? { invalid: true } : {};

	if (locale == 'ru') {
		const brand = seq(pickGen(CO.RU_PREFIX), pickGen(CO.RU_ROOT));
		const form = pickGen(CO.RU_FORMS), okved = pickGen(CO.OKVED), gender = C.gender.c.call(this, {});
		const any = _anyRu();
		const forRegion = memo(code => ({
			inn: C.inn.c.call(this, { type: 'company', region: code, ...ifs }),
			kpp: C.kpp.c.call(this, { region: code }),
			ogrn: C.ogrn.c.call(this, { type: 'company', region: code, ...ifs }),
			bik: C.bik.c.call(this, { region: code }),
			city: C.city.c.call(this, { country: 'RU', region: code }),
		}));
		const postcode = G.postcode('RU'), phone = G.phone('RU');

		return value(r => {
			const reg = p.region == null ? any.run(r) : _sub('RU', p.region);
			const g = forRegion(reg.code);
			const name = brand.run(r), [short, full] = form.run(r), [code, activity] = okved.run(r);
			const bik = g.bik.run(r);
			const sex = gender.run(r);
			const lat = ruIcao(name).toLowerCase();

			return {
				name: `${short} «${name}»`,
				fullName: `${full} «${name}»`,
				legalForm: short,
				inn: g.inn.run(r),
				kpp: g.kpp.run(r),
				ogrn: g.ogrn.run(r),
				okved: { code, name: activity },
				address: { region: reg.code, city: g.city.run(r), postcode: postcode.run(r) },
				bank: {
					bik,
					account: C.account.c.call(this, { bik, type: 'company', ...ifs }).run(r),
					corrAccount: C.corrAccount.c.call(this, { bik, ...ifs }).run(r),
				},
				director: {
					lastName: _people(`family|ru|${sex == 'female' ? 'female' : ''}|0`).run(r),
					firstName: _people(`name|ru|${sex}|0`).run(r),
					patronymic: C.patronymic.c.call(this, { gender: sex }).run(r),
				},
				phone: phone.run(r),
				email: `info@${lat}.example`, //RFC 2606 reserved TLD: never a real site
				website: `https://${lat}.example`,
			};
		});
	}

	if (locale == 'ka') {
		const brand = seq(pickGen(CO.KA_BRAND_PREFIX), pickGen(CO.KA_BRAND_ROOT));
		const form = pickGen(CO.KA_FORMS), any = pickGen(SUB.GE()), gender = C.gender.c.call(this, {});
		const code = DIGITS(9), iban = C.iso13616.c.call(this, { country: 'GE', ...ifs });
		const postcode = G.postcode('GE'), phone = G.phone('GE');

		return value(r => {
			const reg = p.region == null ? any.run(r) : _sub('GE', p.region);
			const name = brand.run(r), [short, full] = form.run(r), sex = gender.run(r);
			return {
				name: `${short} „${name}“`,
				fullName: `${full} „${name}“`,
				legalForm: short,
				identificationCode: code.run(r), //9 digits, look-alike
				address: { region: reg.code, city: pickGen(reg.cities).run(r), postcode: postcode.run(r) },
				iban: iban.run(r),
				director: {
					firstName: _people(`name|ka|${sex}|0`).run(r),
					lastName: _people('family|ka||0').run(r),
				},
				phone: phone.run(r),
				email: `info@${name.toLowerCase()}.example`,
				website: `https://${name.toLowerCase()}.example`,
			};
		});
	}

	//en
	const c = p.country == null ? null : _country(p.country).alpha2;
	const any = pickGen(T.countries());
	const style = pickGen([0, 1]);
	const fam = G.surname(), ind = pickGen(CO.EN_INDUSTRY), pre = pickGen(CO.EN_PREFIX), root = pickGen(CO.EN_ROOT), suf = pickGen(CO.EN_SUFFIX);
	const first = G.name(null), street = G.street(), ein = seq(DIGITS(2), '-', DIGITS(7));

	return value(r => {
		const country = c == null ? any.run(r) : _country(c);
		const industry = ind.run(r);
		const base = style.run(r) ? `${fam.run(r)} ${industry}` : `${pre.run(r)}${root.run(r)}`;
		const suffix = suf.run(r);
		const domain = base.toLowerCase().replace(/[^a-z0-9]/g, '') + '.example.com';

		const o = {
			name: `${base} ${suffix}`,
			legalForm: suffix,
			industry,
			country: country.name,
			address: { city: G.city(country.alpha2).run(r), street: street.run(r), postcode: G.postcode(country.alpha2).run(r) },
			phone: G.phone(country.alpha2).run(r),
			email: `info@${domain}`,
			website: `https://${domain}`,
			contact: `${first.run(r)} ${fam.run(r)}`,
		};

		if (country.alpha2 == 'US') o.ein = ein.run(r); //look-alike EIN
		return o;
	});
});

//================= web / geo =================

//User-Agent: browser chrome | edge | firefox | safari, os windows | macos | linux | android | ios (only real pairs)
def('userAgent', 'browser', function (p) {
	const bs = _list(p.browser, Object.keys(UA));
	bs.forEach(b => UA[b] || _err(`Invalid browser: ${b} (${Object.keys(UA).join(', ')})`));
	const oss = p.os == null ? null : _list(p.os);

	const pairs = bs.flatMap(b => Object.keys(UA[b].os).filter(o => !oss || oss.includes(o)).map(o => [b, o]));
	if (!pairs.length) _err(`No User-Agent for browser ${bs.join(', ')} on ${oss.join(', ')}`);

	return oneOf(pairs.map(([b, o]) => {
		const [lo, hi] = UA[b].versions, tpl = UA[b].os[o];
		return value(r => {
			const v = rnd(r, lo, hi), m = rnd(r, 0, 6);
			return tpl.replaceAll('{v}', v).replaceAll('{m}', m);
		}, 160);
	}));
});

//point near a city centre, uniform in a disk of radius km (default 10)
//format object { lat, lon } (default) | decimal 'lat,lon' | iso6709
def('geo', 'country', function (p) {
	const all = records(GEO_CITIES);
	let list = p.country == null ? all : all.filter(c => c.country == _country(p.country).alpha2);
	if (p.city != null) list = list.filter(c => c.city.toLowerCase() == String(p.city).toLowerCase());
	if (!list.length) _err(`No city centre for ${p.city ?? ''} ${p.country ?? ''}`.trim());

	const km = p.radius ?? 10, pr = p.precision ?? 6, f = p.format ?? 'object';
	if (!(km >= 0)) _err(`Invalid radius: ${p.radius}`);
	if (!['object', 'decimal', 'iso6709'].includes(f)) _err(`Invalid format: ${f}`);

	const centre = pickGen(list);
	const deg = (v, w) => (v < 0 ? '-' : '+') + Math.abs(v).toFixed(pr).padStart(w + (pr ? pr + 1 : 0), '0');

	return value(r => {
		const c = centre.run(r);
		const d = km * Math.sqrt(G.f53.run(r)), a = 2 * Math.PI * G.f53.run(r);
		const lat = +c.lat + d * Math.cos(a) / 111.32;
		const lon = +c.lon + d * Math.sin(a) / (111.32 * Math.cos(+c.lat * Math.PI / 180));
		const L = +lat.toFixed(pr), O = +(((lon + 540) % 360) - 180).toFixed(pr);
		return f == 'decimal' ? `${L},${O}` : f == 'iso6709' ? deg(L, 2) + deg(O, 3) + '/' : { lat: L, lon: O, city: c.city, country: c.country };
	});
});

//================= devices =================

//serial numbers: LOOK-ALIKE formats by vendor (not real, not valid)
def('serial', 'vendor', function (p) {
	const all = records(SERIALS);
	const vs = p.vendor == null ? all.map(x => x.vendor) : _list(p.vendor).map(v => String(v).toLowerCase());
	return oneOf(vs.map(v => {
		const row = all.find(x => x.vendor == v) ?? _err(`Unknown vendor: ${v} (${all.map(x => x.vendor).join(', ')})`);
		return oneOf(row.patterns.split(',').map(s => fill(s.trim())));
	}));
});

//-------------------
// aliases (same compiler)
//-------------------
for (const [alias, target] of Object.entries({
	mac: 'rfc7042', ipv4: 'rfc791', ipv6: 'rfc4291', uuid: 'rfc9562',
	base64: 'rfc4648', hostname: 'rfc1123', email: 'rfc5322', port: 'rfc6335',
	datetime: 'rfc3339', currency: 'iso4217', language: 'iso639',
	surname: 'family', dob: 'birthdate',
	iban: 'iso13616', lei: 'iso17442', bic: 'iso9362', isbn: 'iso2108', ean: 'iso15420',
	vin: 'iso3779', isin: 'iso6166', ascii: 'ansix34', ecma48: 'ansix364', state: 'incits38',
}))
	C[alias] = C[target];

class rndez extends rndim {
	//time: null / 'now' -> clock(), date / ms -> ms (validated)
	_t(x) {
		return x == null || x === 'now' ? this.clock() : toMs(x);
	}
}

install(rndez, C);

export default rndez;
export { rndez, prng };
