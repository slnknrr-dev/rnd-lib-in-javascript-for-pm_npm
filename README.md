# @slnknrr/rnd-ez

[![npm](https://img.shields.io/npm/v/@slnknrr/rnd-ez?logo=npm&label=npm)](https://www.npmjs.com/package/@slnknrr/rnd-ez)
[![tests](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/actions/workflows/test.yml/badge.svg?branch=rnd-ez)](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/actions/workflows/test.yml?query=branch%3Arnd-ez)
[![license: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE.md)
[![stars](https://img.shields.io/github/stars/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm?style=flat&logo=github&label=stars)](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/stargazers)
[![GitHub](https://img.shields.io/badge/GitHub-slnknrr--dev-181717?logo=github)](https://github.com/slnknrr-dev)
[![Ko-fi](https://img.shields.io/badge/Ko--fi-slnknrr-FF5E5B?logo=ko-fi&logoColor=white)](https://ko-fi.com/slnknrr)
[![PayPal](https://img.shields.io/badge/PayPal-slnknrrdev-00457C?logo=paypal&logoColor=white)](https://paypal.me/slnknrrdev)

**Standards-correct test data on top of [`@slnknrr/rnd-im`](https://www.npmjs.com/package/@slnknrr/rnd-im): RFC / ISO / ANSI identifiers with valid check digits, linked people profiles, passports with ICAO 9303 MRZ, payment cards.**

> Need standards-correct identifiers, people, passports and cards? Take [**rnd-ez**](https://www.npmjs.com/package/@slnknrr/rnd-ez). Want the engine itself — compiled generators over a PRNG you choose? Take [**rnd-im**](https://www.npmjs.com/package/@slnknrr/rnd-im).

The values and their domain — who needs them, where to be careful, which datasets back them — are described in [VALUES_RND.md](VALUES_RND.md).

## Quick start

```js
import rndez, { prng } from '@slnknrr/rnd-ez';

const r = new rndez(new prng.sfc32({ seed: 'fixtures' }), { now: '2026-11-12T12:00:00Z' });

r.mac();                        // locally administered unicast, e.g. '6e:3f:a1:09:c2:7d'
r.iban('DE');                   // 'DE' + 2 check digits + 18 digits
const ids = new r.uuid({ version: 7 }); // a generator, compiled once
ids(1000);                      // 1000 UUID v7

r.json({                        // JSON straight into a buffer
	id: '{uuid}',
	gender: '{gender}',
	name: '{name:#gender}',
	ip: '{rfc5737}',
});
```

## How it works

- **Every method is a compiler.** Prefs are checked once; masks, templates and tables are prepared at compile time. `new r.method(prefs)` returns a generator; a direct call caches the compiled form by the value of the prefs.
- **Masks instead of if-else.** MAC: the U/L and I/G bits are `&` / `|` masks on the first byte, OUI and documentation ranges are literals. IPv4 CIDR: the host bits are masks on each octet. UUID: the version is a literal, the variant a mask. For several variants (`size: [48, 64]`, `sep: [':', '-']`) one template is compiled per variant and one is picked per call.
- **Check digits are computed slots.** The body is written into the buffer, then the check digit is computed from the characters already written (Luhn, MOD 97-10, GTIN, ISO 6346, VIN, ABA).
- **Shorthand:** a scalar instead of a prefs object is the value of the main pref: `r.city('DE')` = `r.city({ country: 'DE' })`. That is what makes templates with references work: `{city:#country}`.

## Methods

| method | shorthand | prefs |
|---|---|---|
| `rfc7042` / `mac` | `size` | `size` 48 \| 64 (or an array), `sep` `:` `-` `.` `''` (or an array), `upper`, `multicast`, `local` (true by default), `oui`, `doc` |
| `rfc791` / `ipv4` | `cidr` | `cidr` a string or an array |
| `rfc1918`, `rfc5737`, `rfc6598` | — | private / documentation / CGNAT |
| `rfc4291` / `ipv6` | — | `canonical`, `upper`, `zero` (probability of a zero group), `eui64` |
| `rfc5952` | — | canonical IPv6 text |
| `rfc3849`, `rfc4193` | — | `2001:db8::/32`, `fd00::/8` |
| `rfc9562` / `uuid` | `version` | `version` 4 \| 7 \| 8, `time` (v7), `upper` |
| `rfc4122` | — | UUID v4 |
| `rfc4648` / `base64` | `encoding` | `encoding` base16 \| base32 \| base32hex \| base64 \| base64url, `bytes` (16), `pad` |
| `rfc6238` | `bytes` | a TOTP secret, base32 without `=` |
| `rfc3339` / `datetime` | — | `from`, `to`, `offset` (minutes \| `'Z'` \| `'random'`), `ms` |
| `rfc1123` / `hostname`, `rfc1035` | `labels` | `labels`, `min`, `max`, `tld` |
| `rfc2606`, `rfc6761` | — | reserved domains |
| `rfc5322` / `email` | `domain` | `domain`, `first`, `last` |
| `rfc6335` / `port` | `range` | `dynamic` \| `user` \| `system` \| `any` |
| `iso8601` | `format` | `date` \| `datetime` \| `week` \| `ordinal` \| `duration`, `from`, `to` |
| `iso3166` | `format` | `alpha2` \| `alpha3` \| `numeric` |
| `iso4217` / `currency`, `iso639` / `language` | — | — |
| `iso7064` | `algo` | `mod97-10` \| `mod11-2`, `length` |
| `iso13616` / `iban` | `country` | `country` (a string or an array), `print` |
| `iso17442` / `lei` | — | — |
| `iso9362` / `bic` | `country` | `country`, `branch` |
| `iso6346` | `category` | `U` \| `J` \| `Z`, `print` |
| `iso2108` / `isbn` | `format` | 13 \| 10 |
| `iso15420` / `ean` | `length` | 13 \| 8 |
| `iso3779` / `vin` | — | `check` |
| `iso6166` / `isin` | `country` | — |
| `iso6709` | — | `precision`, `format: 'decimal'` |
| `ansix34` / `ascii` | `length` | `classes`, `abc`, `length` |
| `ansix364` / `ecma48` | `mode` | 16 \| 256 \| `'rgb'`, `bg`, `style`, `text` |
| `incits38` / `state` | `format` | `alpha` \| `numeric`, `dc`, `territories` |
| `aba` | — | — |
| `gender` | `values` | — |
| `name` | `gender` | — |
| `family` / `surname` | `gender` | — |
| `age` | `group` | `any` `adult` `minor` `child` `teen` `senior`, `min`, `max`, `birthdate`; a number — exactly that age |
| `birthdate` / `dob` | `age` | `now` |
| `education` | `age` | — |
| `country` | `region` | `europe` `north-america` `south-america` `asia` `oceania` `africa`, `format` |
| `city`, `postcode`, `phone`, `passportNumber` | `country` | — |
| `street` | — | — |
| `username` | `first` | `first`, `last`, `sep` |
| `registered` | `birthdate` | `from`, `minAge` |
| `lastLogin` | `registered` | — |
| `passport` | `country` | `birthdate`, `first`, `last`, `gender`, `number`, `mrz` |
| `idcard` | `country` | the same, `format` td1 \| td2 |
| `mrz` | `format` | `td3` \| `td2` \| `td1`, `type`, `issuer`, `nationality`, `number`, `last`, `first`, `gender`, `birthdate`, `expires`, `optional`, `optional2`, `join` |
| `cardNumber` | `network` | visa mastercard amex discover jcb unionpay |
| `cardExpiry` | `now` | — |
| `cvv` | `network` | — |
| `card` | `network` | `holder` |
| `person` | `region` | `age` |

The datasets are current as of 2026-11-12 (the date is in each dataset's `meta`).

## Important

- **Phones:** the US and Canada use the fictional `555-01xx` range. **Other countries have no fictional ranges — a generated number may belong to a real person.**
- **Cards:** numbers are random and Luhn-valid. For payment gateways use the provider's test numbers.
- **Identifiers with check digits** (IBAN, ISIN, LEI…) may coincide with real ones — they are test data.

## Building blocks

Available only by the explicit path `@slnknrr/rnd-ez/lib`:

```js
import { luhn, mod97, iso6346, mrz, encode, v6, records, iso3166 } from '@slnknrr/rnd-ez/lib';

luhn.of('7992739871');            // '3'
iso6346.of('CSQU305438');         // '3'
encode(new Uint8Array([102, 111, 111]), 'base64'); // 'Zm9v'
records(iso3166).length;          // 249
```

## Russia and Georgia

```js
r.name({ locale: 'ru', gender: 'female' });          // 'Мария'
r.name({ locale: 'ka', script: 'latin' });           // 'Davit'
r.family({ locale: 'ru', gender: 'female' });        // 'Иванова'
r.patronymic({ gender: 'female', father: 'Илья' });  // 'Ильинична'
r.city({ country: 'RU', region: 'RU-TA' });          // 'Казань'
r.plate({ country: 'RU', region: 'MOW' });           // 'А123ВС 777'
r.ruPassport();                                      // { series, number, issued, division, …, mrz: PNRUS }
r.person({ locale: 'ru' });                          // full name, region, city, SNILS, INN, passports, plate, MIR card
```

| method | shorthand | prefs |
|---|---|---|
| `name`, `family` | `gender` | `locale` (ISO 639-1) `en` \| `ru` \| `ka`, `script` `native` \| `latin` (ru — ICAO 9303, ka — the 2002 national system) |
| `patronymic` | `gender` | `father`, `script` |
| `region` | `country` | `RU` \| `GE`, `format` `code` (ISO 3166-2) \| `name` \| `en` |
| `city` | `country` | for RU / GE: `region`, `script` |
| `plate` | `country` | `RU` (`А123ВС 77`, `region`) \| `GE` (`AA-123-BB`) |
| `snils` | — | `format: 'digits'` |
| `inn` | `type` | `person` (12) \| `company` (10), `region` |
| `ogrn` | `type` | `company` (13) \| `ip` (15), `region` |
| `kpp`, `oms`, `driverLicense`, `sts`, `pts` | — | `region` (where applicable) |
| `bik` | `region` | — |
| `account`, `corrAccount` | `bik` | account key by the Bank of Russia algorithm |
| `ruPassport` | `region` | `birthdate`, `last`, `first`, `patronymic`, `gender`, `mrz` |
| `gePersonalNumber` | — | — |
| `geIdcard` | — | like `idcard`, `personalNumber` |
| `passport`, `phone`, `postcode`, `cardNumber` | — | also know `RU` and `GE`; `cardNumber` knows the `mir` network |
| `iban` | — | also knows `GE`; Russia has no IBAN, `iban('RU')` throws |
| `person` | `region` | `locale` `en` \| `ru` \| `ka`; `region` is a continent for `en` and an ISO 3166-2 code for `ru` / `ka` |

- **Regions — ISO 3166-2 only** (83 for RU, 12 for GE).
- **Internal passport:** issued at 14, replaced at 20 and 45. The series is the region's OKATO code and the issue year. MRZ `PNRUS` with its own transliteration (Ё=2, Ч=3…). The layout of the second line follows TD3 and has not been checked against a real passport.
- **Format only, no check digits:** OMS policy, KPP, driver's licence, STS, PTS, Georgian personal number.
- **RU and GE phones:** there are no fictional ranges, a number may belong to a real person.

## Devices

```js
r.serial('dell');            // 'J7K2M9P' — only looks like the format
r.mac({ vendor: 'intel' });  // OUI from the IEEE registry (after npm run oui)
```

- **`serial`** (`vendor`): apple, dell, lenovo, hp, asus, gigabyte, msi, intel, amd, nvidia, samsung, xiaomi. **The numbers only look like the format**: vendors do not publish their schemes, the values are not real.
- **`mac({ vendor })`**: OUIs come from the IEEE MA-L registry. The dataset is built by `npm run oui` (downloads `oui.csv` from standards-oui.ieee.org) or `npm run oui -- path/to/oui.csv`. Until the dataset is built, the call throws an error with a hint.

## Telecom and post

| method | shorthand | generates |
|---|---|---|
| `imei` | — | 15 digits: TAC `35` + 6 (format only) + serial + Luhn digit |
| `iccid` | `country` | 19 digits: `89` + the country calling code + number + Luhn digit |
| `imsi` | `country` | 15 digits: MCC (E.212, e.g. 250 for RU, 282 for GE) + MNC + MSIN |
| `s10` | `country` | a UPU S10 tracking number `RA123456785RU` with a check digit; `service` — the two-letter service code |

**Locales** are ISO 639-1 language codes: `en`, `ru`, `ka` (Georgian). Georgia's country code is `GE`, used in `country`.

## Companies

```js
r.company();            // { name: 'Truewave Inc.', legalForm, industry, country, address, phone, email, website, contact, ein (US) }
r.company('ru');        // { name: 'ООО «Стройинвест»', fullName, inn, kpp, ogrn, okved, address, bank: { bik, account, corrAccount }, director, … }
r.company('ka');        // { name: 'შპს „GeoTech“', fullName, identificationCode, address, iban, director, … }
```

| method | shorthand | prefs |
|---|---|---|
| `company` | `locale` | `locale` `en` \| `ru` \| `ka`, `country` (en), `region` (ru / ka, ISO 3166-2), `invalid` |

- **For `ru` all requisites come from one region:** INN, KPP and OGRN start with the region code, BIK with its OKATO code, the city is in that region. The settlement account `40702810…` has the correct key for the BIK.
- **Names are made up from common parts** ("Стройинвест", "Truewave"); a match with a real company is possible. Email and website always use the reserved `.example` / `example.com` domains (RFC 2606).
- **Format only:** EIN (US), Georgian identification code.
- `account` accepts `type`: `person` (`40817810`, the default) or `company` (`40702810`).

## Invalid mode

`{ invalid: true }` — a value of the same format, but with wrong check digits. Handy for negative validation tests.

```js
r.cardNumber({ network: 'visa', invalid: true });  // 16 digits, prefix 4, fails Luhn
r.snils({ invalid: true });                        // 'XXX-XXX-XXX YY' with a wrong pair
r.mrz({ invalid: true });                          // field check digits correct, the composite (last) one is not
```

- Works in every method with check digits: cards, IBAN, LEI, ISIN, ISBN, EAN, VIN, ISO 6346, ABA, ISO 7064, IMEI, ICCID, S10, SNILS, INN, OGRN, OGRNIP, accounts, MRZ (all formats, including `PNRUS`), `company`.
- Only the check part is spoiled: a digit becomes the next one, `X` becomes `0`. The rest of the value stays format-correct.
- The flag affects only the generator created with `invalid` and no other calls.

## Web and geo

```js
r.userAgent();                                  // 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) … Chrome/131.0.0.0 Safari/537.36'
r.userAgent({ browser: 'safari', os: 'ios' });
r.geo('RU');                                    // { lat: 55.7741, lon: 37.6305, city: 'Moscow', country: 'RU' }
r.geo({ city: 'Tbilisi', radius: 3, format: 'decimal' }); // '41.7189,44.8102'
```

| method | shorthand | prefs |
|---|---|---|
| `userAgent` | `browser` | `browser` chrome \| edge \| firefox \| safari (or an array), `os` windows \| macos \| linux \| android \| ios — real pairs only |
| `geo` | `country` | `city`, `radius` (km, 10), `precision` (6), `format` `object` \| `decimal` \| `iso6709` |

- **`geo` draws points around a city centre**, uniformly within a circle, so they almost always land on land, unlike a country's bounding box. City centres are approximate; the dataset is `lib/geo-dataset.js`.

## unique (core)

```js
r.unique(new r.inn('company'), 1000);                 // 1000 distinct INNs
r.unique('{uhexbw:-8:pad=2}', 256);                   // all 256 values
r.unique(new r.person(), 100, { key: p => p.email }); // your own identity
```

The source is a generator (`new r.method(...)`), a template or `(r) => value`. If `tries` attempts (`count * 100 + 1000` by default) do not yield `count` distinct values, it throws a `RangeError`: the value space is too small.

## Scripts

| Command | Does |
|---|---|
| `npm test` | tests by kind: vector, property, contract, error |
| `npm run values` | rebuild the dataset blocks in `VALUES_RND.md` |
| `npm run oui` | build the IEEE OUI dataset for `mac({ vendor })` |
| `npm run bench` | generator speed |

## Links

- Source: [github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-ez](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-ez)
- npm: [https://www.npmjs.com/package/@slnknrr/rnd-ez](https://www.npmjs.com/package/@slnknrr/rnd-ez)
- The engine: [@slnknrr/rnd-im](https://www.npmjs.com/package/@slnknrr/rnd-im)

## Repository layout

Every `@slnknrr` library family lives in one GitHub repository, and **every npm package is a branch** of it — with its own README, tests and releases. A release is a version bump: when a push to the package's branch carries a `package.json` version that is not on npm yet, CI tests it, publishes it to npm and tags it `<package>@<version>` (`v<version>` on a `main` branch).

This package is the `rnd-ez` branch of [`slnknrr-dev/rnd-lib-in-javascript-for-pm_npm`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm); its releases are tagged `rnd-ez@<version>`.

| Branch | npm package | Role |
|---|---|---|
| [`rnd-im`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-im) | [`@slnknrr/rnd-im`](https://www.npmjs.com/package/@slnknrr/rnd-im) | the engine |
| [`rnd-ez`](https://github.com/slnknrr-dev/rnd-lib-in-javascript-for-pm_npm/tree/rnd-ez) | [`@slnknrr/rnd-ez`](https://www.npmjs.com/package/@slnknrr/rnd-ez) | **this package** — standards-correct test data over rnd-im |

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
