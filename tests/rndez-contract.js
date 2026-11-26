import test from 'node:test';
import assert from 'node:assert/strict';
import rndim from '@slnknrr/rnd-im';
import rndez, { prng } from '../rndez-lib.js';

test('contract: extends rnd-im, uses its prng', () => {
	const r = new rndez(new prng.sfc32({ seed: 1 }));
	assert.ok(r instanceof rndim);
	assert.throws(() => new rndez(1), TypeError); //prng instance only
	assert.equal(typeof r.udecbw(10), 'number'); //inherited
});

test('contract: statics on rndez and inherited methods', () => {
	assert.match(rndez.uuid(), /^[0-9a-f-]{36}$/);
	assert.equal(typeof rndez.uhexbw(-8), 'string');
	assert.ok(['male', 'female'].includes(rndez.gender()));
	assert.equal(typeof rndez.name('female'), 'string'); //overrides Function.name
	assert.equal(typeof rndez.person().passport.mrz[0], 'string');
});

test('contract: new -> generator compiled once (instance and static)', () => {
	const ids = new rndez.uuid({ version: 7 });
	assert.notEqual(ids(), ids());
	const r = new rndez(new prng.sfc32({ seed: 1 }));
	const macs = new r.mac({ upper: true });
	assert.ok(macs(100).every(s => /^[0-9A-F:]{17}$/.test(s)));
	const users = new r.object({ g: '{gender}', n: '{name:#g}' });
	assert.ok(['male', 'female'].includes(users().g));
	const people = new r.person('europe');
	assert.equal(typeof people().address.city, 'string');
});

test('contract: aliases share the compiler (same output on the same seed)', () => {
	const pairs = [['mac', 'rfc7042'], ['uuid', 'rfc9562'], ['surname', 'family'], ['iban', 'iso13616'], ['state', 'incits38']];
	for (const [a, b] of pairs) {
		const x = new rndez(new prng.sfc32({ seed: a })), y = new rndez(new prng.sfc32({ seed: a }));
		assert.deepEqual(x[a](null, 20), y[b](null, 20), a);
	}
});

test('contract: rndez methods in templates and json()', () => {
	const r = new rndez(new prng.sfc32({ seed: 2 }));
	assert.match(r.string('{mac:sep=-} {ipv4}'), /^([0-9a-f]{2}-){5}[0-9a-f]{2} (\d+\.){3}\d+$/);
	const s = { id: '{uuid}', ip: '{rfc5737}', iban: '{iban:DE}', who: { g: '{gender}', n: '{name:#g}' } };
	const a = new rndez(new prng.sfc32({ seed: 3 })), b = new rndez(new prng.sfc32({ seed: 3 }));
	for (let i = 0; i < 100; ++i) assert.equal(b.json(s), JSON.stringify(a.object(s)));
});

test('determinism: seed + fixed clock -> identical data', () => {
	const NOW = '2026-11-12T12:00:00Z';
	const a = new rndez(new prng.sfc32({ seed: 'fixtures' }), { now: NOW }).person(null, 20);
	const b = new rndez(new prng.sfc32({ seed: 'fixtures' }), { now: NOW }).person(null, 20);
	assert.deepEqual(a, b);
});
