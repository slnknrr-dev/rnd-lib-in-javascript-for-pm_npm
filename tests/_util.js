//shared validators, written independently of the library code
import { prng } from '@slnknrr/rnd-im';

export const mod97 = s => Number(BigInt([...s].map(c => parseInt(c, 36)).join('')) % 97n);

export const luhnOk = d => {
	let s = 0;
	for (let i = 0; i < d.length; i++) {
		let x = +d[d.length - 1 - i];
		if (i % 2) { x *= 2; if (x > 9) x -= 9 }
		s += x;
	}
	return s % 10 == 0;
};

export const gtinOk = s => [...s].reverse().reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0) % 10 == 0;

export const mrzCd = s => String([...s].reduce((a, c, i) =>
	a + (c == '<' ? 0 : parseInt(c, 36)) * [7, 3, 1][i % 3], 0) % 10);

export const ageAt = (b, a) => {
	const x = new Date(b), y = new Date(a);
	let n = y.getUTCFullYear() - x.getUTCFullYear();
	if (y.getUTCMonth() < x.getUTCMonth() || y.getUTCMonth() == x.getUTCMonth() && y.getUTCDate() < x.getUTCDate()) n--;
	return n;
};

//prng that yields given bytes as the top byte of every uint32 (byte draws use u32 >>> 24)
export const bytes = bs => { let i = 0; return new prng(() => (bs[i++ % bs.length] << 24) >>> 0) };

//prng that yields given decimal digits for 10-symbol picks (u32 >>> 28)
export const digits = ds => { let i = 0; return new prng(() => (+ds[i++ % ds.length] << 28) >>> 0) };
