import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';
import { recording, replay, refU, refI, refDigits, refPad, N_of } from './_oracle.js';

const SEG = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
const syms = s => Array.from(SEG.segment(s), x => x.segment);

const ref = (signed, abc, n, pad = 0) => (next) => {
	const N = N_of(n);
	const v = signed ? refI(next, N) : refU(next, N);
	const s = (v < 0n ? '-' : '') + refDigits(v < 0n ? -v : v, abc);
	return refPad(s, pad, abc[0]);
};

const check = (tpl, refFn, count = 300) => {
	const { p, log } = recording(new prng.sfc32({ seed: tpl }));
	const r = new rndim(p);
	const got = Array.from({ length: count }, () => r.string(tpl));
	const next = replay(log);
	got.forEach((v, i) => assert.equal(v, refFn(next), `${tpl} #${i}`));
};

test('oracle: uhex / uoct / ubin == uabc with the same alphabet', () => {
	for (const [m, abc] of [['hex', '0123456789abcdef'], ['oct', '01234567'], ['bin', '01']])
		for (const n of [1, 2, 10, -8, -13, -32, 1000]) {
			check(`{u${m}bw:${n}}`, ref(false, syms(abc), n));
			check(`{uabcbw:${abc}:${n}}`, ref(false, syms(abc), n));
			check(`{i${m}bw:${n}}`, ref(true, syms(abc), n));
		}
});

test('oracle: BigInt alphabets (unsuffixed)', () => {
	for (const n of [-64, -100, '12345678901234567890123n'])
		check(`{uhex:${n}}`, ref(false, syms('0123456789abcdef'), typeof n == 'string' ? BigInt(n.slice(0, -1)) : n));
});

test('oracle: graphemes and pad with abc[0]', () => {
	const abc = 'é👨‍👩‍👧a';
	check(`{uabcbw:${abc}:-7:pad=6}`, ref(false, syms(abc), -7, 6));
	check(`{iabcbw:${abc}:100:pad=5}`, ref(true, syms(abc), 100, 5));
	check('{udecbw:1000:pad=5}', ref(false, syms('0123456789'), 1000, 5));
	check('{idecbw:1000:pad=5}', ref(true, syms('0123456789'), 1000, 5));
});

test('oracle: fabc = 0. + fraction digits of u(N) / N', () => {
	const fref = (abc, n) => next => {
		const N = N_of(n), A = syms(abc), B = BigInt(A.length);
		let d = 1n; let x = N - 1n; while (x >= B) { x /= B; ++d } //digit count of N - 1
		const f = refU(next, N) * B ** d / N;
		return A[0] + '.' + refPad(refDigits(f, A), Number(d), A[0]);
	};
	for (const n of [-8, -12, 10, 1000, -53])
		check(`{fhexsafe:${n}}`, fref('0123456789abcdef', n));
	check('{fabc:0123456789:-70}', fref('0123456789', -70));
	check('{fdecbw:-8}', next => String(Number(refU(next, 256n)) / 256));
});
