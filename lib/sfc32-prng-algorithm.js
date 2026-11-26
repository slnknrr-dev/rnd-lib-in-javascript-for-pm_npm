//SFC32: 128-bit state (a, b, c, counter d), passes PractRand
const words = 4;
const zeroOk = true;

const fill = (s, out) => {
	let a = s[0], b = s[1], c = s[2], d = s[3];

	for (let i = 0; i < out.length; ++i) {
		const t = (((a + b) | 0) + d) | 0;
		d = (d + 1) | 0;
		a = b ^ (b >>> 9);
		b = (c + (c << 3)) | 0;
		c = (c << 21) | (c >>> 11);
		c = (c + t) | 0;
		out[i] = t;
	}

	s[0] = a; s[1] = b; s[2] = c; s[3] = d;
};

export { words, zeroOk, fill };
