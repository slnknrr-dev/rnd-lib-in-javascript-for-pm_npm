//SplitMix32: 32-bit state, good for seeding
const words = 1;
const zeroOk = true;

const fill = (s, out) => {
	let a = s[0];

	for (let i = 0; i < out.length; ++i) {
		a = (a + 0x9e3779b9) | 0;
		let t = a ^ (a >>> 16);
		t = Math.imul(t, 0x21f0aaad);
		t ^= t >>> 15;
		t = Math.imul(t, 0x735a2d97);
		out[i] = t ^ (t >>> 15);
	}

	s[0] = a;
};

export { words, zeroOk, fill };
