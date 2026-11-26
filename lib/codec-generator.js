//-------------------
// codecs: RFC 4648 base encodings, IPv4 / IPv6 text (RFC 5952)
//-------------------

import { B4648 } from './rfc4648-constants.js';

//RFC 4648 encoder: bytes -> text
const encode = (bytes, encoding = 'base64', pad = encoding != 'base64url') => {
	const spec = B4648[encoding];
	if (!spec) throw new RangeError(`Invalid encoding: ${encoding} (${Object.keys(B4648).join(', ')})`);

	const [abc, bits, block] = spec;
	const mask = (1 << bits) - 1;
	let out = '', buf = 0, n = 0;

	for (const b of bytes) {
		buf = (buf << 8) | b;
		n += 8;
		while (n >= bits) {
			n -= bits;
			out += abc[(buf >> n) & mask];
		}
		buf &= (1 << n) - 1;
	}

	if (n > 0) out += abc[(buf << (bits - n)) & mask];
	if (pad) while (out.length % block) out += '=';

	return out;
};

//encoded length for n bytes
const encodedLength = (n, encoding = 'base64', pad = encoding != 'base64url') => {
	const [, bits, block] = B4648[encoding];
	const chars = Math.ceil(n * 8 / bits);
	return pad ? Math.ceil(chars / block) * block : chars;
};

//IPv4: uint32 -> dotted text
const v4 = n => `${n >>> 24}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;

//IPv4 CIDR -> [base, prefix bits]
const v4cidr = s => {
	const [ip, len = '32'] = String(s).split('/');
	const o = ip.split('.').map(Number);
	const bits = Number(len);

	if (o.length != 4 || o.some(x => !Number.isInteger(x) || x < 0 || x > 255) || !/^\d+$/.test(len) || bits > 32)
		throw new RangeError(`Invalid CIDR: ${s}`);

	const mask = bits == 0 ? 0 : (~0 << (32 - bits)) >>> 0;
	return [((o[0] << 24 | o[1] << 16 | o[2] << 8 | o[3]) & mask) >>> 0, bits];
};

//IPv6: 8 groups -> full or RFC 5952 canonical text
const v6 = (g, canonical = true, upper = false) => {
	let s;

	if (!canonical)
		s = Array.from(g, x => x.toString(16).padStart(4, '0')).join(':');
	else {
		let bs = -1, bl = 0;
		for (let i = 0; i < 8;) {
			if (g[i] != 0) { ++i; continue }
			let j = i;
			while (j < 8 && g[j] == 0) ++j;
			if (j - i > bl) { bs = i; bl = j - i }
			i = j;
		}
		const h = Array.from(g, x => x.toString(16));
		s = bl >= 2 ? h.slice(0, bs).join(':') + '::' + h.slice(bs + bl).join(':') : h.join(':');
	}

	return upper ? s.toUpperCase() : s;
};

export { encode, encodedLength, v4, v4cidr, v6 };
