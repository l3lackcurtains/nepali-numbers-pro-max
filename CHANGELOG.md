# Changelog

## [2.1.0](https://github.com/l3lackcurtains/nepali-numbers-pro-max/compare/v2.0.0...v2.1.0) (2026-11-28)


### Features

* add currency words with symbol functions for Nepali and English ([39ed931](https://github.com/l3lackcurtains/nepali-numbers-pro-max/commit/39ed93105b5b0ca07b3b307f1126b3f11bbc9f7b))
* enhance release script with detailed usage instructions and preflight checks ([d168800](https://github.com/l3lackcurtains/nepali-numbers-pro-max/commit/d1688001a9510b7a063cb898c903f2f01b0f271e))
* modernize toolchain and fix correctness issues for 2026-2027 ([4fa33b5](https://github.com/l3lackcurtains/nepali-numbers-pro-max/commit/4fa33b5994463c6d49daeec2663595b2099839d2))

## [2.0.0] - 2026-11-28

> **Major release.** Money arithmetic is now decimal-exact, so results can differ by one paisa from the previous binary-float behaviour — the new results are the correct ones. Read the *Changed (BREAKING)* list below before upgrading.

### Added
- Internal exact-decimal core (`src/decimal.ts`): every money computation now runs on the
  **shortest round-trip decimal representation** of the input, so `1.005` rounds to `1.01`
  instead of the binary `1.00499999999999989…` → `1.00`.
- The exact-decimal helpers (`toDecimalParts`, `toDecimalRatio`, `roundRationalToInt`,
  `roundDecimalParts`, `formatDecimalParts`, `expandExponential`) are internal to `src/decimal.ts`
  and are **not** part of the public API.

### Fixed
- **`roundPaisa` rounded the binary value**, so `1.005 → 1.00`, `1.015 → 1.01`, `0.145 → 0.14`.
  It now rounds the decimal representation exactly.
- **`rupeeToPaisa` disagreed with `parseAmount`** (`1.005` → `100n` vs `101n`). Both now use
  the same decimal-exact path.
- **`multiplyAmount` / `divideAmount` did the maths in float rupee space**; they are now exact
  in paisa space (off-by-one-paisa fixes).
- **`NepaliMoney.multiply` / `.divide` / `.split()`** were off by one paisa for ~2.3% of random
  inputs and lost paisa precision above 9e13. Now exact BigInt maths.
- **`formatNPR` re-rounded the binary value** and returned exponential notation for |x| ≥ 1e21
  (`"Rs. 99,99,99,99,99,99,99,98,68,928.00"`). Now `"Rs. 1,00,00,00,00,00,00,00,00,00,000.00"`.
- **`stripNprSymbol` stripped "Rs/NPR/रु" anywhere**, mangling words (`"Bars" → "Ba"`,
  `"first" → "fit"`, `"रुपैयाँ" → "पैयाँ"`). Now only standalone symbols are stripped.
- **`groupNepali` mangled exponent notation** (`groupNepali(1e21)` → `"1e,+21"`). Now expanded.
- **`groupNepali` produced double commas** for pre-grouped input (`"1,234"` → `"1,,234"`).
- **`groupNepali` passed non-numeric strings through unvalidated** (`"abc"` → `"abc"`). Now throws.
- **`groupNepali` did not group Devanagari-digit input** (the regex only matched ASCII digits).
- **`parseAmount("(-100)")` parsed as positive 100** — the minus toggled the accounting-paren flag.
- **`parseNepaliWords` added the paisa to the rupee total** (`"… रुपैयाँ पच्चीस पैसा मात्र"` → `1025`
  instead of `1000`). `parseNepaliCurrencyWords` is the split API.
- **`parseNepaliCurrencyWords` accepted a paisa ≥ 100**, violating the documented 0–99 contract.
- **`toNepaliWords` crashed for values ≥ 10²¹** (`TypeError: Cannot read properties of undefined`).
  Now a clear `RangeError` naming the limit (10²¹ − 1).
- **`toNepaliOrdinal(11)` produced `"एघारऔँ"`** — a cardinal ending in र contracts to रौँ.
  Now `"एघारौँ"`.
- **`formatCompactEnglish({ long: true })` used the short `"K"` suffix**, giving `"1.2K"` instead
  of `"1.2 thousand"`.
- **Fractions were not reduced** — `2/4` gave `"दुई भाग चार"` instead of `"आधा"`.
- **`decimalToNepaliFraction` never matched negative values** (`-0.5` → `null`).
- **`formatPercent` / `formatPercentDevanagari` crashed** for values whose string form has no
  `"."` (e.g. `1e-7`) — `TypeError: decimals is not iterable`.
- **`formatNPRCompact` ignored** its own `devanagari` and `symbolPosition` options.
- **Invalid numeric strings** raised a raw `SyntaxError: Cannot convert abc to a BigInt`; now a
  clear `TypeError`.
- Removed dead internal helpers `isAnyDigit` and `bigPow10`.

- **Grouping now expands exponent mantissas with an omitted integer or fraction part** — `groupNepali(".5e2")` → `"50"` (was `".5e2"`), `groupNepali("1.e2")` → `"100"`. Generated zeros now follow the mantissa's script, so `groupNepali("१.५e२")` → `"१५०"`.

### Changed (BREAKING)
- `roundPaisa`, `rupeeToPaisa`, `multiplyAmount`, `divideAmount`, `NepaliMoney.multiply` /
  `.divide` / `.split()` now use decimal-exact arithmetic — results can differ by one paisa
  from the previous binary-float behaviour (the new results are the correct ones).
- `stripNprSymbol` no longer strips symbol-like substrings inside words.
- `groupNepali` / `groupWestern` throw a `TypeError` for non-numeric strings and no longer
  produce double commas.
- `parseNepaliWords` returns only the rupee part for currency text.
- `parseNepaliCurrencyWords` throws a `RangeError` for a paisa part ≥ 100.
- `toNepaliWords` throws a `RangeError` above 10²¹ − 1.
- `toNepaliOrdinal(11)` is now `"एघारौँ"`.
- `formatCompactEnglish` with `long: true` now uses the long suffix.
- `decimalToNepaliFraction` now returns a value (prefixed `"ऋणात्मक"`) for negative inputs.
- `absBigInt`-style internal parsing errors are now `TypeError`, not `SyntaxError`.

### Post-release review
- CI, release and `prepublishOnly` now run `npm run build` **before** `npm run lint`. `dist/` is gitignored, so publint on a fresh checkout previously failed with seven missing-file errors.

### Tooling
- Toolchain upgraded to the 2026 stack: **tsup 9**, **TypeScript 6** (the JS-based release that
  matches the TS 7 type system), **Vitest 5**, Node **≥ 22**, ES2022 target.
- `exports` map restructured to per-condition types (`import` → `.d.ts`, `require` → `.d.cts`).
  Previously CommonJS consumers on `moduleResolution: node16` received ESM type declarations
  (`arethetypeswrong` reported *"Masquerading as ESM"*); it is now clean in every resolution mode.
- `tsconfig.json`: ES2022 target/lib, `moduleDetection: force`, `verbatimModuleSyntax: true`.
- Added a GitHub Actions CI workflow: typecheck → test → **publint** → build, on Node 22 and 24.
- Added `publint` as a devDependency and a `npm run lint` script — it catches packaging mistakes
  (bad `exports` maps, missing files, wrong `main`/`types`) before they reach a registry.

## [1.1.1] - 2026-05-11

### Changed
- Simplified `applyIndianGrouping` internals to a single regex — no behaviour or API change.

## [1.1.0]

- Initial feature release.
