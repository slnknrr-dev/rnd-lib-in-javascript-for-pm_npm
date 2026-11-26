import test from 'node:test';
import assert from 'node:assert/strict';
import rndim, { prng } from '../rnd-im.js';

const r = new rndim(new prng.sfc32({ seed: 1 }));

const err = (tpl, re) => assert.throws(() => r.string(tpl), e => e instanceof RangeError && re.test(e.message), tpl);

test('error: template errors carry the column and a hint', () => {
	err('ab{uhx:-8}', /col 4: unknown method 'uhx' \(did you mean 'uhex'\?\)/);
	err('ab}', /col 3: unmatched \}/);
	err('{udecbw:8', /col 1: unclosed \{/);
	err('{a{b}}', /nested \{/);
	err('{ud-ec}', /invalid placeholder name/);
	err('{udecbw:8:9}', /too many arguments/);
	err('{range:1:k=2}', /positional arguments or k=v/);
	err('{udecbw:8:pad=x}', /invalid pad/);
	err('{udecbw:8:&zz}', /mask must be a number literal/);
	err('{#a:1}', /reference takes only pad/);
	err('{_template}', /unknown method/);
	err('{string:x}', /unknown method/);
	err('{toString}', /unknown method/);
	err('{udecbw:0}', /col 1: udecbw: limit must be N > 0/);
});

test('error: references outside object() / json()', () => {
	assert.throws(() => r.string('{#x}'), /work only inside object\(\) \/ json\(\)/);
	assert.throws(() => r.string('{udecbw:#n}'), /work only inside/);
});
