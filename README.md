# @slnknrr/rnd-im

[![npm](https://img.shields.io/npm/v/@slnknrr/rnd-im?logo=npm&label=npm)](https://www.npmjs.com/package/@slnknrr/rnd-im)
[![tests](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/actions/workflows/test.yml/badge.svg?branch=rnd-im)](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/actions/workflows/test.yml?query=branch%3Arnd-im)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE.md)
[![stars](https://img.shields.io/github/stars/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm?style=flat&logo=github&label=stars)](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/stargazers)
[![GitHub](https://img.shields.io/badge/GitHub-slnknrr--dev-181717?logo=github)](https://github.com/slnknrr-dev)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-slnknrr-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/slnknrr)
[![PayPal](https://img.shields.io/badge/PayPal-slnknrrdev-00457C?logo=paypal&logoColor=white)](https://paypal.me/slnknrrdev)

**The random-data core: pluggable PRNGs, exact-range numbers, numbers in any alphabet, V8 Smi, buffer-backed `.string` templates, `.object` and `.json` with references between fields.**

> Need standards-correct identifiers, people, passports and cards on top of it? Take [**rnd-ez**](https://www.npmjs.com/package/@slnknrr/rnd-ez). Want the engine itself — compiled generators over a PRNG you choose? Take [**rnd-im**](https://www.npmjs.com/package/@slnknrr/rnd-im).

What the core generates and who it is for — see [VALUES_RND.md](VALUES_RND.md).

## The main idea: compile, then run

Every method can be called three ways:

```js
import rndim, { prng } from '@slnknrr/rnd-im';

const r = new rndim(new prng.sfc32({ seed: 42 }));

r.udecbw(256);               // one value (compile + one run)
const g = new r.udecbw(256); // a generator, compiled once
g();                         // a value
g(10);                       // an array of 10 values
g(arr);                      // fill the array arr
g(10, xs => xs.sort());      // an array, then cb

rndim.udecbw(256);           // the same on the class's hidden instance (csprng)
new rndim.udecbw(256);       // a generator on the hidden instance
```

**`new` has two meanings.** `new prng.sfc32(prefs)` creates a new random number generator with its own state. `new r.method(args)` creates a compiled value generator. In both cases `new` means "prepare once".

Use `new` for speed: a generator is several times faster than a direct call. A direct call does not recompile either: compiled code is cached per instance by argument value (primitives and plain objects; an LRU sized by `cache`).

## PRNG

```js
new prng.sfc32()                          // seeded from csprng
new prng.sfc32({ seed: 42 })              // number | string | bigint → cyrb128
new prng.sfc32({ seed: { a, b, c, d } })  // exact state ({ a } for the 32-bit ones)
new prng.sfc32({ batch: 64 })             // values per source call (64 by default)
prng.sfc32()                              // the next uint32 from the default generator
```

| algorithm | state | reproducible |
|---|---|---|
| `csprng` | — (`crypto.getRandomValues`) | no |
| `sfc32` | 128 bits | yes |
| `xoshiro128ss` | 128 bits, not all zero | yes |
| `mulberry32` | 32 bits | yes |
| `splitmix32` | 32 bits | yes |

**Your own source** — a function that returns a batch of 32-bit numbers:

```js
const p = new prng(() => crypto.getRandomValues(new Uint32Array(256)));
p.u32();   // uint32
p.float(); // [0, 1)
```

- `Uint32Array` is the fast path; `Int32Array`, any array-like and a single number go through `>>> 0`.
- Returning the same array every time is fine: a batch is read to the end first.
- `rndim` accepts only an `instanceof prng`. It can be swapped on the fly: `r.prng = p`, and every compiled generator draws from the new one at once.

## Numbers

The first argument is **`N` or `-k`**:

- `N > 0` — the number of values (any integer, not only a power of two);
- `-k` — the same as `N = 2^k`.

| call | result |
|---|---|
| `u…(256)` = `u…(-8)` | `0…255` |
| `u…(103823)` | `0…103822` |
| `i…(256)` | `-128…127` |
| `i…(257)` | `-128…128` |
| `f…(N)` / `f…(-k)` | `[0, 1)` in steps of `1/N` / `1/2^k` (the argument sets the precision) |

Names: `[u|i|f]` × `[dec|hex|oct|bin|abc]` × `['' | bw | safe]`.

| suffix | limit of N | `dec` result type | default |
|---|---|---|---|
| `bw` | 2^32 | number | `-32` |
| `safe` | 2^53 | number | `-53` |
| none | any, BigInt allowed | BigInt (`fdec` — number, up to 2^53) | `-64` (`fdec`: `-53`) |

- `dec` returns a number; `hex` / `oct` / `bin` / `abc` return a string.
- `[u|i|f]abc…(abc, N)` — a number in your own alphabet: a string (split into graphemes) or an array of symbols. `uhex` = `uabc('0123456789abcdef', …)`.
- `N` = 0, `-0`, a fraction, or above the suffix's limit → `RangeError`.

```js
r.udec(10n ** 30n);          // BigInt in [0, 10^30)
r.uabcbw('абвгд', 1000);     // 'вгб'
r.fhexbw(-12);               // '0.3fa'
```

### smi

`r.smi()` — an integer V8 always stores as a Smi: `[-2^30, 2^30)`.

- `{ bits: 32 }` — `[-2^31, 2^31)`, a Smi only on 64-bit V8 without pointer compression;
- `{ signed: false }` — `[0, 2^30)` (or `[0, 2^31)` with 32 bits).

### bool, pick, range

- `r.bool(p = 0.5)` — `true` with probability `p`;
- `r.pick(list)` — an element of an array or a grapheme of a string;
- `r.range(min, max)` — an integer in `[min, max]` (inclusive).

## `.string` templates

```js
r.string('{uhexbw:-8:pad=2}:{uhexbw:-8:pad=2}');   // 'a3:0f'
```

| syntax | meaning |
|---|---|
| `{m}` `{m:a:b}` | call `m()`, `m(a, b)` |
| `{m:k=v}` | `m({ k: v })` |
| `{m:…:pad=N}` | pad to N graphemes (the sign counts; `abc` pads with `abc[0]`) |
| `{m:…:&0xfc:\|0x02}` | AND / OR masks (unsigned integers only) |
| `{#path}` | the value of another field (only in `object` / `json`) |
| `{{` `}}` | literal braces |

Numbers in arguments are written as in JS: `12`, `-5`, `0x1f`, `0b101`, `0o17`, `1.5`, `12n`. Alphabets (`uabc`) and lists (`pick`) are taken as text: `{uabcbw:01:-8}`.

Errors are a `RangeError` with a position:

```
Template error at col 4: unknown method 'uhx' (did you mean 'uhex'?)
  ab{uhx:-8}
     ^
```

How it works: a template is parsed once (an LRU cache per instance, `new rndim(p, { cache: 1024 })`), the width of every slot is known in advance, and a `Uint16Array` buffer is allocated once. When every slot has a fixed width, the literals are written into the buffer once and each call overwrites only the random positions. The string is built once, at the end.

## `.object` and `.json`

```js
const schema = {
	id: '{udecbw:100000}',            // a single placeholder → a number
	gender: '{pick:mf}',
	login: 'u{#id}-{#gender}',        // references to fields
	_salt: '{uhexbw:-16:pad=4}',      // hidden field: can be referenced, never in the result
	hash: '{#_salt}{uhexbw:-16:pad=4}',
	tags: r.many('{pick:abc}', 1, 3), // an array of 1..3 values
	twice: get => get('id') * 2,      // a function
	nested: { own: '{#id}' },         // its own level first, then the parents
};

r.object(schema);  // an object
r.json(schema);    // JSON text written into a buffer
```

- **Guarantee:** `JSON.stringify(r1.object(s)) === r2.json(s)` for the same seed.
- A schema is compiled once per schema object (a WeakMap per instance).
- In `json`, fields nobody references are written straight into the buffer; escaping is applied only where `"`, `\` or control characters can occur.
- Errors: a reference cycle (`Reference cycle: a -> b -> a`), an unknown reference.

## Time

`new rndim(p, { now })` — a fixed time (Date, ms, ISO string) or a function `() => ms`. Date methods read the time only through `r.clock()` / `r._t(x)`.

## unique

```js
r.unique(new r.udecbw(1000), 500);                 // 500 distinct numbers from 0…999
r.unique('{uhexbw:-8:pad=2}', 256);                // the template's whole space
r.unique(rr => rr.smi(), 10, { key: v => v % 7 }); // your own value identity
```

- **Source:** a generator, a template or a function `(r) => value`.
- **Identity (`key`):** by default primitives are compared as they are, objects by their JSON (BigInt supported).
- **Bounded attempts:** if `tries` attempts (`count * 100 + 1000` by default) do not yield the requested number of values — `RangeError`.
- The same seed gives the same result.

## Extending

The public building blocks are available only by the explicit path:

```js
import { install, gen, Sink, alphabet } from '@slnknrr/rnd-im/lib';

class mine extends rndim {
	hello(name) { return `hi ${name}` }   // a plain method: works in templates, with new and as a static
}

install(mine, {
	// a fast slot: writes straight into the buffer
	digit: { arity: 0, c() { return gen(r => r.prng.u32() % 10, { width: 1, fixed: true, safe: true,
		write(sink, r) { sink.need(1); sink.buf[sink.at++] = 48 + r.prng.u32() % 10 } }) } },
});
```

The generator contract: `{ run(r, ctx), write(sink, r, ctx), width, fixed, safe }` (described in `lib/index.d.ts`).

## Speed

`npm run bench` (Node 24, sfc32):

| operation | per second |
|---|---|
| `prng.u32()` | ≈ 130 M |
| `new r.udecbw(-8)` → `g()` | ≈ 30 M |
| `r.udecbw(-8)` (direct call, cached by prefs) | ≈ 4 M |
| csprng through a generator | ≈ 10 M |
| MAC through `new r.string(…)` | ≈ 1.9 M |
| UUID through a template | ≈ 1.3 M |
| `json(schema)` | ≈ 0.39 M |

## TypeScript

`rnd-im.d.ts` and `lib/index.d.ts`, with JSDoc on every method.

## Scripts

| Command | Does |
|---|---|
| `npm test` | tests by kind: vector, contract, determinism, stat, oracle, property, error, types |
| `npm run types` | type-check the shipped declarations against `tests/types-check.ts` |
| `npm run bench` | generator speed |

## Links

- Source: [github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-im](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-im)
- npm: [https://www.npmjs.com/package/@slnknrr/rnd-im](https://www.npmjs.com/package/@slnknrr/rnd-im)
- Standards-correct test data on top of this core: [@slnknrr/rnd-ez](https://www.npmjs.com/package/@slnknrr/rnd-ez)

## Repository layout

Every `@slnknrr` library family lives in one GitHub repository, and **every npm package is a branch** of it — with its own README, tests and releases. A release is a version bump: when a push to the package's branch carries a `package.json` version that is not on npm yet, CI tests it, publishes it to npm and tags it `<package>@<version>` (`v<version>` on a `main` branch).

This package is the `rnd-im` branch of [`slnknrr-dev/rnd-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm); its releases are tagged `rnd-im@<version>`.

| Branch | npm package | Role |
|---|---|---|
| [`rnd-im`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-im) | [`@slnknrr/rnd-im`](https://www.npmjs.com/package/@slnknrr/rnd-im) | **this package** — the engine |
| [`rnd-ez`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-ez) | [`@slnknrr/rnd-ez`](https://www.npmjs.com/package/@slnknrr/rnd-ez) | standards-correct test data over rnd-im |

All families:

| Family | Repository | Branches → packages |
|---|---|---|
| arrays | [`arr-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/arr-lib-in-javascript-for-pm_npm) | [`arr-im`](https://github.com/slnknrr-dev/arr-lib-in-javascript-for-pm_npm/tree/arr-im) → [`@slnknrr/arr-im`](https://www.npmjs.com/package/@slnknrr/arr-im) |
| bytes | [`buf-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/buf-lib-in-javascript-for-pm_npm) | [`buf-im`](https://github.com/slnknrr-dev/buf-lib-in-javascript-for-pm_npm/tree/buf-im) → [`@slnknrr/buf-im`](https://www.npmjs.com/package/@slnknrr/buf-im) |
| identifiers | [`id-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/id-lib-in-javascript-for-pm_npm) | [`main`](https://github.com/slnknrr-dev/id-lib-in-javascript-for-pm_npm/tree/main) → [`@slnknrr/id`](https://www.npmjs.com/package/@slnknrr/id) |
| numbers as text | [`num-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/num-lib-in-javascript-for-pm_npm) | [`num-im`](https://github.com/slnknrr-dev/num-lib-in-javascript-for-pm_npm/tree/num-im) → [`@slnknrr/num-im`](https://www.npmjs.com/package/@slnknrr/num-im) · [`num-ez`](https://github.com/slnknrr-dev/num-lib-in-javascript-for-pm_npm/tree/num-ez) → [`@slnknrr/num-ez`](https://www.npmjs.com/package/@slnknrr/num-ez) |
| random data | [`rnd-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm) | [`rnd-im`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-im) → [`@slnknrr/rnd-im`](https://www.npmjs.com/package/@slnknrr/rnd-im) · [`rnd-ez`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-ez) → [`@slnknrr/rnd-ez`](https://www.npmjs.com/package/@slnknrr/rnd-ez) |
| strings | [`str-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/str-lib-in-javascript-for-pm_npm) | [`str-im`](https://github.com/slnknrr-dev/str-lib-in-javascript-for-pm_npm/tree/str-im) → [`@slnknrr/str-im`](https://www.npmjs.com/package/@slnknrr/str-im) · [`str-ez`](https://github.com/slnknrr-dev/str-lib-in-javascript-for-pm_npm/tree/str-ez) → [`@slnknrr/str-ez`](https://www.npmjs.com/package/@slnknrr/str-ez) |
| types | [`type-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/type-lib-in-javascript-for-pm_npm) | [`type-im`](https://github.com/slnknrr-dev/type-lib-in-javascript-for-pm_npm/tree/type-im) → [`@slnknrr/type-im`](https://www.npmjs.com/package/@slnknrr/type-im) · [`type-ez`](https://github.com/slnknrr-dev/type-lib-in-javascript-for-pm_npm/tree/type-ez) → [`@slnknrr/type-ez`](https://www.npmjs.com/package/@slnknrr/type-ez) |

## Author

Yury Slinkin (Юрий Слинкин)

- Email: [slnknrr.dev@gmail.com](mailto:slnknrr.dev@gmail.com)
- GitHub: [github.com/slnknrr-dev](https://github.com/slnknrr-dev)
- Ko-fi: [ko-fi.com/slnknrr](https://ko-fi.com/slnknrr)
- PayPal: [paypal.me/slnknrrdev](https://paypal.me/slnknrrdev)

## License

MIT © 2026 Yury Slinkin <slnknrr.dev@gmail.com>. See [LICENSE.md](LICENSE.md).
