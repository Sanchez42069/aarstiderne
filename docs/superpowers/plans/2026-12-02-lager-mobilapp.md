# Lager-mobilapp Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** An offline-capable iPhone PWA with four screens: emballage counting (Hal 1, 59 rows), samlet oversigt with CSV export, label generator with Code128, and scanner login barcodes.

**Architecture:** Static files, no build step. Pure logic lives in small ES modules under `app/js/` and is unit-tested with `node --test`. UI views under `app/js/ui/` render into one `index.html` via hash routing (`#/`, `#/count`, `#/count/<sideId>/<rowIdx>`, `#/summary`, `#/label`, `#/drinks`, `#/login`). A service worker precaches every file. State lives in `localStorage` under one key.

**Tech Stack:** HTML, CSS, vanilla JS (ES modules), Node 22 `node --test` for logic, Playwright with Chrome (`/usr/bin/google-chrome`) at iPhone viewport for UI smoke tests, Pillow for the PNG icons.

**Spec:** `docs/superpowers/specs/2026-12-02-lager-mobilapp-design.md`

## Global Constraints
- All UI text is Danish.
- No network requests at runtime. No CDN, no external barcode service. Everything must work offline after the first load.
- Counting values: `null` = ikke optalt (shown as "–"), `0` = ingen. Never coerce null to 0 in storage or export.
- Scanner login user code = prefix ∈ {SCAN, JBK, VIK} + number, 1–2 digits, **no leading zero added**: 7 → `SCAN7`, 12 → `SCAN12`. Input "07" is stored as typed digits, then normalised with `parseInt`, so "07" → `SCAN7`.
- The password barcode is separate. Default `0000`, editable.
- Label barcode data = `70260066` + K-kode (e.g. `70260066K530`), Code128.
- iPhone first: `inputmode="numeric"`, tap targets ≥ 44 px, `apple-mobile-web-app-capable`, apple-touch-icon PNG 180×180.
- Barcodes are always drawn black on white with a quiet zone of ≥ 10 modules on each side, regardless of theme.

## Review Focus
1. App opened with stale or corrupt `localStorage` (old schema, invalid JSON) → it must start with defaults and not show a blank screen. Test: `store.test.mjs › loads defaults on corrupt JSON`.
2. Typing a non-digit or a third digit in the login number field → the field ignores it and the barcode never shows `SCAN` with no number. Test: `scanlogin.test.mjs › rejects empty, 3-digit and non-digit`.
3. A drink name containing æøå or a comma → the label still renders (Code128 data is only prefix + K-kode) and the CSV escapes it. Tests: `code128.test.mjs › rejects non-ASCII`, `export.test.mjs › quotes commas`.
4. Pressing − on an empty ("–") value → it stays empty instead of going to −1. Pressing − at 0 stays at 0. Test: `counting.test.mjs › decrement floors`.
5. Second visit with no network → the app opens from cache. Test: Task 7 offline Playwright check.

---

### Task 1: Static data and Code128 encoder

**Files:**
- Create: `app/js/data.js`, `app/js/code128.js`
- Test: `tests/data.test.mjs`, `tests/code128.test.mjs`
- Create: `package.json` with `{"type":"module","scripts":{"test":"node --test tests/"}}`

**Interfaces:**
- Produces: `SIDES: Array<{id:string, name:string, rows:string[]}>` (ids `g08u, g09u, g09l, g10u, g10l, g11u, g11l`, names like `"Gang 08 · Ulige"`, rows copied verbatim from the spec, e.g. `"08-01 til 08-09"`). `TYPES: Array<{id, name, varenr}>` in spec order (`eps 191003, eur 193001, halfeur 193002, stor 196011, mellem 196012, lille 196013`). `OTHER_TYPES` (5 items from the spec, with ids). `DEFAULT_DRINKS: Array<{name, kcode}>` (7 items). `LOCATIONS` (4 items). `BARCODE_PREFIX = "70260066"`. `LOGIN_PREFIXES = ["SCAN","JBK","VIK"]`.
- Produces: `encode128(text:string): number[]` returns bar/space module widths, including start, check and stop, using Code Set B. Throws `Error` for chars outside ASCII 32–126. `toSVG(text:string, {height?:number, module?:number}): string` returns an `<svg>` with a white background, a 10-module quiet zone and black `<rect>` bars.

