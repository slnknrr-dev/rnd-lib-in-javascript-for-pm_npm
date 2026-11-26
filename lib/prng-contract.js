//-------------------
// prng: wrapper over a source function that returns a batch of 32-bit values
//-------------------
// new prng(() => crypto.getRandomValues(new Uint32Array(256)))
//
// source may return:
//   Uint32Array          fast path
//   Int32Array           zero-copy Uint32Array view
//   other array-like     copied with >>> 0
//   number               batch of one value
// source may return the same array every call: a batch is read to the end before the next call.

const EMPTY = new Uint32Array(0);
const P32 = 4294967296;

class prng {
	constructor(fn, algo = 'custom') {
		if (typeof fn != 'function')
			throw new TypeError('prng source must be a function () => Uint32Array | Int32Array | ArrayLike<number> | number');

		this.fn = fn;
		this.algo = String(algo);
		this.buf = EMPTY;
		this.i = 0;
		this.one = new Uint32Array(1);
	}

	//uint32 in [0, 2^32)
	u32() {
		let i = this.i;

		if (i >= this.buf.length) {
			this._refill();
			i = 0;
		}

		this.i = i + 1;
		return this.buf[i];
	}

	//float in [0, 1), 32-bit resolution
	float() {
		return this.u32() / P32;
	}

	_refill() {
		let b = this.fn();

		if (!(b instanceof Uint32Array)) {
			if (typeof b == 'number') {
				this.one[0] = b;
				b = this.one;
			} else if (b instanceof Int32Array)
				b = new Uint32Array(b.buffer, b.byteOffset, b.length);
			else if (b != null && typeof b == 'object' && Number.isSafeInteger(b.length) && b.length >= 0) {
				const u = new Uint32Array(b.length);
				for (let j = 0; j < u.length; ++j) u[j] = b[j] >>> 0;
				b = u;
			} else
				throw new TypeError(`prng source (${this.algo}) returned ${b === null ? 'null' : typeof b}, expected Uint32Array | Int32Array | ArrayLike<number> | number`);
		}

		if (b.length == 0)
			throw new RangeError(`prng source (${this.algo}) returned an empty batch`);

		this.buf = b;
		this.i = 0;
	}
}

export { prng };
export default prng;
