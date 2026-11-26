//throughput of rnd-ez generators: node demos/bench.js
import rndez, { prng } from '../rndez-lib.js';

const r = new rndez(new prng.sfc32({ seed: 1 }), { now: '2026-11-12T12:00:00Z' });

const bench = (name, f, n = 2e5) => {
	for (let i = 0; i < 2e3; ++i) f();
	const t = performance.now();
	for (let i = 0; i < n; ++i) f();
	console.log(name.padEnd(28), Math.round(n / (performance.now() - t) * 1000).toLocaleString('en'), 'ops/s');
};

for (const [name, prefs] of [['mac', null], ['ipv4', null], ['rfc1918', null], ['uuid', null], ['ipv6', null], ['rfc5952', null], ['iban', null], ['isbn', null], ['vin', null], ['cardNumber', null], ['email', null]]) {
	const g = new r[name](prefs);
	bench(`new r.${name}()`, () => g());
}
bench('r.mac() direct', () => r.mac(), 5e4);
for (const [name, prefs] of [['snils', null], ['inn', null], ['plate', 'RU'], ['ruPassport', null]]) { const g = new r[name](prefs); bench('new r.' + name + '()', () => g(), 5e4) }
const pr = new r.person({ locale: 'ru' });
bench('new r.person({ locale: ru })', () => pr(), 1e4);
const p = new r.person();
bench('new r.person()', () => p(), 1e4);