- [ ] **Step 1: Write failing tests.** `data.test.mjs`: there are 59 rows in total; per-side counts are 5,5,9,10,13,9,8; `TYPES.map(t=>t.varenr)` deep-equals the spec list; there are 7 drinks, and K530 maps to "Cal Valls Lemonade 750 ml". `code128.test.mjs`: `encode128("SCAN7")` sums to 11·(len+3)+2 modules = 90; the check value for "SCAN7" is (104 + Σ value·pos) mod 103 (assert the computed widths of the check char against the table); "70260066K530" encodes without throwing; `encode128("Æ")` throws (rejects non-ASCII); `toSVG("0000")` contains `fill="#fff"` and ≥ 1 `<rect`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement both modules. The Code128 B pattern table (107 entries, as widths strings like "212222") goes in `code128.js`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: data constants and code128 encoder`.

### Task 2: Store and counting logic

**Files:**
- Create: `app/js/store.js`, `app/js/counting.js`
- Test: `tests/store.test.mjs`, `tests/counting.test.mjs`

**Interfaces:**
- Consumes: `SIDES, TYPES, OTHER_TYPES, DEFAULT_DRINKS` from data.js.
- Produces the state shape `State = {v:1, counts:{[sideId]:{[rowIdx]:{done:boolean, vals:{[typeId]:number|null}}}}, crates:{lille:{eur,kasse}, mellem:{...}, stor:{...}} (number|null), other:{[otherId]:number|null}, drinks:[{name,kcode}], label:{drink:"K532", location:"A_BARRIT", w:100, h:50}, login:{prefix:"SCAN", num:"", pass:"0000"}}`.
- `defaultState(): State`. `loadState(storage=localStorage): State` merges saved data over the defaults and returns the defaults on missing or invalid JSON or a wrong `v`. `saveState(s, storage=localStorage): void`.
- `counting.js` (pure): `setVal(s, sideId, rowIdx, typeId, v:number|null): State`, `step(s, sideId, rowIdx, typeId, delta:±1): State` (null + 1 → 1, null − 1 → null, 0 − 1 → 0), `setDone(s, sideId, rowIdx, done)`, `progress(s): {done:number, total:59, bySide:{[id]:{done,total}}}`, `totals(s): {[typeId]: number|null}` (null when no value counted anywhere, including crates), `eurSplit(s): {fromAisles:number|null, fromCrates:number|null}`, `checks(s): {doneWithoutValues:number, over1000:number}`, `resetCounts(s): State` (clears counts, crates and other; keeps drinks, label and login).

- [ ] **Step 1: Write failing tests.**
  - store: `loads defaults on corrupt JSON` (a fake storage returns "{bad"); round-trip save → load is equal; an unknown `v` gives defaults; a saved login is kept.
  - counting: `decrement floors` (the null and 0 cases above); `totals` of an empty state are all null; setting eps=3 in g08u row 0 and eps=0 in g10l row 2 gives totals.eps 3; crates.stor.kasse=2 plus aisle stor=1 gives totals.stor 3; crates eur lille 1 + mellem 2 → eurSplit.fromCrates 3 and totals.eur includes it; `checks` counts a done row with all-null vals as 1 and a value 1001 as over1000 1; `progress().total === 59`; `resetCounts` keeps `drinks`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3:** Implement. All functions return new objects (`structuredClone`) and never mutate their input.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat: state store and counting logic`.

### Task 3: Scanner login, label and export logic

**Files:**
- Create: `app/js/scanlogin.js`, `app/js/export.js`
- Test: `tests/scanlogin.test.mjs`, `tests/export.test.mjs`

**Interfaces:**
- Consumes: `totals, eurSplit` (Task 2), `TYPES, OTHER_TYPES, BARCODE_PREFIX` (Task 1).
- Produces: `sanitizeNum(input:string): string` keeps only the first 2 digits. `userCode(prefix, num:string): string|null` returns null if the prefix is not in `LOGIN_PREFIXES` or num is empty, otherwise `prefix + String(parseInt(num,10))`. `labelData(kcode): string` returns `BARCODE_PREFIX + kcode`. `toCSV(s): string` uses `;` as separator (Danish Excel), UTF-8 with BOM `﻿`, and `\r\n` line ends. Its rows: the header `Emballagetype;Varenummer;I alt`, then the 6 types, an empty line, `EUR-paller fra gangene;;n`, `EUR-paller fra trækasser;;n`, an empty line, then the 5 other types. Null is written as an empty cell. Fields containing `;`, `"` or a newline are quoted.

