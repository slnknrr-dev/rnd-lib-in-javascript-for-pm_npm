//ISO 6346 letter values: A = 10, multiples of 11 skipped
const C6346 = (() => {
	const m = {};
	let v = 10;
	for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ') {
		if (v % 11 == 0) ++v;
		m[c] = v++;
	}
	return m;
})();

//equipment category: U freight, J detachable equipment, Z trailer / chassis
const CATEGORIES = 'UJZ';

export { C6346, CATEGORIES };
