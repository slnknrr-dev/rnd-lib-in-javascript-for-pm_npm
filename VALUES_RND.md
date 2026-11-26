# rnd-ez values

What data `rnd-ez` generates, who needs it and why, and where to be careful.

Tables between `<!-- start … -->` and `<!-- end … -->` are built from the datasets' `meta` by `npm run values`. Text outside these blocks is written by hand.

## Who it is for

- **QA and automated tests:** values pass server-side validation (check digits, standard formats). The test exercises your logic instead of failing on the first format check.
- **Negative and edge-case tests:** documentation ranges (RFC 5737, RFC 3849, MAC `00-00-5E-00-53`), reserved domains (RFC 2606), country names with non-ASCII characters (`Åland Islands`).
- **Database seeds and demo environments:** linked people profiles (age ↔ birth date ↔ passport ↔ registration date), identical for the same seed and a fixed `now`.
- **Load tests:** generators made with `new` are compiled once; MAC and UUID are assembled with masks in a buffer.
- **Learning:** readable implementations of Luhn, MOD 97-10, ICAO 9303, ISO 6346.

## Network (RFC)

- **MAC (RFC 7042):** locally administered unicast addresses by default (U/L = 1, I/G = 0) — they never collide with real vendors' addresses. The bits are set by the template's masks.
- **IPv4 / IPv6:** for documentation and examples use `rfc5737` and `rfc3849` — these ranges are not routed. `rfc1918` and `rfc6598` are private networks and CGNAT.
- **UUID (RFC 9562):** v4 and v8 are random, v7 carries a timestamp (`time` or `now`) — handy for testing time ordering.

## Finance and identifiers (ISO, ANSI)

- **IBAN, LEI, ISIN, BIC, ABA:** check digits are correct, but the numbers are random. A collision with a real account is possible; use them only as test data.
- **Card numbers:** Luhn-valid, with the networks' prefixes. For payment gateways use the provider's test numbers (Stripe, Adyen, etc.), not generated ones.

<!-- start cards sha256:bf05c3bc18b9da5e -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ISO/IEC 7812 | public network IIN ranges | 2026-11-12 | 7 | network, ranges, length |
<!-- end cards sha256:bf05c3bc18b9da5e -->

## ISO reference lists

- **ISO 3166-1:** all 249 codes; useful for testing drop-downs, localisation and sorting.
- **ISO 4217:** active codes only. `VED` is real but missing from older ICU tables — a good test for stale dependencies.
- **ISO 639-1:** two-letter language codes.

<!-- start iso3166 sha256:b884ecddd4525c20 -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ISO 3166-1 | ISO 3166 Maintenance Agency (alpha-2, alpha-3, numeric) | 2026-11-12 | 249 | alpha2, alpha3, numeric |
<!-- end iso3166 sha256:b884ecddd4525c20 -->

<!-- start iso4217 sha256:9092d6849a1917c9 -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ISO 4217 | ISO 4217 list one (no funds, metals, testing codes) | 2026-11-12 | 155 | code |
<!-- end iso4217 sha256:9092d6849a1917c9 -->

<!-- start iso639 sha256:f9765e81d4c6a8cd -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ISO 639-1 | ISO 639 Registration Authority | 2026-11-12 | 183 | code |
<!-- end iso639 sha256:f9765e81d4c6a8cd -->

<!-- start incits38 sha256:c989c10a1639281b -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ANSI INCITS 38 (FIPS 5-2) | INCITS 38:2009 | 2026-11-12 | 57 | alpha, numeric, kind |
<!-- end incits38 sha256:c989c10a1639281b -->

## People

- **Given names, surnames, streets:** English, common in the US. For locale-specific data see Russia and Georgia below.
- **US and Canada phones:** the fictional `555-01xx` range. **Other countries have no fictional ranges — a number may belong to a real person.** Do not use generated numbers for real calls or SMS.
- **Passports and MRZ (ICAO 9303):** the passport is valid "today": 10 years, or 5 if issued before age 16. Transliteration is simplified (`Ü` → `U`). Germany in the MRZ is `D<<`.

<!-- start countries sha256:ba07b185ba97cbfc -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ITU-T E.164 calling codes, national postcode formats | curated list (29 countries) | 2026-11-12 | 29 | name, alpha2, region, code, postcode, phone, passport, cities |
<!-- end countries sha256:ba07b185ba97cbfc -->

<!-- start names sha256:ee52e46c18812a7e -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none (common US given names) | curated list | 2026-11-12 | 60 | gender, name |
<!-- end names sha256:ee52e46c18812a7e -->

<!-- start surnames sha256:78ed36fdf02ce074 -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none (common US surnames) | curated list | 2026-11-12 | 40 | name |
<!-- end surnames sha256:78ed36fdf02ce074 -->

<!-- start streets sha256:638025365cefae7c -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none | curated list | 2026-11-12 | 25 | name |
<!-- end streets sha256:638025365cefae7c -->

## Russia

