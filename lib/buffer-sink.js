//-------------------
// sink: Uint16Array (UTF-16 code units) output buffer, materialized to a string once
//-------------------
// slot.write(sink, r, ctx) writes at sink.at and advances it.
// a slot with a finite `width` may write without sink.need(); a slot with width Infinity must call sink.need(n).

const LE = new Uint8Array(new Uint16Array([1]).buffer)[0] == 1;
const DEC = LE ? new TextDecoder('utf-16le', { ignoreBOM: true }) : null;
const SMALL = 1024;

const _text = (buf, n) => {
	if (n <= SMALL)
		return String.fromCharCode.apply(null, buf.subarray(0, n));

	if (DEC)
		return DEC.decode(buf.subarray(0, n));

	let s = '';
	for (let i = 0; i < n; i += SMALL)
		s += String.fromCharCode.apply(null, buf.subarray(i, Math.min(n, i + SMALL)));
	return s;
};

class Sink {
	constructor(size = 64) {
		this.buf = new Uint16Array(Math.max(16, size));
		this.at = 0;
	}

	//make room for n more code units
	need(n) {
		const want = this.at + n;

		if (want > this.buf.length) {
			let size = this.buf.length * 2;
			while (size < want) size *= 2;
			const b = new Uint16Array(size);
			b.set(this.buf.subarray(0, this.at));
			this.buf = b;
		}
	}

	//append a string (checks room)
	str(s) {
		const n = s.length;
		this.need(n);
		const buf = this.buf;
		let at = this.at;
		for (let i = 0; i < n; ++i) buf[at++] = s.charCodeAt(i);
		this.at = at;
	}

	//append code units (checks room)
	codes(u) {
		this.need(u.length);
		this.buf.set(u, this.at);
		this.at += u.length;
	}

	//append one code unit (checks room)
	ch(c) {
		this.need(1);
		this.buf[this.at++] = c;
	}

	text() {
		return _text(this.buf, this.at);
	}
}

const codesOf = s => {
	const u = new Uint16Array(s.length);
	for (let i = 0; i < s.length; ++i) u[i] = s.charCodeAt(i);
	return u;
};

export { Sink, codesOf, _text as text };
