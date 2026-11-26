# rnd-im values

What the core generates, who needs it and why.

## Who it is for

- **Testing (QA):** reproducible data through a seed, identical on every machine.
- **Load tests and database seeds:** generators made with `new` and `json()` written into a buffer produce millions of values per second.
- **Fuzzing and edge cases:** exact ranges (`N` or `-k`), BigInt of any size, V8 Smi.
- **Engine benchmarks:** `smi()` yields data V8 stores without heap allocation (`PACKED_SMI_ELEMENTS`) — a fair comparison with no mixed types.
- **Learning:** a readable example of PRNGs, rejection sampling and positional numeral systems.

## Numbers

- **A range is a count of values.** `u(N)` yields exactly `N` values, `i(N)` too, with zero in the middle. That makes "a byte" (`-8`), "a die" (`6`), "a percentage" (`101`) easy to say.
- **Uniformity.** Any `N` is handled by rejecting surplus values, so there is no bias (checked by a chi-squared test).
- **Careful:** `csprng` is not reproducible; the seeded algorithms are not cryptographically secure — never use them for passwords or tokens.

## Alphabets

- An alphabet symbol is a grapheme: `é` made of two code points and a family emoji each count as one symbol.
- Useful for testing encodings, field widths and string truncation in user interfaces.

## PRNG

<!-- start prng sha256:none -->
| algorithm | state | source |
|---|---|---|
| sfc32 | 128 bits | Chris Doty-Humphrey, PractRand |
| xoshiro128** | 128 bits | Blackman, Vigna |
| mulberry32 | 32 bits | Tommy Ettinger |
| splitmix32 | 32 bits | a SplitMix variant |
| csprng | — | WebCrypto `getRandomValues` |
<!-- end prng sha256:none -->

`<!-- start … -->` blocks follow the same convention as in `rnd-ez`, where `npm run values` regenerates them from the datasets' `meta`.
