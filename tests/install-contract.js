import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';
import { install, gen } from '../lib/index.js';

test('contract: every public method: call, new, static, template', () => {
	const r = new rndim(new prng.sfc32({ seed: 1 }));
	for (const name of ['udecbw', 'uhex', 'iabcsafe', 'fdecbw', 'smi', 'bool', 'pick', 'range', 'string', 'object', 'json']) {
		assert.equal(typeof r[name], 'function', name);
		assert.equal(typeof rndim[name], 'function', name);
	}
	const g = new r.udecbw(10);
	assert.ok(g(5).every(v => v < 10));
	assert.ok(new rndim.uhexbw(-8)(3).every(s => /^[0-9a-f]{1,2}$/.test(s)));
	assert.equal(r.udecbw, r.udecbw); //same wrapper per instance
});

test('contract: subclass via install(): methods, new, statics, templates', () => {
	class sub extends rndim {
		hello(name = 'x') { return `hi ${name} ${this.udecbw(10)}` }
	}
	install(sub, {
		fast: { arity: 1, c(n) { return gen(r => r.prng.u32() % n, { width: 10, safe: true }) } },
	});

	const s = new sub(new prng.sfc32({ seed: 1 }));
	assert.match(s.hello('a'), /^hi a \d$/);
	assert.match(s.string('{hello:bob}!'), /^hi bob \d!$/);
	assert.ok(s.fast(3) < 3);
	assert.match(s.string('{fast:5}'), /^[0-4]$/);
	assert.match(sub.hello('c'), /^hi c \d$/);
	const g = new s.hello('z');
	assert.match(g(), /^hi z \d$/);
	assert.match(s.string('{udecbw:10}'), /^\d$/); //parent methods still work
	assert.throws(() => new rndim().string('{hello}'), /unknown method/); //parent does not see child methods
});
