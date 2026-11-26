import rndim, { prng } from '../rnd-im.js';
import { Sink, gen, install } from '../lib/index.js';

const r = new rndim(new prng.sfc32({ seed: 42 }), { now: '2026-01-01' });
const a: bigint = r.udec(-70);
const b: number = r.udecbw(256);
const c: string = r.uhexbw(-8);
const d: number[] = r.idecsafe(-40, 10);
const e: string = r.uabc('абв', -8);
const f: number = r.fdec(-53);
const s: string = r.string('{uhexbw:-8:pad=2}');
const g = new r.string('{udecbw:10}');
const h: string = g();
const k: string[] = g(5);
const j: string = r.json({ id: '{udecbw:10}' });
const o: Record<string, unknown> = r.object({ id: '{udecbw:10}' });
const m: number = r.smi({ bits: 31 });
const u: number = prng.xoshiro128ss();
const p = new prng(() => new Uint32Array(4));
r.prng = p;
const sink = new Sink(8);
const gg = gen(() => 1, { width: 1 });
class sub extends rndim { foo() { return 1 } }
install(sub);
const uq: number[] = r.unique(new r.udecbw(10), 5);
const uq2: string[] = r.unique("{udecbw:10}", 5);
void [uq, uq2, a, b, c, d, e, f, s, h, k, j, o, m, u, sink, gg];
