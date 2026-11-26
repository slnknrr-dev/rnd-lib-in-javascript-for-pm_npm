//xoshiro128**: 128-bit state, must not be all zero
const words = 4;
const zeroOk = false;

const fill = (s, out) => {
	let a = s[0], b = s[1], c = s[2], d = s[3];

	for (let i = 0; i < out.length; ++i) {
		const t = b << 9;
		let r = Math.imul(b, 5);
		r = Math.imul((r << 7) | (r >>> 25), 9);
		c ^= a; d ^= b; b ^= c; a ^= d; c ^= t;
		d = (d << 11) | (d >>> 21);
		out[i] = r;
	}

	s[0] = a; s[1] = b; s[2] = c; s[3] = d;
};

export { words, zeroOk, fill };
