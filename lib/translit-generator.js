//-------------------
// transliteration: Russian (ICAO 9303 / internal passport MRZ), Georgian (national 2002)
//-------------------

import { RU_ICAO, RU_MRZ, GE_LATIN } from './translit-constants.js';

const CYR = /[Ѐ-ӿ]/;
const GEO = /[ა-ჿ]/;
const LOWER = /\p{Ll}/u;

//Russian -> Latin by ICAO 9303, case kept: 'Щукин' -> 'Shchukin', 'ЩУКИН' -> 'SHCHUKIN'
const ruIcao = s => {
	const a = [...String(s)];
	let out = '';

	for (let i = 0; i < a.length; ++i) {
		const c = a[i], u = c.toUpperCase(), t = RU_ICAO[u];
		if (t === undefined) { out += c; continue }
		if (c != u) out += t.toLowerCase();
		else out += a[i + 1] && LOWER.test(a[i + 1]) ? t.slice(0, 1) + t.slice(1).toLowerCase() : t;
	}

	return out;
};

//Russian -> internal passport MRZ chars (upper case, one char per letter)
const ruMrz = s => [...String(s).toUpperCase()].map(c => RU_MRZ[c] ?? c).join('');

//Georgian -> Latin, national system; apostrophes optional (dropped in documents / MRZ)
const geLatin = (s, apostrophes = true) => {
	const t = [...String(s)].map(c => GE_LATIN[c] ?? c).join('');
	return apostrophes ? t : t.replace(/'/g, '');
};

//name case for Latin output: 'giorgi' -> 'Giorgi'
const title = s => s.replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

//any script -> Latin (Cyrillic: ICAO, Georgian: national without apostrophes)
const latin = s => {
	s = String(s);
	if (CYR.test(s)) s = ruIcao(s);
	if (GEO.test(s)) s = title(geLatin(s, false));
	return s;
};

export { ruIcao, ruMrz, geLatin, latin, title, CYR, GEO };
