import test from 'node:test';
import assert from 'node:assert/strict';
import rndez from '../rndez-lib.js';

const r = new rndez();

test('error: invalid prefs are RangeError', () => {
	const bad = [
		() => r.mac({ size: 32 }), () => r.mac({ sep: '/' }), () => r.mac({ oui: '123' }),
		() => r.rfc791({ cidr: '1.2.3/8' }), () => r.rfc791({ cidr: '1.2.3.4/33' }),
		() => r.uuid({ version: 5 }), () => r.rfc4648({ encoding: 'base58' }),
		() => r.rfc3339({ from: '2026-02-01', to: '2026-01-01' }), () => r.rfc1123({ max: 64 }),
		() => r.rfc6335({ range: 'x' }), () => r.iso8601({ format: 'x' }), () => r.iso3166({ format: 'x' }),
		() => r.iso7064({ algo: 'x' }), () => r.iban({ country: 'XX' }), () => r.iso6346({ category: 'Q' }),
		() => r.isbn({ format: 11 }), () => r.ean({ length: 9 }), () => r.ansix34({ classes: 'x' }),
		() => r.ansix364({ mode: 8 }), () => r.state({ format: 'x' }),
		() => r.age('mars'), () => r.country('mars'), () => r.city('Atlantis'), () => r.cardNumber('mir2'),
		() => r.mrz({ format: 'td4' }), () => r.idcard({ format: 'td3' }), () => r.rfc3339({ offset: 'x' }),
		() => r.age({ birthdate: 'nope' }),
	];
	for (const f of bad) assert.throws(f, RangeError, String(f));
});
