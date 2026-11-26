//-------------------
// check digits over UTF-16 code units: (buf, from, to) -> string
//-------------------
// used as computed slots after the body is written into the sink;
// string versions (s) for user validation: luhn.of('7992739871') -> '3'

import { C6346 } from './iso6346-constants.js';
import { VIN_VAL, VIN_W } from './vin-constants.js';

//'0'-'9' -> 0..9, 'A'-'Z' -> 10..35
const v36 = c => c <= 57 ? c - 48 : c - 55;

const _of = f => s => {
	const u = new Uint16Array(s.length);
	for (let i = 0; i < s.length; ++i) u[i] = s.charCodeAt(i);
	return f(u, 0, u.length);
};

//Luhn (cards, IMEI)
const luhn = (buf, from, to) => {
	let sum = 0;
	for (let i = to - 1, k = 0; i >= from; --i, ++k) {
		let d = buf[i] - 48;
		if (k % 2 == 0 && (d *= 2) > 9) d -= 9;
		sum += d;
	}
	return String((10 - sum % 10) % 10);
};

//Luhn over letters expanded to two digits (ISIN)
const luhnAlnum = (buf, from, to) => {
	let s = '';
	for (let i = from; i < to; ++i) s += v36(buf[i]);
	return luhn.of(s);
};

//GTIN: EAN-8 / EAN-13 / ISBN-13
const gtin = (buf, from, to) => {
	let sum = 0;
	for (let i = to - 1, k = 0; i >= from; --i, ++k) sum += (buf[i] - 48) * (k % 2 == 0 ? 3 : 1);
	return String((10 - sum % 10) % 10);
};

//ISO 7064 MOD 97-10 remainder (letters are two digits)
const mod97rem = (buf, from, to, rem = 0) => {
	for (let i = from; i < to; ++i) {
		const v = v36(buf[i]);
		rem = (v >= 10 ? rem * 100 + v : rem * 10 + v) % 97;
	}
	return rem;
};

//MOD 97-10 check pair: 98 - (s + '00') mod 97
const mod97 = (buf, from, to) => String(98 - (mod97rem(buf, from, to) * 100 % 97)).padStart(2, '0');

//ISO 7064 MOD 11-2 (ORCID, ISNI)
const mod112 = (buf, from, to) => {
	let t = 0;
	for (let i = from; i < to; ++i) t = (t + buf[i] - 48) * 2 % 11;
	const r = (12 - t) % 11;
	return r == 10 ? 'X' : String(r);
};

//ISO 6346 container
const iso6346 = (buf, from, to) => {
	let sum = 0;
	for (let i = from; i < to; ++i) {
		const c = String.fromCharCode(buf[i]);
		sum += (C6346[c] ?? +c) * 2 ** (i - from);
	}
	return String(sum % 11 % 10);
};

//ISO 3779 VIN check (17 chars, position 9 ignored by weight 0)
const vin = (buf, from) => {
	let sum = 0;
	for (let i = 0; i < 17; ++i) {
		const c = String.fromCharCode(buf[from + i]);
		sum += (VIN_VAL[c] ?? +c) * VIN_W[i];
	}
	const r = sum % 11;
	return r == 10 ? 'X' : String(r);
};

//ABA RTN (8 digits -> 9th)
const aba = (buf, from) => {
	const d = i => buf[from + i] - 48;
	const s = 3 * (d(0) + d(3) + d(6)) + 7 * (d(1) + d(4) + d(7)) + d(2) + d(5);
	return String((10 - s % 10) % 10);
};

//ISBN-10
const isbn10 = (buf, from, to) => {
	let sum = 0;
	for (let i = from; i < to; ++i) sum += (buf[i] - 48) * (10 - (i - from));
	const r = (11 - sum % 11) % 11;
	return r == 10 ? 'X' : String(r);
};

//ICAO 9303: weights 7 3 1, A = 10 .. Z = 35, '<' = 0
const mrz = (buf, from, to) => {
	let sum = 0;
	for (let i = from; i < to; ++i) {
		const c = buf[i];
		sum += (c == 60 ? 0 : v36(c)) * [7, 3, 1][(i - from) % 3];
	}
	return String(sum % 10);
};

//-------------------
// Russia
//-------------------
const _w = (buf, from, w) => w.reduce((s, x, i) => s + (buf[from + i] - 48) * x, 0);

//СНИЛС: 9 digits -> 2 check digits (sum of digit * (9 - i); < 100 as is, 100 / 101 -> 00, else mod 101)
const snils = (buf, from) => {
	let s = _w(buf, from, [9, 8, 7, 6, 5, 4, 3, 2, 1]);
	if (s > 101) s %= 101;
	return s == 100 || s == 101 ? '00' : String(s).padStart(2, '0');
};

//ИНН organization: 9 digits -> 1
const inn10 = (buf, from) => String(_w(buf, from, [2, 4, 10, 3, 5, 9, 4, 6, 8]) % 11 % 10);

//ИНН person: 10 digits -> 2 (the 11th digit takes part in the 12th)
const inn12 = (buf, from) => {
	const a = _w(buf, from, [7, 2, 4, 10, 3, 5, 9, 4, 6, 8]) % 11 % 10;
	const b = (_w(buf, from, [3, 7, 2, 4, 10, 3, 5, 9, 4, 6]) + a * 8) % 11 % 10;
	return `${a}${b}`;
};

const _modN = (buf, from, to, n) => {
	let r = 0;
	for (let i = from; i < to; ++i) r = (r * 10 + buf[i] - 48) % n;
	return r;
};

//ОГРН: 12 digits -> (mod 11) mod 10
const ogrn = (buf, from, to) => String(_modN(buf, from, to, 11) % 10);

//ОГРНИП: 14 digits -> (mod 13) mod 10
const ogrnip = (buf, from, to) => String(_modN(buf, from, to, 13) % 10);

//bank account key (Bank of Russia): 3 control digits + 20 account digits, weights 7 1 3, key = account digit 9
//control: last 3 BIK digits (settlement account) or '0' + BIK digits 5-6 (correspondent account)
const accountKey = (control, account) => {
	const s = control + account.slice(0, 8) + '0' + account.slice(9);
	let sum = 0;
	for (let i = 0; i < 23; ++i) sum += (s.charCodeAt(i) - 48) * [7, 1, 3][i % 3] % 10;
	return String(sum % 10 * 3 % 10);
};

//UPU S10: 8 digits, weights 8 6 4 2 3 5 9 7, 11 - sum mod 11 (10 -> 0, 11 -> 5)
const s10 = (buf, from) => {
	const c = 11 - _w(buf, from, [8, 6, 4, 2, 3, 5, 9, 7]) % 11;
	return String(c == 10 ? 0 : c == 11 ? 5 : c);
};

for (const f of [luhn, luhnAlnum, gtin, mod97, mod112, iso6346, vin, aba, isbn10, mrz, snils, inn10, inn12, ogrn, ogrnip, s10])
	f.of = _of(f);

mod97rem.of = _of(mod97rem);

export {
	luhn, luhnAlnum, gtin, mod97, mod97rem, mod112, iso6346, vin, aba, isbn10, mrz, v36,
	snils, inn10, inn12, ogrn, ogrnip, accountKey, s10,
};