- **Regions — ISO 3166-2:RU only** (83 federal subjects). It is the neutral international standard; alternative lists are not used.
- **Vehicle plate region codes:** the main code and the known extra ones (77, 97, 99, 177… for Moscow). Extra codes are not listed for every region.
- **Internal passport:** issued at 14, replaced at 20 and 45. The series is the region's two OKATO digits plus the last two digits of the issue year; the division code starts with the region code. MRZ `PNRUS` uses the "modernised Clair" transliteration (Ё=2, Ч=3, Ш=4, Щ=W, Ъ=X, Ь=9, Э=6, Ю=7, Я=8, Й=Q). The transliteration table and check-digit positions match the public description; the layout of the second line follows TD3 and has not been checked against a real passport.
- **International passport:** TD3, ICAO 9303 transliteration (Щ=SHCH, Ю=IU, Я=IA).
- **SNILS, INN, OGRN, OGRNIP, account key:** check digits by the official algorithms, verified against public examples (SNILS 112-233-445 95, INN 7707083893, OGRN 1027700132195, correspondent account 30101810400000000225 for BIK 044525225).
- **OMS policy, driver's licence, STS, PTS, KPP:** format only, no check digits.
- **Phones:** there are no fictional ranges — a number may belong to a real person.
- **OKATO and plate codes** come from public registers and have not been checked against the primary source.

<!-- start ruRegions sha256:ae321e0a5761198e -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ISO 3166-2:RU; OKATO (OK 019-95); vehicle region codes (GOST R 50577) | ISO 3166-2 list; OKATO and vehicle codes from public registers, not verified against the primary source; extra vehicle codes listed only for large regions | 2026-11-12 | 83 | code, name, en, okato, plates, capital, cities |
<!-- end ruRegions sha256:ae321e0a5761198e -->

<!-- start ruNames sha256:a45245fa8103fdff -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none (common Russian given names) | curated list; patronymics by the standard rules (Илья -> Ильич / Ильинична) | 2026-11-12 | 60 | gender, name, son, daughter |
<!-- end ruNames sha256:a45245fa8103fdff -->

<!-- start ruSurnames sha256:aa368f4856fb29b4 -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none (common Russian surnames) | curated list; feminine forms by the standard rules | 2026-11-12 | 58 | name |
<!-- end ruSurnames sha256:aa368f4856fb29b4 -->

## Georgia

- **Regions — ISO 3166-2:GE only** (12 entries, as in the standard).
- **Given names and surnames** in Mkhedruli, in their document form (დავით, not დავითი). Latin script follows the 2002 national system; apostrophes are dropped in documents and the MRZ.
- **Personal number** (11 digits) and ID card number — format only: there is no public check-digit algorithm. The personal number goes into the optional data field of MRZ TD1.
- **Vehicle plates:** `AA-123-BB`.

<!-- start geRegions sha256:caee6581fcceaa6b -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ISO 3166-2:GE | ISO 3166-2 list; Georgian names in Mkhedruli | 2026-11-12 | 12 | code, name, en, capital, cities |
<!-- end geRegions sha256:caee6581fcceaa6b -->

<!-- start geNames sha256:fd6378130f49ba2e -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none (common Georgian given names) | curated list, Mkhedruli; Latin by the national romanization (2002) | 2026-11-12 | 40 | gender, name |
<!-- end geNames sha256:fd6378130f49ba2e -->

<!-- start geSurnames sha256:707cd48dd1122556 -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none (common Georgian surnames) | curated list, Mkhedruli; Latin by the national romanization (2002) | 2026-11-12 | 28 | name |
<!-- end geSurnames sha256:707cd48dd1122556 -->

## Devices

- **MAC by vendor** (`mac({ vendor })`): OUIs come only from the IEEE MA-L registry via `npm run oui`, never typed from memory. The address is globally administered (U/L = 0), unicast.
- **Serial numbers only look like the real format.** Vendors do not publish their schemes; the values are not real and do not pass a vendor check.

<!-- start serials sha256:3e27122f1de4994e -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| none (vendor formats are not public) | formats seen on public product labels; generated values are not real serial numbers | 2026-11-12 | 12 | vendor, patterns, note |
<!-- end serials sha256:3e27122f1de4994e -->

<!-- start oui sha256:b3fd3c37c1a90f59 -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| IEEE 802 (MA-L registry) | https://standards-oui.ieee.org/oui/oui.csv | 2026-11-12 | 7231 | vendor, oui |
<!-- end oui sha256:b3fd3c37c1a90f59 -->

## Web and geo

- **User-Agent:** strings in the modern reduced format (Chrome and Edge — `.0.0.0`), only real browser / OS pairs, versions from recent ranges. Good for testing UA parsing, logs and analytics; not enough to emulate a specific device.
- **Geo:** points uniformly inside a circle around a city centre (10 km by default) — so they almost always land on land, unlike a country's bounding box. Centres are approximate (about 0.01°).

<!-- start geo sha256:40eb35f7c40a55cc -->
| standard | source | as of | records | columns |
|---|---|---|---|---|
| ISO 6709 coordinates, WGS 84 | approximate city centres (about 0.01 degree), not survey data | 2026-11-12 | 44 | country, city, lat, lon |
<!-- end geo sha256:40eb35f7c40a55cc -->
