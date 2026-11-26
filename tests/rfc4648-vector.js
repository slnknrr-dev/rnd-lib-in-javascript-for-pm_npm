import test from 'node:test';
import assert from 'node:assert/strict';
import rndez from '../rndez-lib.js';
import { encode } from '../lib/index.js';
import { bytes } from './_util.js';

test('vector: RFC 4648 section 10 test vectors, against Buffer', () => {
	for (const s of ['', 'f', 'fo', 'foo', 'foob', 'fooba', 'foobar']) {
		const b = [...Buffer.from(s)];
		const enc = e => new rndez(bytes(b.length ? b : [0])).rfc4648({ encoding: e, bytes: b.length });
		assert.equal(enc('base64'), Buffer.from(s).toString('base64'), s);
		assert.equal(enc('base64url'), Buffer.from(s).toString('base64url'), s);
		assert.equal(enc('base16'), Buffer.from(s).toString('hex').toUpperCase(), s);
	}
	assert.equal(new rndez(bytes([...Buffer.from('foobar')])).rfc4648({ encoding: 'base32', bytes: 6 }), 'MZXW6YTBOI======');
	assert.equal(encode(Buffer.from('foobar'), 'base32hex'), 'CPNMUOJ1E8======');
});