- [ ] **Step 1: Write failing tests.** `userCode("SCAN","7")==="SCAN7"`, `userCode("JBK","12")==="JBK12"`, `userCode("VIK","07")==="VIK7"`; `rejects empty, 3-digit and non-digit`: `sanitizeNum("1a23")==="12"`, `userCode("SCAN","")===null`, `userCode("FOO","1")===null`; `labelData("K530")==="70260066K530"`. export: starts with BOM; the second line is `EPS-kasse;191003;` for an empty state; `quotes commas`: a name containing `;` is quoted; a total of 0 is written as `0`, not empty.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat: scanner login codes, label data, csv export`.

### Task 4: App shell, routing, forside and scanner-login screen

**Files:**
- Create: `app/index.html`, `app/styles.css`, `app/js/main.js`, `app/js/ui/home.js`, `app/js/ui/login.js`, `app/js/ui/util.js`
- Test: `tests/ui.spec.py` (Playwright, iPhone 14 viewport 390×844)

**Interfaces:**
- Consumes: everything above.
- Produces: `main.js` keeps a module-level `state` and exports `getState()` and `update(fn: (s)=>State)`. `update` saves and re-renders. The router maps the hash to `render<View>(root, ctx)`, where `ctx = {state, update, go(hash)}`. `util.js`: `h(tag, attrs, ...children)` DOM helper, `share(file:File|null, text?)`. `share` uses `navigator.share({files})` when `navigator.canShare` allows it and otherwise falls back to an `<a download>` link.
- Forside: 4 tiles as in the approved sketch (Optælling with progress bar "x af 59 rækker", Etiketgenerator, Scanner-login, Samlet oversigt). Sticky header "JBK · Hal 1".
- Login screen: a segmented control for SCAN/JBK/VIK, a number `<input inputmode="numeric" maxlength="2">` wired through `sanitizeNum`, two white cards ("Bruger" + text, "Adgangskode" + text) with `toSVG` barcodes at full width, and a small "Ret adgangskode" field. It requests `navigator.wakeLock.request('screen')` inside try/catch. Saves to `state.login` on every change.

- [ ] **Step 1:** Write a Playwright test: open `index.html` through `python3 -m http.server`; 4 tiles are visible; tap Scanner-login, choose JBK, type "7" → the text `JBK7` is visible and 2 `svg` elements are present; type "a" and a third digit → the value stays ≤ 2 digits; reload → JBK7 is still shown.
- [ ] **Step 2:** Run `python3 -I tests/ui.spec.py`. Expected: FAIL.
- [ ] **Step 3:** Implement. Styling: system font, light and dark via `prefers-color-scheme`, safe-area insets (`env(safe-area-inset-*)`).
- [ ] **Step 4:** Run → PASS. Screenshot `tests/out/login.png` and look at it.
- [ ] **Step 5:** Commit `feat: app shell, home and scanner login`.

### Task 5: Counting screens and samlet oversigt

**Files:**
- Create: `app/js/ui/count.js`, `app/js/ui/summary.js`
- Modify: `app/js/main.js` (routes), `tests/ui.spec.py`

**Interfaces:**
- Consumes: `step, setVal, setDone, progress, totals, eurSplit, checks, resetCounts, toCSV`, `share`.
- `#/count` lists the 7 sides with `done/total`, plus a "Trækasser og paller" entry. `#/count/<sideId>` lists the rows with green/grey status. `#/count/<sideId>/<rowIdx>` shows one row: the header "Gang 10 · Lige", "Række … · n af N", hint text "Række: fra pæl til pæl = 3 buffer- eller EUR-pallepladser.", 6 lines with − [value] + where tapping the value opens a numeric input (an empty input sets null), values > 1000 are highlighted in orange, a "Forrige" button, and a "Færdig, næste" button that sets done and goes to the next row (on the last row it goes back to the list). A done row also shows a "Ikke færdig" toggle. `#/count/crates` shows a 3×2 grid of numeric inputs.
- `#/summary` shows the totals per type (empty shows "–"), the EUR split, the 5 other-type inputs, the checks (warning colour when > 0), an "Eksportér (CSV)" button that calls `share(new File([toCSV(s)], "emballage-hal1-YYYY-MM-DD.csv", {type:"text/csv"}))`, and a "Nulstil optælling" button behind a `confirm()` dialog. After a counting change it shows an inline banner "Husk at eksportere, når du er færdig".

