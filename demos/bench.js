//throughput of the main paths: node demos/bench.js
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 1 }));
const bench = (name, f, n = 1e6) => {
	for (let i = 0; i < 1e4; ++i) f();
	const t = performance.now();
	for (let i = 0; i < n; ++i) f();
	const ms = performance.now() - t;
	console.log(name.padEnd(36), Math.round(n / ms * 1000).toLocaleString('en'), 'ops/s');
};

const p = r.prng;
bench('prng.u32', () => p.u32(), 1e7);
bench('r.udecbw(-8) direct', () => r.udecbw(-8));
const g = new r.udecbw(-8);
bench('new r.udecbw(-8) gen', () => g());
const csp = new rndim();
const gc = new csp.udecbw(-8);
bench('csprng gen', () => gc());
bench('r.string(MAC) cached', () => r.string('{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}'));
const mac = new r.string('{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}');
bench('new r.string(MAC) gen', () => mac());
const uuid = new r.string('{uhexbw:-32:pad=8}-{uhexbw:-16:pad=4}-4{uhexbw:-12:pad=3}-{uhexbw:-16:pad=4:&0x3fff:|0x8000}-{uhexbw:-16:pad=4}{uhexbw:-32:pad=8}');
bench('uuid template gen', () => uuid());
const S = { id: '{udecbw:100000}', name: 'user-{uhexbw:-16:pad=4}', age: '{range:18:90}', tags: r.many('{pick:abcdef}', 1, 4) };
const oj = new r.json(S), oo = new r.object(S);
bench('json(schema) gen', () => oj(), 3e5);
bench('JSON.stringify(object(schema))', () => JSON.stringify(oo()), 3e5);
