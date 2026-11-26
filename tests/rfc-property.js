import test from 'node:test';
import assert from 'node:assert/strict';
import rndez, { prng } from '../rndez-lib.js';

const r = new rndez(new prng.sfc32({ seed: 'rfc' }));
const N = 500;

test('property: rfc7042 MAC — format, I/G and U/L masks, doc ranges, oui', () => {
	assert.ok(r.mac(null, N).every(s => /^([0-9a-f]{2}:){5}[0-9a-f]{2}$/.test(s) && (parseInt(s.slice(0, 2), 16) & 3) == 2));
	assert.ok(r.mac({ multicast: true, local: false }, N).every(s => (parseInt(s.slice(0, 2), 16) & 3) == 1));
	assert.ok(r.mac({ local: false }, N).every(s => (parseInt(s.slice(0, 2), 16) & 3) == 0));
	assert.match(r.mac({ size: 64, sep: '.', upper: true }), /^[0-9A-F]{4}(\.[0-9A-F]{4}){3}$/);
	assert.match(r.mac({ doc: true }), /^00:00:5e:00:53:[0-9a-f]{2}$/);
	assert.match(r.mac({ doc: true, size: 64, sep: '-' }), /^00-00-5e-ef-10(-[0-9a-f]{2}){3}$/);
	assert.match(r.mac({ oui: '00:1A:2B', sep: '' }), /^001a2b[0-9a-f]{6}$/);
	const mixed = r.mac({ size: [48, 64], sep: [':', '-'] }, N);
	assert.ok(mixed.some(s => s.length == 17) && mixed.some(s => s.length == 23));
	assert.ok(mixed.some(s => s.includes('-')) && mixed.some(s => s.includes(':')));
});

test('property: rfc791 / 1918 / 5737 / 6598 IPv4 (CIDR masks)', () => {
	const ip = /^(\d{1,3}\.){3}\d{1,3}$/;
	assert.ok(r.ipv4(null, N).every(s => ip.test(s) && s.split('.').every(o => +o <= 255)));
	assert.ok(r.rfc791({ cidr: '10.1.0.0/16' }, N).every(s => s.startsWith('10.1.')));
	assert.ok(r.rfc791({ cidr: '192.168.4.0/22' }, N).every(s => { const [a, b, c] = s.split('.').map(Number); return a == 192 && b == 168 && c >= 4 && c <= 7 }));
	assert.equal(r.rfc791({ cidr: '1.2.3.4/32' }), '1.2.3.4');
	assert.ok(r.rfc1918(null, N).every(s => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(s)));
	assert.ok(r.rfc5737(null, N).every(s => /^(192\.0\.2|198\.51\.100|203\.0\.113)\./.test(s)));
	assert.ok(r.rfc6598(null, N).every(s => { const [a, b] = s.split('.').map(Number); return a == 100 && b >= 64 && b <= 127 }));
});

test('property: IPv6 — full, canonical (WHATWG URL agrees), prefixes, modified EUI-64', () => {
	assert.ok(r.ipv6(null, N).every(s => /^([0-9a-f]{4}:){7}[0-9a-f]{4}$/.test(s)));
	assert.ok(r.ipv6({ upper: true }, N).every(s => /^([0-9A-F]{4}:){7}[0-9A-F]{4}$/.test(s)));
	assert.ok(r.rfc5952({ zero: 0.4 }, N).every(s => new URL(`http://[${s}]/`).hostname == `[${s}]`));
	assert.ok(r.rfc3849(null, N).every(s => s.startsWith('2001:0db8:')));
	assert.ok(r.rfc3849({ canonical: true }, N).every(s => s.startsWith('2001:db8:')));
	assert.ok(r.rfc4193(null, N).every(s => s.startsWith('fd')));
	assert.ok(r.ipv6({ eui64: true }, N).every(s => /:[0-9a-f]{2}ff:fe[0-9a-f]{2}:/.test(s)));
});

test('property: rfc9562 UUID v4 / v7 / v8', () => {
	assert.ok(r.uuid(null, N).every(s => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s)));
	assert.ok(r.uuid({ upper: true }, N).every(s => /^[0-9A-F]{8}-[0-9A-F]{4}-4[0-9A-F]{3}-[89AB][0-9A-F]{3}-[0-9A-F]{12}$/.test(s)));
	const t = Date.parse('2026-11-12T00:00:00Z');
	const v7 = r.uuid({ version: 7, time: t });
	assert.equal(parseInt(v7.replace(/-/g, '').slice(0, 12), 16), t);
	assert.equal(v7[14], '7');
	assert.equal(r.string('{uuid:8}')[14], '8');
	assert.equal(r.rfc4122()[14], '4');
});

test('property: rfc3339, hostnames, reserved domains, email, ports, TOTP', () => {
	assert.ok(r.rfc3339({ offset: 'random', ms: true }, N).every(s => !isNaN(Date.parse(s))));
	assert.equal(r.rfc3339({ from: '2026-01-01', to: '2026-01-01', offset: 180 }), '2026-01-01T03:00:00+03:00');
	assert.ok(r.rfc1035({ labels: 3 }, N).every(s => s.split('.').every(l => /^[a-z]([a-z0-9-]*[a-z0-9])?$/.test(l))));
	assert.ok(r.rfc1123(null, N).every(s => s.split('.').every(l => /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/.test(l))));
	assert.ok(r.rfc2606(null, N).every(s => /\.(example\.(com|net|org)|test|example|invalid)$/.test(s)));
	assert.ok(r.rfc6761(null, N).every(s => /\.(example\.(com|net|org)|test|example|invalid|localhost)$/.test(s)));
	assert.ok(r.email(null, N).every(s => /^[a-z0-9.]+@[a-z0-9.-]+$/.test(s)));
	assert.match(r.email({ first: 'José', last: 'Smith', domain: 'corp.test' }), /^jose\.smith\d*@corp\.test$/);
	assert.ok(r.port(null, N).every(p => p >= 49152 && p <= 65535));
	assert.ok(r.rfc6335({ range: 'system' }, N).every(p => p <= 1023));
	assert.match(r.rfc6238(), /^[A-Z2-7]{32}$/);
});