- [ ] **Step 1:** Extend the Playwright test: go to Gang 08 Ulige row 1 and tap + on EPS 3×, then "Færdig, næste" → the header shows row 2; back on the forside the progress shows "1 af 59"; the summary shows EPS 3; tapping − on an empty field keeps "–"; export triggers a download whose content starts with BOM + `Emballagetype;`.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Take screenshots of the row and the summary and look at them.
- [ ] **Step 5:** Commit `feat: counting flow and summary with export`.

### Task 6: Label generator and drink list editor

**Files:**
- Create: `app/js/ui/label.js`, `app/js/ui/drinks.js`
- Modify: `app/styles.css` (print rules), `app/js/main.js`, `tests/ui.spec.py`

**Interfaces:**
- Consumes: `labelData`, `toSVG`, `state.drinks`, `state.label`, `LOCATIONS`.
- `#/label` has a drink `<select>` ("navn – K-kode"), a location `<select>`, the size in mm (w, h number inputs), and a preview `.label` box sized `w mm × h mm` with the barcode, the K-kode (large), the name, today's date `DD-MM-YYYY` and the location. A "Print" button calls `window.print()`, and the `@media print` rules plus a dynamically injected `@page { size: Wmm Hmm; margin:0 }` print only the label. A "Del som billede" button rasterises the label SVG to PNG through a canvas and calls `share`. A link goes to "Rediger drikkeliste".
- `#/drinks` lists the drinks with edit/delete and an add form (name, K-kode). The K-kode is normalised to uppercase and must match `/^[A-Z0-9]{1,20}$/`, otherwise an inline error "Kun bogstaver og tal". Deleting the drink that is currently selected falls back to the first drink.

- [ ] **Step 1:** Extend the Playwright test: the default label shows the first drink (`K532`, Pink grapefrugtsaft 50 cl); choosing "Appelsinjuice 750 ml – K745" shows `K745` and today's date; adding the drink "Test, æble" with K-kode "k999" makes it appear as K999 in the select; K-kode "æ" shows the error.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run → PASS. Take a screenshot of the label and look at it. Also render the label SVG at 3× and decode it with `pyzbar` if available, asserting the data is `70260066K745`. If pyzbar is missing, note that and skip.
- [ ] **Step 5:** Commit `feat: label generator and drink list`.

### Task 7: PWA, offline and deploy files

**Files:**
- Create: `app/manifest.webmanifest`, `app/sw.js`, `app/icons/icon-180.png`, `icon-192.png`, `icon-512.png` (generated by `tools/make_icons.py` with Pillow: a dark square with a white "H1"), `README.md` (install and deploy steps in Danish: GitHub Pages from `/app` or copy to the VPS behind HTTPS; iPhone "Føj til hjemmeskærm")
- Modify: `app/index.html` (manifest link, apple meta tags, SW registration), `tests/ui.spec.py`

**Interfaces:**
- `sw.js`: `const VERSION = "v1"`, precaches the explicit list of every file under `app/`, cache-first for same-origin GET, deletes old caches on activate. `main.js` calls `navigator.storage?.persist?.()` once.

- [ ] **Step 1:** Extend the Playwright test (`offline` check): load once, wait for `navigator.serviceWorker.ready`, call `context.set_offline(True)`, reload → the forside tiles are visible.
- [ ] **Step 2:** Run → FAIL. **Step 3:** Implement. **Step 4:** Run the whole suite (`npm test && python3 -I tests/ui.spec.py`) → all PASS.
- [ ] **Step 5:** Commit `feat: installable offline PWA`.
