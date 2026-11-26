//Mulberry32: tiny, fast, 32-bit state
//fill(s, out): s = Int32Array(1) state, out = Uint32Array batch
const words = 1;
const zeroOk = true;

const fill = (s, out) => {
	let a = s[0];

	for (let i = 0; i < out.length; ++i) {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		out[i] = t ^ (t >>> 14);
	}

	s[0] = a;
};

export { words, zeroOk, fill };
