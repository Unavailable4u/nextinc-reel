# Patch notes (the handoff log)

Every patch appends an entry here. Format:

```
## Patch NN - Title  (date)
Files created / changed:
PUBLIC API (exports, signatures, props with types):
Decisions and conventions later patches must follow:
Known issues:
Warnings for the next patch:
Checks run and results (paste the summary of `npm run motion` where relevant):
```

Versions pinned in Patch 00: Node >=20 (built and tested on 22.23; `.nvmrc` not used), Remotion 4.0.540 (same as `minilocker-film`; `@remotion/cli`, `bundler`, `renderer`, `three`, `zod-types` all 4.0.540), React 18.3.1, react-dom 18.3.1, three 0.170.0 (+ @types/three 0.170.0), @react-three/fiber 8.17.14 (the v8 line, which supports React 18), @react-three/drei 9.122.0, @react-three/postprocessing 2.19.1, postprocessing 6.39.6, sharp 0.35.5, zod 3.22.3 (what Remotion's schema props need), esbuild 0.25.12 (dev: tests and tools), TypeScript 5.9.3, ffmpeg 6.1.1 (the build machine's; yours may differ, nothing uses ffmpeg before Patch 24). `npm install` resolves with no peer-dependency conflicts; npm prints one deprecation notice for `three-mesh-bvh@0.7.8`, which comes from drei 9 and is harmless.

---

## Patch 00 - Scaffold, config, core math, prompt tool  (2026-11-09)

**Files created / changed:**
`package.json` (exact pins, scripts), `tsconfig.json` (strict), `remotion.config.ts` (OpenGL `angle`), `.vscode/extensions.json`, `src/index.ts`, `src/Root.tsx`, `src/ReelFilm.tsx`, `src/config/timeline.ts`, `src/lib/{ease,spring,prng,noise,units,hash,fonts}.ts`, `tools/make-prompt.mjs`, `tools/run-tests.mjs`, `tools/print-timeline.mjs`, `scripts/stub.mjs`, `scripts/lib/env.mjs`, `tests/harness.ts`, `tests/core.test.ts`.

**PUBLIC API:**
- `config/timeline.ts` (no imports, readable by plain `node`): `FPS=60`, `BEAT=30`, `BAR=120`, `TOTAL=5400`, `WIDTH=1920`, `HEIGHT=1080`; `sec(s)`, `beat(n)`, `bar(n)`, `f(n)`; `type Regime`; `interface Shot { id, name, from, to, regime }` (`to` inclusive); `SHOTS: readonly Shot[]` (S00..S25, copied from guide 01); `checkTimeline(shots?, total?)` (runs at import: throws unless contiguous, in order, whole bars, summing to 5400); `shotAt(frame): Shot`; `clockAt(frame): { beat, bar, beatInBar, frameInBeat }` (0-based); `timecode(frame): "m:ss.ss"`; `CUT_FRAMES: number[]`.
- `lib/ease.ts`: `cubicBezier(x1,y1,x2,y2)`, `signature`, `arrive`, `lift`, `linear`, `clamp`, `clamp01`, `lerp`, `progress(frame, from, to)`, `remap(v, inA, inB, outA, outB, ease?)`, `EASES`, `type EaseName`.
- `lib/spring.ts` (closed form, no loop): `interface SpringSpec { zeta, hz }`, `SPRINGS.{cover, settle, bookSway}`, `springAt(tSeconds, spec, from=0, to=1, v0=0)`, `springFrames(frame, startFrame, spec, fps, from, to, v0)`, `settleTime(spec, tol)`.
- `lib/prng.ts`: `prng(seed): () => number` (mulberry32), `range`, `int`, `gauss`. `lib/noise.ts`: `makeNoise(seed): { n1, n2, fbm1 }` in [-1, 1]. `lib/hash.ts`: `fnv1a`, `hashString`, `stableStringify`, `hashObject`. `lib/units.ts`: `CM`, `MM`, `INCH`, `deg`, `toDeg`, `mm`, `inch`, `BOOK_TRIM {w:15.2, h:22.9}`.
- `lib/fonts.ts`: `loadFonts(): Promise<void>` (FontFace + `delayRender`; a missing font logs a warning instead of hanging a render), `FONT_FACES`, `stacks.{serif, mono}`, `FAMILY_SERIF`, `FAMILY_MONO`.
- `tools/make-prompt.mjs`: `node tools/make-prompt.mjs <n> [--repo-site <path>] [--repo-film <path>]` writes `prompts-out/patch-NN.md`; `--all` checks that all 27 patch files assemble. Understands the header shorthand in your patch files ("sections 4-6", "Act 2-5", "(Master shot list)", bare file names after a path, globs like `src/book/rig/*.ts`); lists missing files; binary reference files (PNG) are not pasted as text, the tool tells you to attach them.
- Scripts: `studio`, `typecheck`, `test`, `timeline`, `prompt`; stubs that print "created by Patch NN": `bench`, `motion`, `stills`, `qr:check`, `audit`, `render`.

**Decisions and conventions later patches must follow:**
- Added `src/lib/fonts.ts` (the guide's architecture lists it, and Patch 08 pastes it as "existing", but no patch created it). Patch 08's `paint/typography.ts` can import `loadFonts`/`stacks` from it instead of writing a second loader.
- `timeline.ts` stays import-free so `node -e "import('./src/config/timeline.ts')..."` works on Node 22+; on Node 20 use `npm run timeline`.
- Test harness: `npm test` bundles `tests/*.test.ts` with esbuild and runs them under Node (no framework). Put pure-logic tests there; visual checks stay stills.
- All `.mjs` scripts share `scripts/lib/env.mjs` (arguments, bundle, `renderPng`, browser options). Unknown flags exit 2. `REMOTION_BROWSER_EXECUTABLE` and `REMOTION_GL` select the browser and the WebGL backend (`angle` default; `swangle` = software).
- `Composition` props use `type` aliases (not `interface`), because Remotion requires `Record<string, unknown>`.

**Known issues:** none in this patch's scope.

**Warnings for the next patch:** the shot table's regimes for S15, S21, S22 are copied as written (`R2`, `R3/2`, `R2/4`).

**Checks run and results** (build machine: Linux, Node 22.23, software WebGL, not your Windows/GPU machine; the Studio window itself was not opened, `remotion compositions` was used instead):
`npx tsc --noEmit` 0 errors. `npm test` 36/36. `npm run timeline` prints 5400 frames, 26 shots. `node -e` import prints `TOTAL 5400 | 26 shots`. `npx remotion compositions` lists `ReelFilm 60 fps 1920x1080 5400 frames (90.00 sec)` first, `DevPlate` second. Readout rendered at frames 0, 239, 240, 1080, 2760, 3960, 5399: S00, S00, S01, S05, S14, S22, S25 as expected. `node tools/make-prompt.mjs --all`: all 27 assemble, every guide section resolved.

---

## Patch 01 - Site data sync and typed selectors  (2026-11-09)

**Files created / changed:**
`scripts/sync-site.mjs`, `scripts/test-select.mjs`, `src/data/types.ts`, `src/data/select.ts`, `src/data/site-snapshot.json` (generated, commit it), `src/config/bookText.ts`, `tests/select.test.ts`; media copied by `--copy-media` into `public/site/` and `public/fonts/`.

**PUBLIC API:**
- `npm run sync [-- --site=PATH] [--check] [--copy-media]`. `SITE_REPO` defaults to `../nextinc`. The four data files run in a `vm` sandbox with a stub `window` (no `require`, no network). `--check` exits 1 and says what changed (`project "minilocker" changed: title`). Hashes use LF-normalised text, so Windows line endings do not matter.
- `src/data/site-snapshot.json`: `{ meta { tool, siteRepo, commit, dirty, syncedAt, files{path:sha256}, media{path:sha256} }, site, projects[], films[], team[], affiliation }`. `meta.dirty` is true when the website's `assets/data` had uncommitted changes.
- `src/data/select.ts`: `makeSelectors(snapshot)` and, bound to the committed snapshot: `getCompany(): Company { name, url, address, tagline, affiliation }`, `getAuthors(): { name }[]`, `getBooks(): Book[]` (site order, `volume` 1-4, `volumeNumeral`), `getBook(slug)`, `getFilmsFor(slug): Film[]` (can be empty), `getQrTargets(slug): QrTarget[]` (exactly two), `getColophon(slug)`, `getRiserLabel(slug)`, `getAbstractText(slug, maxWords=55)`; helpers `cutAtSentence(text, maxWords)`, `splitSentences`, `lastSentence`, `siteMedia(websiteRelPath)` (`assets/img/x.webp` -> `site/img/x.webp`), `class MissingDataError { path }`, `SNAPSHOT_META`. Errors read `missing data: projects.minilocker.films[0].duration`.
- `src/config/bookText.ts`: `BOOK_TEXT[slug] { title: TitlePart[], spine, coverLine?, backLine?, colophonLimit, screenshots: { file, caption, draft }[] }`.

**Decisions and conventions later patches must follow:**
- **QR rule** (reproduces the table in guide 07 exactly): QR 1 = live, else repo, else case study; QR 2 = the next of repo, film, case study. MiniMe = case study + film; SPHEREx and Immersive = live + repo; MiniLocker = repo + film.
- Optional fields (`brief`, `approach`, `outcome`, `links`, `gallery`) are really absent for some projects in your data (MiniMe has none of them). They are optional in the types; callers must handle absence, never fill it in.
- Riser labels use the **data's title** (`MiniMe`, `SPHEREx Blink Comparator`), as `content/books.md` says. Guide 04 section 7 and guide 01 S23 show shorter or brand spellings (`MiniMe`, `SPHEREx`). Pick one when you build Patch 19 and change `content/books.md` or the guides to match.
- **Fonts are copied to `public/fonts/`** (where Patch 08 expects them) and images to `public/site/`. Patch 01's text said everything goes to `public/site/`; the two patches disagreed.
- `--copy-media` also copies `scripts/brand/glyph-x.json` and `assets/img/icons/icon.svg` to `public/site/brand/` and `public/site/img/icons/` (needed by Patch 10's wordmark, S24). Small addition beyond the spec.
- **Not copied on purpose (D-17):** MiniMe's `cover.webp` AND its film poster `films/mini-me-chat-film.webp`. See the warning below.

**Known issues:** the editorial lines `Describe a task. Get a team.` (MiniMe) and `A showcase build of our website. Not our production site.` (Immersive) are not found in the data. `npm run select:test` lists them as NOTE (they are approved in `content/books.md`; keep them only while true).

**Warnings for the next patches:**
- **The MiniMe film poster shows "Try MiniMe" and `minime.app`**, the same as the cover. Guide 00 and `content/books.md` specify that poster for the film spread (S12). Using it would put the forbidden address on screen. Patch 09 should build the thumbnail from the laptop/app part of the website's copy (about x >= 590 px of the 1600 px width, which excludes the left text column) or use another real screenshot. Look at the result for any other text before approving.
- The MiniLocker film poster is its `cover.webp`, which carries a small "Vultr Agent Rush" pill. The film's own `sub` field in the data names the hackathon, so the name is in the data, but check the thumbnail against guide 07's third-party-mark rule.
- MiniMe needs your screenshots (`public/screens/mini-me/`) before Patch 09; `BOOK_TEXT["mini-me"].screenshots` is empty until you add them.

**Checks run and results:** `npm run sync` writes the snapshot (4 projects, 2 films, 3 people, website commit `dd4a90b4`). `npm run sync -- --check` exits 0; after editing a title in a copy of the website data it exits 1 and names the changed field; the real website repo was not modified. `node scripts/test-select.mjs` prints MiniMe, SPHEREx, MiniLocker, Immersive in that order with QR targets equal to guide 07's table, finds no `minime.app` anywhere. `npm test` includes tests where a deleted field throws an error naming its path. `npx tsc --noEmit` 0 errors.

---

## Patch 02 - The plate rig, pillarbox and integrity test  (2026-11-09; gate G0 passed on the build machine, run it once on yours)

**Files created / changed:**
`src/config/plate.ts`, `src/config/plateRegions.json`, `src/plate/{Plate,Pillarbox,PlateFollow}.ts(x)`, `src/stage.tsx`, `src/ReelFilm.tsx` (now shows the plate), `src/dev/DevPlate.tsx`, `src/Root.tsx` (registers `DevPlate` after the film), `scripts/verify-plate.mjs`, `tools/measure-plate.mjs`, `package.json` scripts `plate:verify`, `plate:measure`.

**PUBLIC API:**
- `config/plate.ts`: `PLATE_FILE`, `PLATE_W=736`, `PLATE_H=672`, `PLATE_SHA256`, `EDGE_MARGIN=40`, `PILLARBOX { color:"#000000", feather:60 }`, `INTEGRITY_REGIONS`, `M_FIT_HEIGHT` (1.607), `M_FIT_WIDTH` (2.609), `MAGNIFICATION` (thresholds 2.6 and 5; min blur 6 px at 2.6 rising to 25 px at 5 and above), `plateMagnification(onScreenWidth)`, `magnificationBand(M): "sharp"|"defocus"|"bokeh"`, `minBlurPx(M)`, `BAND_COLOR`.
- `plate/PlateFollow.ts`: `interface PlateView { M, cx, cy }` (photo px at the screen centre), `VIEW_FIT`, `interface PlateMatch { fovDeg, plateDistanceCm }`, `PLACEHOLDER_MATCH` (25 degrees, 600 cm; Patch 03 replaces it), `plateTransform(view, match?): { cmPerPx, width, height, position }`, `photoToScreen`, `screenToPhoto`, `plateScreenRect`, `clampView(view): { view, clamped, pillarbox }` (the 40 px margin rule of guide 05).
- `plate/Plate.tsx`: `<Plate view match? transform? />` (unlit `meshBasicMaterial`, `toneMapped={false}`, sRGB, mipmaps, anisotropy). `plate/Pillarbox.tsx`: `<Pillarbox transform feather? color? />`.
- `stage.tsx`: `<Stage view feather? match?>children</Stage>`: **the one `<ThreeCanvas>` of the film** (flat, `NoToneMapping`, sRGB output, black background). Later patches add the camera rig, lights, books and effects as children of `Stage`.
- `ReelFilm` props: `{ hud: boolean; feather: boolean; view?: PlateView }`. `DevPlate` (a `Still`) props: `{ M, cx, cy, feather, applyMargin, grid }` with sliders and the green/amber/red band.

**Decisions and conventions later patches must follow:**
- The photo plane faces a fixed scene camera at `plateDistanceCm`; one photo pixel covers exactly `M` screen pixels (a pure scale and shift). Patch 03 replaces `PLACEHOLDER_MATCH`; Patch 05 drives `PlateView` from the camera rig.
- **Pillarbox:** bars are pure black (`#000000`). The feather fades the photo's outer 60 photo px to black (smoothstep), drawn in the photo's own plane with no depth test, so alignment is exact. `EDGE_MARGIN = 40` is the camera's margin from the photo's edge (guide 05), not a feather width; the guide's text used both numbers.
- **Plate integrity** compares the render with what a perfect rendering must be (bilinear sampling in LINEAR light, which is what an sRGB texture does on the GPU), not with a resized copy, so the result does not depend on a resize filter. It runs twice: with the feather off (the bare photo, whole area) and on (outside the feathered strips, plus the strict lamp/LED regions). The right-hand regions stop at x = 670 because the outer 60 px are feathered on purpose.
- No CSS blur or filter on the plate anywhere. Defocus is Patch 04, in-scene.
- `preserveDrawingBuffer: true` is set on the canvas so stills read back reliably; Patch 04 may revisit it for speed.

**Known issues:** the plate magnified beyond 2.6 has no defocus yet (Patch 04), so `DevPlate` shows amber/red there on purpose. Gradient banding in the feather has not been seen at 8 bits (the photo carries noise) but was only checked by eye on stills.

**Warnings for the next patch (03):** a measured, tested starting point exists in `docs/reference/calibration-seed/` (read `docs/reference/measured-calibration.md` first). The key finding: the photo's depth lines converge at **y = 268**, above the image centre (336), so the match camera needs a downward pitch of about 3.1 degrees (or a vertical lens shift), vertical FOV about 29.8 degrees. The visible desk TOP is y 457-484 (not 455-492; 484-495 is the front apron face).

**Checks run and results:** `npm run plate:verify` PASSED (5 checks): SHA-256 `82aa3d3c...04b41`; bare photo SSIM 0.99993 (largest channel difference 2 levels); real frame 0 SSIM 0.99995 outside the feather, largest difference 1 level in 7 lamp/LED regions (limit 3); bars brightest pixel 0. **Negative tests:** appending one byte to the photo makes the checksum fail; enabling a film-style tone curve on the plate material drops SSIM to 0.63 and the script exits 1. A renderer-level tone curve alone does NOT change the photo (the plate material opts out), which is the intended protection. Frame 0, a `DevPlate` sheet at M=4 with the grid, and readouts were rendered and looked at. `npx tsc --noEmit` 0 errors. Not run: the Studio GUI, and anything on a GPU or on Windows (software WebGL was used).

---

## Patch 02a - New plate: 1536 x 864 (16:9), no pillarbox  (2026-11-11)

Replaces the 736 x 672 photo with a larger image. Patches 00 to 02 stay as they were; this patch changes the plate and everything measured on it.

**Files created / changed:**
`public/plates/original/desk-plate.png` (new plate, byte-identical to the supplied file), `public/plates/superseded/desk-plate-v1.jpg` (the first photo, moved with `git mv`, bytes unchanged), `docs/reference/.plate.sha256` (new checksum), `docs/reference/.plate-v1.sha256`, `.gitattributes` (superseded plates are plain blobs), `src/config/plate.ts`, `src/config/plateRegions.json`, `src/plate/PlateFollow.ts` and `src/ReelFilm.tsx` (comments), `scripts/verify-plate.mjs`, `tools/measure-plate.mjs`, `AGENTS.md` and `README.md` (the path), `docs/reference/calibration-seed/*` (re-fitted seed and a new overlay image), `tests/calibration-seed.test.ts`, `tests/plate.test.ts` (new), and the plan documents listed below.

**PUBLIC API changes:**
- `config/plate.ts`: `PLATE_FILE = "plates/original/desk-plate.png"`, `PLATE_W = 1536`, `PLATE_H = 864`, `PLATE_SHA256 = 3aa7af92...44af0`, `PILLARBOX.feather = 0`, `M_FIT_HEIGHT = M_FIT_WIDTH = 1.25`, new `DESK_M_RATIO = 629 / 869.7` (old M x this = new M for the same desk framing). `EDGE_MARGIN` (40), the `MAGNIFICATION` thresholds (2.6 and 5) and the component and function signatures are unchanged.
- `plateRegions.json`: 11 regions (the 7 old names with new boxes, plus `shelf_unit_led_a`, `shelf_unit_led_b`, `shelf_unit_lantern`, `corner_candle`) and `feather: 0`.
- `verify-plate.mjs` also checks that `config/plate.ts` names the same file and checksum; renders once when the feather is 0; and passes the bars check when the photo fills the frame.
- Calibration seed: `PLATE_REF = { w: 1536, h: 864 }`, `CALIB_SEED = { f: 1895, cx: 544.7, horizonY: 395.6, camHeightCm: 45.6, camDistCm: 508, desk: { xMin: -88.6, xMax: 144.4, depth: 65 } }`; the json key `measuredOnThePhoto` is now `measuredOnThePlate`.

**Decisions and conventions later patches must follow:**
- D-04 and D-21 are obsolete; D-05 is updated; D-24 to D-28 are new (`docs/DECISIONS.md`). D-25 (the horizon) and D-27 (rights) need your answer.
- At the opening view the plate fills the frame at M = 1.25: no bars, no feather, frame 0 is the plate untouched. The margin rule only restricts the camera from M = 1.319; below that the view is centred.
- **M conversion** (first plan x 0.7233): S00 1.607 to 1.65 becomes **1.25 to 1.28**; S01 end 3.4 becomes 2.46; S02 end 6.2 becomes 4.49; S03 end 6.4 becomes 4.63; S04 hidden handover 9 becomes 6.51; S15 9 to 6.4 becomes 6.51 to 4.63; S22 to 3.4 then 5.2 becomes 2.46 then 3.76 (truck +330 px becomes about +456 plate px); S23 5.2 to 5.5 becomes 3.76 to 3.98; S24 5.5 to 5.65 becomes 3.98 to 4.09; S25 4.09. Guide 05 holds the table.
- The new anchors are the pile at X = -35 cm (plate px 418, 561) and the riser at X = 118 cm (plate px 971, 561); both free zones are about 52 cm wide.
- Our books stay on the desk, never on the new right-hand bookshelf (D-26).

**Documents updated:** `DECISIONS.md`; guides 00, 01, 02, 05, 09, 12 and `context-header.md`; the prompts of Patches 02 (a note), 03, 04, 12, 14, 17 and 19; `patches/INDEX.md`; `README.md`; `reference/` (`desk-plate-analysis.md` and `measured-calibration.md` rewritten, `glossary.md`, `plate-licence.md`).

**Known issues:** the horizon is uncertain (desk edges y = 396, room lines y = 464), so the seed may need the lab's slider. The plate was not re-checked for banding at the edges. `plate:verify` was run on software WebGL, so run it once on your machine.

**Warnings for the next patch (03):** start from `docs/reference/measured-calibration.md` and the seed, not from the old numbers. The shelf in the plate holds a helmet that resembles a licensed character (D-27). The plate's right-hand bookshelf is bright; check S23's framing.

**Checks run and results:** `npx tsc --noEmit` clean. `npm test` 46 of 46 (it was 36 before, with the seed tests changed and `tests/plate.test.ts` added). `npm run plate:verify` PASSED (5 checks): SHA-256 `3aa7af92...44af0`; the bare plate SSIM 0.99991 (largest channel difference 1 level); strict pixel test in 11 lamp / LED regions, largest difference 1 level (limit 3); the photo spans x 0 to 1920, no bars. Negative tests: one byte appended to a copy of the plate fails the checksum; a plate material darkened in the render fails SSIM (0.918) and the region test (55 levels). Both were reverted and the plate is byte-identical to the supplied file.

---

## Patch 03 - Camera match lab and placement zones  (2026-11-11; gate G0b is yours to run, see "Checks")

**Files created / changed:**
`src/plate/plateCamera.ts` (new, pure), `src/plate/MatchCamera.tsx` (new), `src/plate/PlateFollow.ts` (the placeholder match is gone), `src/plate/Plate.tsx` (comment, default match), `src/stage.tsx` (camera and plate card), `src/config/plateMatch.json` (new, status `seed`), `src/config/placementZones.json` (new), `src/config/placement.ts` (new, typed access and checks), `src/dev/DevMatch.tsx` (new), `src/Root.tsx` (registers `DevMatch` after `DevPlate`), `tests/plate-match.test.ts` (new, 24 tests), `docs/reference/match-notes.md` (new), `docs/patches/INDEX.md`, `docs/DECISIONS.md`, `README.md`.

**PUBLIC API:**
- `plate/plateCamera.ts` (no React, no three.js; Node can import it): `interface MatchParams { camXCm, camHeightCm, camDistCm, fovDeg, pitchDeg, horizonY, principalX, deskXMinCm, deskXMaxCm, deskDepthCm, plateDepthCm }`; `focalPx(p)`, `principalY(p)`, `hfovDeg(p)`, `pxPerCm(p, Zd)`; `projectDesk(p, X, Y, Zd): { x, y, depth }` (plate px); `unprojectToDesk(p, px, py): { X, Zd } | null`; `deskRectPx(p, x0, x1, zd0, zd1, Y?)`; `deskEdgesPx(p)`; `MEASURED_DESK`; `HORIZON_RANGE {380, 470}`; `solveFromDeskEdges({ horizonY, principalX, deskWidthCm, deskDepthCm, camXCm, plateDepthCm? }): MatchParams`; `matchCameraRig(p, view): { fovDeg, aspect, position, rotationX, viewOffset }`; `cardTransform(p)`; `photoToOutput(view, x, y)`; `LAMP_PX`, `lampBulb(p)`; `buildMatchJson(p, { status, horizonChoice })`, `formatMatchJson(json)`, `parsePlateMatch(json)` (errors read `missing data: plateMatch.camera.heightCm`).
- `plate/PlateFollow.ts`: `type PlateMatch = MatchParams`, `PLATE_MATCH` (read from `plateMatch.json`), `plateTransform(view, match?)` (the card; it no longer depends on `view`), `plateCameraRig(view, match?)`. `PlateView`, `VIEW_FIT`, `photoToScreen`, `screenToPhoto`, `plateScreenRect`, `clampView` are unchanged. `PLACEHOLDER_MATCH` is removed.
- `plate/MatchCamera.tsx`: `<MatchCamera view match />` (sets the default camera every render), `<CameraSpace match>` (a group in camera space), `applyRig(camera, rig)`.
- `stage.tsx`: `<Stage view feather? match?>` now uses the match camera. **Children of `Stage` are in world space (cm), origin at the desk's front edge at the pile centre, the desk running away along -Z.** A box at `[0, 1, -16]` stands on the pile anchor at every view.
- `config/placement.ts`: `ZONES {L, R}`, `EXCLUSIONS`, `FOOTPRINTS {book, riser}`, `DESK_MARGIN_CM`, `footprintCorners(X, Zd, w, d, yawDeg)`, `footprintInZone(zone, X, Zd, w, d, yawDeg)`, `rectGapCm(a, b)`.
- `DevMatch` (a `Still`): props are the sliders (`preset`, `M`, `cx`, `cy`, `lockToDesk`, `camHeightCm`, `camDistCm`, `fovDeg`, `pitchDeg`, `horizonY`, `principalX`, `deskWidthCm`, `deskLeftCm`, `deskDepthCm`, `showGrid`, `showZones`, `showExclusions`, `showBox`, `showBar`, `showPanel`, `boxX`, `boxZd`, `boxYawDeg`, `barX`, `barZd`).

**Decisions and conventions later patches must follow:**
- **Coordinates:** desk point `(X, Y, Zd)` is world `(X, Y, -Zd)`. Origin = desk front edge at the pile centre. Pile anchor `(0, 16)`, riser anchor `(153, 16)`. The camera is at `(35, 45.57, 507.88)`. Zone L is X -24 to 24, zone R X 133 to 176, both Zd 3 to 34.
- **The scene camera is fixed and a view is a window of its sensor** (`setViewOffset`), not a moving card. The plate card is a child of a group carrying the camera's pose. Patch 05 drives `PlateView`; if it also needs a real camera dolly, move the group and the camera together.
- **Scale 3.73 px per cm, desk 233 x 65 cm** (a design assumption, `match-notes.md` section 3). The keyboard comes out about 33 cm wide; see there if you want another scale, and decide before Patch 04.
- **Horizon: 395.6 (the desk's edges) until you answer D-25.** Sliding it keeps the front edge exact and moves the back corners (25 px at 464); the numbers are in `match-notes.md` section 4.
- The lamp bulb for the key light is `landmarks.lampBulb` in `plateMatch.json` (X -35.33, Y 12.26, Zd 58.99), recomputed by the lab for any match. It is about 57 cm from the pile, not 20 to 40.
- The plate card stands at Zd 32.5 and writes depth like any mesh, so anything standing behind that depth is hidden by it. Patch 04 decides whether the card writes depth when it adds the depth of field.
- The right-hand object is a headset on a stand (`headset_stand`), not a webcam.
- The lab's test box and bar use flat colours and a two-layer contact patch. They are not lighting and not the shadow catcher of Patch 04.
- Guide 02's sentence "`plateTransform(cameraPose)`" describes the earlier idea (a card that moves). The code is as above; the guide text can be updated when Patch 05 lands.

**Known issues:**
- **Not run on the build machine:** the Studio window, the lab's rendering, the three stills, and the render half of `npm run plate:verify`. The sandbox had no browser (Remotion's Chrome download host was not reachable). Everything that can be proven without a browser is in `npm test`: three.js's own camera, set from the rig, projects desk points and the plate card's corners to the same pixel as the formulas, to 0.02 px, at random zoom, pan and pitch. The React side (`MatchCamera` setting the camera in a layout effect, `Stage` wrapping the card in `CameraSpace`) is straightforward but has not been seen drawing. If `plate:verify` fails on your machine, look at `Stage` and `MatchCamera` first; frame 0 must still be the plate at M 1.25, untouched.
- The match is still `status: seed`; D-25 (horizon) is open.
- The extents of the lamp, keyboard, speaker and headset are by eye, about +-10 px.
- `Copy JSON` relies on the browser's clipboard inside the Studio; the text is also selectable and `window.__plateMatchJson` holds it.

**Warnings for the next patch (04):**
- Stills and `plate:verify` first: run `npm run plate:verify`, open `DevMatch`, and answer G0b before building on this.
- Light the pile from `landmarks.lampBulb`; at the 233 cm scale it is far (57 cm), so the gradient across the pile will be gentler than guide 03 expects.
- The depth of field needs the plate card in the depth buffer at its depth (540.4 cm from the camera) while the books are about 508 to 532 cm away; check that the card's depth write does not hide anything standing deeper than Zd 32.5.
- Zone and exclusion numbers are tied to the desk size and the pile origin. If you change the scale, re-measure them.

**Checks run and results** (build machine: Linux, Node 22.23, no browser):
`npx tsc --noEmit` 0 errors. `npm test` 70 of 70 (46 before, 24 added). The tests cover: the file's derived numbers equal the code's; the desk's six measured corner values reproduced within 0.5 px (actually 0.02); horizon at y 395.6 and convergence for pitch 0, -2.5, 1.2 and 3 degrees; `unproject` inverts `project`; the three.js camera against the formulas (80 random cameras, views and pitches, 0.01 px); the plate card's corners and its centre land on `photoToScreen` (60 random, 0.02 px); a box's footprint at M 1.25, 2.46 and 4.49; the opening view fills the frame exactly; the horizon solver (front corners, front and back y exact from y 380 to 470; back corners fit only at 395.6, 25 px off at 464); the pile (to 12 degrees) in zone L and the 36 x 24 riser in zone R; zones 3 cm or more from every object on the desk and 26 px (test: 8) from the chair; the printed JSON is valid and reads back; a missing number is named by path. `npm run plate:verify` runs and passes the checksum step (`3aa7af92...44af0`); its render steps were not run. The plate file is unchanged (`git status` shows it untouched). A drawing of the projected grid, zones and test boxes over the real plate at M 1.25, 2.46, 3.98 and 4.49 was made with the same formulas and looked at: the grid lies on the desk strip, the box sits on it, the riser clears the chair.

---

## Patch 04 - Light rig, shadow catcher, depth of field, probe, benchmark  (2026-11-12; the stills, `plate:verify` and `bench` are yours to run, see "Known issues")

**Files created / changed:**
`src/config/lights.ts` (new), `src/light/Rig.tsx` (new), `src/light/PlateProbe.ts` (new, no DOM), `src/light/ProbeEnvironment.tsx` (new), `src/plate/ShadowCatcher.tsx` (new: `ShadowCatcher`, `ContactDecal`), `src/camera/focus.ts` (new, pure), `src/camera/ObjectDefocus.tsx` (new), `src/plate/Plate.tsx` (blur material; the card no longer writes or tests depth), `src/stage.tsx` (optional `lens`, shadow maps on), `src/dev/DevLighting.tsx`, `src/dev/DevBench.tsx`, `src/dev/PlaceholderPile.tsx`, `src/dev/benchScenes.ts` (all new), `src/Root.tsx` (registers `DevLighting` and `DevBench`), `scripts/make-probe.mjs` and `scripts/bench.mjs` (new), `package.json` (`probe`, `bench`), `tests/lights.test.ts` and `tests/focus.test.ts` (new), `README.md`, `docs/DECISIONS.md` (D-30 to D-32), `docs/patches/INDEX.md`.

**PUBLIC API:**
- `config/lights.ts`: `LIGHTS {key, rim, kicker, fill, probe, reflection, catcher, contact}` (every number the rig uses, with units in the header comment); `lampWorld(match?)` (world `[X, Y, -Zd]` of the bulb, from `lampBulb`), `deskToWorld(X, Y, Zd)`, `keyShimmer(frame)` (1 +- 0.4%, a pure function of the frame), `keyIrradianceAt(X, Y, Zd, match?)`, `type LightName`.
- `light/Rig.tsx`: `<LightRig frame? on? shadows? match? />`, children of `<Stage>`. `on` is `{ key, rim, kicker, fill }`, each default true. The probe is separate.
- `light/PlateProbe.ts` (Node can import it): `PROBE_FILE`, `PROBE_SIZE` (128), `FACE_ORDER`, `buildProbeFaces(front, size?)`, `buildProbeCube(front, size?)`. `light/ProbeEnvironment.tsx`: `<ProbeEnvironment intensity? />` sets `scene.environment`.
- `plate/ShadowCatcher.tsx`: `<ShadowCatcher match? color? opacity? />` (shadow-only plane at y = 0); `<ContactDecal X Zd w d yawDeg? reflection? />` (the two-layer contact patch and the warm reflection strip under one resting book; world space, children of `<Stage>`).
- `camera/focus.ts` (pure): `interface Lens { focusCm, focalMm, fNumber }`, `SENSOR_WIDTH_MM`, `PLATE_PX_PER_MM`, `NEUTRAL_BLUR_PX` (0.25), `matchFocalMm(p)` (44.4 mm), `plateDistanceCm(p)`, `defaultLens(p)` (focused on the pile, f/8), `cocRadiusPx(distCm, lens, M)`, `plateBlurPx(M, lens, p)`, `isBlurDrawn(r)`, `objectsNeedDefocus(lens, M, nearCm, farCm)`, `lensAt(frame, from, to, a, b)` (an eased focus pull, in 1/distance).
- `camera/ObjectDefocus.tsx`: `<ObjectDefocus lens M />` (child of `<Stage>`; mount it only when `objectsNeedDefocus` is true) and `ObjectDefocusEffect`.
- `stage.tsx`: `<Stage view feather? match? lens? />`. Without `lens` nothing is blurred (the film's opening view). With it the plate gets `plateBlurPx(view.M, lens, match)`.
- `Plate`: new prop `blurPx` (output px).
- `dev/benchScenes.ts`: `SCENES` (S02, S05, S10, S11, S23: placeholder boxes with the right footprints), `BENCH_FRAMES` (12), `SHOT_PROXY` (which scene stands in for each of the 26 shots), `sceneLens`, `sceneDepthRange`.
- `DevLighting` (a `Still`): props `preset`, `M`, `cx`, `cy`, `scene`, `key`, `rim`, `kicker`, `fill`, `probe`, `shadows`, `catcher`, `contact`, `plateDefocus`, `objectDefocus`, `focusCm`, `fNumber`, `falseColour`, `showPanel`. `DevBench` (a 12-frame composition) is what `npm run bench` renders.

**Decisions and conventions later patches must follow:**
- **The plate card draws first and neither writes nor tests depth (D-30).** This answers Patch 03's question: nothing deeper than Zd 32.5 is hidden by it. Books and decals are ordinary depth-tested meshes drawn after it.
- **Defocus lives in two places (D-31).** The plate is blurred in its own material, radius = max(thin lens, `minBlurPx(M)`). A real lens at 5 m blurs the flat card by less than 1 px at every M in the film, so the table decides; only a close focus (R3, 100 cm, f/2) goes above it (about 149 px at M 6.51). Books use the thin lens in `ObjectDefocus`, mounted only when a book would blur by 0.5 px or more. Neither is a CSS filter.
- **The lamp is behind and to the left of the pile (D-32).** The key lights tops and left sides; its shadows fall towards the camera and to the right (guide 03 says "slightly back"; the geometry says forward). The faces the camera sees are lit by the kicker, the rim and the fill. If the pile looks flat, tune `kicker` and `rim` in `config/lights.ts` before touching the key.
- **Units:** one world unit is 1 cm; point lights in candela (decay 2), the rim in nits, the fill in irradiance. The numbers are starting values, set by arithmetic for an albedo-0.35 cover (a lamp-facing cover at the pile comes out near 0.2 linear), not by eye.
- Shadows: PCF, one 1024 map per cube face of the lamp, radius 8 texels (a penumbra of about 0.9 cm at the pile; guide 03 asks for 1 to 2 cm, raise it by looking). Fixed sizes, no randomness; the lamp's shimmer is a function of the frame.
- Contact: the tight line under a book is the baked `ContactDecal` (0.25 cm and 1.3 cm layers), not the shadow map. Every resting book gets one; a book that is lifted does not.
- The probe's front face is the plate blurred in linear light (`npm run probe`); the lamp is a bright disc painted on it (12 nits, brighter than the 8-bit photo can hold) so foil can flare. The other faces are dark. The matt placeholder boxes ignore it; it is off by default in `DevLighting` so the first look needs no probe file.
- Focus model: a thin lens on a 36 mm sensor that spans the plate's 1536 px (so the match camera is a 44.4 mm lens), and a zoom is a window of that sensor, so blur on screen scales with M.

**Known issues:**
- **Not run on the build machine:** `npx tsc --noEmit`, `npm test`, `npm run plate:verify`, `npm run probe`, `npm run bench`, the Studio, and every still. The session that wrote this patch could not execute anything from the repository (running repository code was blocked), so none of it has been compiled or seen drawing. What was checked without running the repository: every number the new tests assert was recomputed by hand and by a standalone script (the shimmer stays within +-0.4% over 600 frames; the penumbra is 0.87 cm; the fill is 8.2% of the key at the pile; the lens is 44.43 mm; the pile blurs by 0.3 px at M 4.49 while the plate gets 21 px). **Run `npx tsc --noEmit` and `npm test` first; expect to fix a typing slip or two.**
- **Everything visual is a starting value.** The check stills (the pile at M 2.46 and 4.49 with a warm gradient toward the lamp, an amber rim, a tight contact line and a soft cast shadow) have not been looked at. Open `DevLighting`, tune `config/lights.ts`, and use the false-colour view to keep the pile out of the red.
- **`ObjectDefocus` and `FalseColourEffect` are custom effects for the `postprocessing` package and rely on its depth helpers (`readDepth`, `getViewZ`) as that package documents them for version 6.39.6. If a shader fails to compile, only compositions that mount them break (`DevLighting` with `objectDefocus` or `falseColour` on, and a `DevBench` frame whose lens needs it); the film, `plate:verify` and the plain `DevLighting` do not use them.** The object blur also does not spread a blurred book onto the plate behind it (the plate has no depth); that matters for R3 and is for Patch 10 or 11 to judge.
- `plate:verify` should still pass: with no `lens` the plate is the plain material, drawn exactly as before, now with depth write and test off. Run it before anything else.
- The shadow-map type is set in `Stage` (`PCFShadowMap`); the `radius` of a point light's shadow is a 5-tap PCF, so a large radius bands. If it does, lower the map size instead.
- A point light draws six shadow faces per frame, so the lamp is the most expensive thing in the frame. `npm run bench` will say how much.
- `make-probe.mjs` blurs after averaging down to 128 x 128 (the plate is stretched to the square face); the amber strips survive as soft warm bars. It was not run.
- The match is still `status: seed` and D-25 is still open; if the horizon moves, `lampWorld` follows it automatically and the probe's lamp spot (plate px) does not need to change.

**Warnings for the next patch (05):**
- Drive `lens` per frame with `lensAt` and the `focus` column of guide 05 (S02 120 to 38 cm, S04 36 to 30, ...). `config/camera.ts` is yours to create; `defaultLens(PLATE_MATCH)` is the S00 lens.
- The `DEEP` audit can now compute the blur a frame really gets: `plateBlurPx(M, lens, match)` against `minBlurPx(M)`.
- Run `npm run bench` before planning render time and paste its tables below.

**Checks run and results:**
The patch applies cleanly (`git apply --check`) to a fresh clone of the repository at the commit it was made on. The tests added (`tests/lights.test.ts`, 10 cases; `tests/focus.test.ts`, 10 cases) are written to pass but have not been executed; their expected values were verified by hand and by script as listed under "Known issues". The plate file is unchanged.

**Benchmark table:** see "Patch 04a" below (the first run on your machine).

---

## Patch 04a - Results of the first run on your machine, and the two fixes  (2026-11-12)

You ran Patch 04 on Windows (Node 24.18, AMD Ryzen 7 7730U, 16 threads, `REMOTION_GL=angle`). Two things failed; both are fixed in the fix patch that was applied before Patch 05:

- **`npx tsc --noEmit`: one error** in `src/light/PlateProbe.ts` (TS2345): `new Uint16Array(n)` is typed `Uint16Array<ArrayBufferLike>`, which could be a `SharedArrayBuffer`, and `THREE.DataTexture` only takes an `ArrayBuffer`. `half()` and `ProbeFace.data` are now `Uint16Array<ArrayBuffer>`, built from an explicit `new ArrayBuffer(...)`. Same numbers.
- **`npm test`: 89 of 90**, the case "the boxes of the pile and the riser stand inside their zones ..." (`S23 depth range 506..542`). The test was right: `sceneDepthRange` in `src/dev/benchScenes.ts` took `max(w, d) / 2` as every box's half depth, so the riser (36 x 24 cm) counted as 36 cm deep and reached in front of the camera's distance. It now uses the real extent along the camera axis, `(|w sin yaw| + |d cos yaw|) / 2`. S23 is now about 512 to 536 cm.

**Checks that passed on your machine:** `npm run plate:verify` PASSED (5 checks): SHA-256 `3aa7af92...44af0`; bare plate SSIM 0.99979 over 1914 x 1074 px (largest channel difference 1 level); strict pixel test in 11 lamp / LED regions, largest difference 1 level (limit 3); the photo spans x 0 to 1920. `npm run probe` made the probe image; `npm run bench` ran.

**Benchmark** (`npm run bench`, one worker, `REMOTION_GL=angle`; written to `out/bench.json`; estimates only, shots lighter than their stand-in are over-counted):

```
Sample frames
  frame  scene  seconds        frame  scene  seconds
      0  S02      0.88             6  S10      0.98
      1  S02      1.02             7  S11      2.02
      2  S02      0.34             8  S11      1.03
      3  S05      1.02             9  S23      2.02
      4  S05      1.00            10  S23      0.97
      5  S10      1.03            11  S23      1.00

Seconds per frame, by scene
  S02 0.75   S05 1.01   S10 1.00   S11 1.53   S23 1.33

Shot-by-shot estimate (minutes): S00 3.0, S01 3.0, S02 4.5, S03 1.5, S04 2.0, S05 6.1, S06-S09 2.0 each,
  S10 2.0, S11-S13 6.1 each, S14-S16 2.0 each, S17 4.0, S18 2.0, S19 4.0, S20 3.1, S21 2.0,
  S22 8.0, S23 10.6, S24 10.6, S25 2.7

WHOLE FILM: 5400 frames, about 1.7 hours with one worker (1.13 s per frame on average).
```

Reading it: the first frame of S11 and of S23 cost 2.0 s each (the first use of a scene, a texture or a shader on that frame) and the second and third cost 1.0 s, so the averages for S11 and S23 are probably 0.3 to 0.5 s too high; the real figure will come from Patch 13's master composition. The film is about 1.7 hours of rendering on one worker; with several concurrent workers (Remotion's `--concurrency`) it is shorter, but each browser tab needs its own GPU context, so test 2 and 4 before assuming it scales. The warning `X3595: gradient instruction used in a loop with varying iteration` printed once while frame 3 loaded; it comes from a shader in a bench scene, is only a warning and was not investigated.

**Known issues carried over from Patch 04, still open:** the stills of `DevLighting` (the pile at M 2.46 and 4.49) have not been looked at; the lamp's look is a starting value. `D-25` (horizon) and `D-27` (rights of the plate) still need your answer. `docs/DECISIONS.md` has two rows numbered D-30 (Patch 03's scale and Patch 04's plate card); they are different decisions, the Patch 05 rows start at D-33.

---

## Patch 05 - Camera rig, operator model, audits  (2026-11-12; the Studio and `npm run sheets -- --render` are yours to run, see "Known issues")

**Files created / changed:**
`src/config/camera.ts` (new), `src/camera/operator.ts` (new), `src/camera/path.ts` (new), `src/camera/audit.ts` (new), `src/camera/CameraRig.tsx` (new), `src/dev/DevCamera.tsx` (new), `tools/audit-motion.mjs` (new), `scripts/make-sheets.mjs` (new), `tests/camera.test.ts` (new, 36 cases), `src/lib/ease.ts` (`signatureIn`, `signatureOut`, `SIGNATURE_PEAK_SLOPE`), `src/plate/plateCamera.ts` (roll), `src/plate/PlateFollow.ts` (roll in `plateCameraRig`, `photoToScreen`, `clampView`; new `windowBox`), `src/plate/MatchCamera.tsx` (roll), `src/stage.tsx` (`rollDeg`), `src/ReelFilm.tsx` (the film now uses `CameraRig`), `src/Root.tsx` (registers `DevCamera`), `package.json` (`motion` is real, new `sheets`), `README.md`, `docs/DECISIONS.md` (D-33 to D-35), `docs/patches/INDEX.md`, `docs/guide/02-architecture.md` and `docs/guide/05-camera-and-motion.md` (text brought in line with the code).

**PUBLIC API:**
- `config/camera.ts` (Node can import it): `interface CameraKeyframe { frame, M, panX, panY, tiltDeg, rollDeg, focusCm, aperture, focalMm, ease, regime }` (a keyframe is the camera's state at its frame; `ease` and `regime` describe the segment that STARTS there); `CAMERA_KEYFRAMES` (S00-S03, frames 0 to 960); `holdShot(from, to, base, opts)` (ease in over 60 frames, then a 2 to 5 percent linear push, optional slide and focus pull; returns 3 or 4 keys); `glideShot(from, to, a, b, opts)` (ease in, straight run, ease out; the speeds meet exactly; returns 4 keys); `mixState(a, b, p)` (the one place that says how two keys mix: M and focus in 1 / x, the rest linearly); `checkKeyframes`; the limits `MIN_MOVE_FRAMES` 48, `MIN_GAP_FRAMES` 20, `STILL_FRAMES` 60, `STILL_MOVEMENT` 0.005, `MAX_M_RATE_PER_SEC` 1.5, `POP_FRACTION` 0.02, `REGIME_LIMITS`, `limitFor(regime)`; `FOCAL_MM`, `FOCUS_PILE_GUIDE_CM` (36), `PILE_DISTANCE_CM`; `KNOWN_EXCEPTIONS`; `VIEW_ARRIVED`, `VIEW_PILE`.
- `camera/path.ts`: `cameraAt(frame, { keys?, match?, operator? }): CameraFrame { frame, regime, authored, authoredView, operator, view, clamped, rollDeg, lens, slidePx }` (the one function the film, the dev sheet and the audit all read), `authoredAt(frame, keys?)`, `lensOf(guideFocusCm, aperture, focalMm, match?)`, `turnShiftPx(deg, match?)`.
- `camera/operator.ts`: `operatorAt(frame, regime): { rightCm, upCm, forwardCm, tiltDownDeg }`, `OPERATOR` (the table of guide 05 section 3), `LEAN_INS`, `REACH`, `STEADY_RANGES`, `OPERATOR_EVENT_FRAMES`, `OPERATOR_SEEDS`, `walkEnvelope(frame)`, `steadyGain(frame)`, `MIN_LAYER_FRAMES` (6).
- `camera/audit.ts`: `auditMotion({ keys?, from?, to?, match?, exceptions? }): { range, findings, counts, unexplained, stats, timeline }`; findings are `{ code, from, to, detail, value?, limit?, known? }` with `code` one of `STILL FAST DEEP EDGE POP LATE`.
- `camera/CameraRig.tsx`: `<CameraRig feather? match? keys? operator? frame?>children</CameraRig>`, a `<Stage>` driven by `cameraAt` (children are in world space, as in `Stage`).
- `stage.tsx`: `<Stage ... rollDeg? />`. `plateCameraRig(view, match?, rollDeg?)`, `matchCameraRig(p, view, rollDeg?)` (new field `rotationZ`), `photoToOutput` / `photoToScreen(view, x, y, rollDeg?)`, `clampView(view, rollDeg?)`, `windowBox(M, rollDeg?)`. With `rollDeg` 0 everything is as before.
- `ReelFilm` still takes `view?`: an explicit view bypasses the rig (no lens, no operator).
- `DevCamera` (a `Still`): props `from`, `to`, `every`, `operator`. It prints the path (frame, shot, regime, M, window centre, clamp, focus, f-number, plate blur against the table, operator offsets), three plots and the audit's verdict for the range.
- `npm run motion [-- --from=N --to=N --all --break]`; `npm run sheets -- --from=0 --to=959 --every=30 [--dir --render --scale --cols --rows --out]` (stills are `out/stills/f0000.png` ..., the names Patch 13's `npm run stills` will also use).

**Decisions and conventions later patches must follow:**
- **The camera is data plus one pure function.** Add shots by appending keyframes to `CAMERA_KEYFRAMES` (Patches 14-20); never move the camera from inside a shot component. Every keyframe is on a multiple of 30. Use `holdShot` for a hold, `glideShot` for a long move, or plain keys. A single `signature` ease over a long move peaks at 2.86 x its mean speed and breaks the limits (the S01 walk did); `glideShot` keeps the peak at 2.3 x for S01.
- **A camera movement is a movement of the window (D-34).** Slides and the operator's cm become `cm x 3.508 photo px` at the plate; turns become `focalPx x tan(angle)`; the lean-in multiplies M by `D / (D - z)`; roll turns the picture about the centre of the frame and the margin rule counts the rolled corners. The plate and everything on the desk share the one camera, so a box on the desk stays on the desk at every zoom, slide, tilt and roll (tested with three.js's own camera).
- **The guide's focus column is rescaled (D-33):** 36 is the pile at 524 cm; 260 is far behind it, 38 is just behind it. Keyframes keep the guide's numbers; `lensOf` turns them into the lens of `focus.ts`. Without this the pile would be 185 px out of focus at the end of S02.
- **The operator is added to the authored path, never instead of it.** STILL and EDGE are judged on the authored path; FAST, POP and DEEP on what the viewer sees. The sideways speed is the speed of the slide (authored pan plus the operator's cm) and does not count turns (the 0.25 degree bob alone is 8 photo px, which is 2.4 cm of "speed" at the plate).
- **Operator events in the table are placed now, for later shots:** lean-ins at 480 to 840 and 960 to 1080, the reach at 990 (settle 1020), steady ranges on S13 and S20. Patch 14 moves the S04 ones if its shot needs it. A lean-in is `from` (rises over 60 frames), `until` (eases back over 60).
- **Frame 0 is the bare plate.** The camera at frame 0 is M 1.25, centred, f/8 on the pile: the margin rule leaves the operator no room below M 1.319, and the lens draws no blur. `plate:verify` renders through `CameraRig` now and must still pass.

**Deviations from guide 05's table (all found with `npm run motion`, all recorded in `config/camera.ts` and in guide 05):**
- S00's push is 3% (M 1.2875 at frame 240), not 2.5% (1.28): with 2.5% the walking bob reached the margin just as the window opened and the sideways speed hit 48 cm/s (limit 40).
- S02 does not come to rest at frame 810. It glides into S03's push, so the camera never stops dead at the pile (it was a 66 frame STILL). The table's end values (M 4.49 at 840, 4.63 at 960, focus 38 then 36) are met exactly.
- S01 and S02 are `glideShot`s (90 + 120 and 60 + 120 frames of easing) instead of one `signature` each; S01's peak change of M is 1.48 x per second (limit 1.5) and its peak sideways speed 36.7 cm/s (limit 40), so there is little room left: if you lengthen the walk's amplitude or shorten S01, expect FAST.
- The focus in the last second of S00 pulls from the opening lens to the S01 lens (260, f/4), so the focus does not jump at the cut; the plate is untouched until frame 180 and at most about 2 px soft at frame 240.
- Pan is where the window is centred (photo px), not a turn in degrees: the margin rule is the real limit on it. Tilt and roll are limited per regime (`REGIME_LIMITS`).

**ONE deliberate exception, `STILL` at frames 0-65:** the film opens from rest. The ease-in of a hold is 60 frames (a multiple of 30, at least 48) and R1 may only change M, so the picture moves less than 0.5% for the first 66 frames. It is listed in `KNOWN_EXCEPTIONS` with its reason; `npm run motion` prints it as a known exception and passes, `npm run motion -- --all` shows it as a failure.

**Known issues:**
- **Not run on the build machine:** the Studio, `npm run plate:verify` through the new `CameraRig`, `DevCamera` drawn in the Studio, and `npm run sheets -- --render` (no browser was available, Remotion's browser download host was not reachable). What was checked instead: `tsc` clean; `npm test` 126 of 126; the whole Remotion entry bundles with esbuild (no import cycle or missing export); `npm run motion` runs; `scripts/make-sheets.mjs` was run on synthetic stills and on windows cut from the real plate with the exact views `cameraAt` returns (the sheet shows the walk to the lamp side, the pile at the end of S02, and the push of S03 as planned, without blur).
- **Run `npm run plate:verify` first.** Frame 0 now goes through `CameraRig`: view `VIEW_FIT` exactly (a test asserts it), lens f/8 on the pile (a test asserts that no blur is drawn), roll 0, so the render should be identical to Patch 04's. If it fails, look at `CameraRig` and `Stage` first.
- **Everything visual is a starting value.** Measured over S01 (frames 270-440): the walking bob moves the window up to 13.6 photo px vertically (about 33 output px at M 2.4) and the sway 1.9 photo px. That is strong: in `walking()` the camera tilts UP as it rises (`tiltDownDeg: -w.deg * bob`), so the 0.9 cm (3.2 px) and the 0.25 degrees (8.3 px) add. If it reads as too much in the Studio, flip the sign of that one term (the head nods down as the body rises): the two then partly cancel and the peak falls to about 5 photo px (`tests/camera.test.ts` does not depend on the sign; `npm run motion` is unaffected because turns do not count toward the sideways speed). The operator's cm amplitudes follow the crop model of D-29 (a slide of x cm is `x x 3.508` photo px at any M), so they feel larger at higher M, as on a real lens.
- The rolled view (`rollDeg`) is tested but no keyframe uses roll yet (S00-S03 have none); the R3 shots will. The tremor and the R3 limits are only exercised by the tests, because no R3 keyframes exist yet.
- `DevCamera` runs the audit for its frame range on every render (it takes a moment on a long range).
- `docs/guide/03-realism-bible.md` says "35 mm for R2"; the match camera is 44 mm. Left as the realism guide's intent (a different "look"); nothing reads it.

**Warnings for the next patch (06, or 13):**
- Patch 13 (master composition) must put the scene INSIDE `<CameraRig>` as children; do not nest another `Stage`.
- `ObjectDefocus` mounts only when `objectsNeedDefocus(lens, M, near, far)` is true; `cameraAt(frame).lens` is the lens to pass it. Measured through S02-S03 with the rescaled focus (D-33): the pile (524 cm) is 3.5 px soft at frame 510, 0.7 px at the end of S02 (frame 840) and sharp (0.01 px) at the end of S03; the plate gets the table's blur from M 2.6 (21 px at M 4.5).
- The S04 handover (M from 4.63 to about 6.51, hidden behind the book) is not authored yet; the audit's POP check (2% per frame) is what will catch a visible pop. Author it as a keyframe pair whose second key lands while the book covers the frame, and check `npm run motion`.
- Patches 14-20 add keyframes to the same array; run `npm run motion -- --from=A --to=B` for the new shots and paste the summary into their notes.

**Checks run and results** (build machine: Linux, Node 22.23, no browser):
`npx tsc --noEmit` 0 errors. `npm test` 126 of 126 (90 before, 36 added: easings, keyframes and builders, the path, the operator, roll with three.js's own camera, and the audit with deliberately broken keyframes for every code). The new tests include: the guide's table values at the shot boundaries; `glideShot` has no jump in speed at its joins; frame 0 equals `VIEW_FIT`; the view never leaves the 40 px margin from frame 0 to 1200; `cameraAt` is a pure function of the frame; the walk is S01 only, fades in over 30 frames and out over 440-480, and bobs at 1.8 Hz (power at 1.8 Hz against its neighbours); tremor is R3 only and off in the steady ranges; the lean-in is 3 cm and 0.6 degrees over 60 frames; the reach dips 2 cm and settles with 0.7 cm of overshoot; a rolled camera projects desk points and plate pixels exactly like `photoToOutput` (0.02 px) and a positive roll is clockwise; a 20-frame move, two moves 10 frames apart, M changing faster than 1.5 x per second, a slide above 40 (R2) or 10 (R3) cm/s, a hold over 60 frames without a drift, an off-beat key, M above the regime budget, a window outside the margin (also pan below M 1.319), tilt and roll above the budget, and a one-frame jump are each reported as FAST, STILL, LATE, DEEP, EDGE or POP.

`npm run motion` (frames 0-959, S00-S03):

```
camera moves: 0-480 (480 f), 510-960 (450 f)
Findings
  STILL f0000-f0065  the camera holds for 66 frames and moves less than 0.5% (a hold over 60 needs a drift)
        known exception: the film opens from rest: ...
Summary
  STILL 1   FAST 0   DEEP 0   EDGE 0   POP 0   LATE 0
  peak sideways speed 36.7 cm/s (R2 limit 40), peak change of M 1.477 x per second (limit 1.5), largest jump 0.65% (limit 2%), largest M 4.628
  shot table: 26 shots, 5400 frames
MOTION AUDIT: PASSED (1 documented exception).
```

`npm run motion -- --break` (a still beat after frame 960, then a 20-frame move) reports FAST (`a camera move of 20 frames`), LATE at f1040 and f1130, DEEP (M 4.935 above the R2 budget 4.7) and two more STILLs, and exits 1. The plate file is unchanged (`git status`).

---

## Patch 06 - Book geometry  (2026-11-12; the Studio is yours to run, see "Known issues")

**Files created / changed:**
`src/config/books.ts`, `src/book/geometry.ts`, `src/book/Book.tsx`, `src/book/PageBlock.tsx`, `src/book/Ribbon.tsx`, `src/dev/DevBook.tsx`, `tests/book.test.ts`, `src/Root.tsx` (registers the `DevBook` still), `docs/DECISIONS.md` (D-36), this file.

**PUBLIC API:**
- `config/books.ts` (Node can import it): `BookId`, `BOOK_IDS` (site order, Vol. I to IV), `interface BookSpec { id, volume, trimW, trimH, board, square, spine, weightG, pages, colors, seeds }`, `BOOKS`, `getBookSpec(id)`, `BOOK_GEOMETRY` (bevel 0.8 mm, corner radius, cloth, spine radius 3 cm, hinge position and minimum groove, endpaper, bands, bow and fore-edge dent, ribbon), `closedThickness(spec)`, `sheetCount(spec)`, `interface BookPose { position, yawDeg?, pitchDeg?, rollDeg? }`, `SPINE_TO_CAMERA_YAW_DEG` (90), `PILE` (bottom to top: SPHEREx +3 deg, MiniLocker -2, MiniMe +1, offsets 3 to 8 mm), `pilePoses(anchor)`.
- `book/geometry.ts` (pure, no React): `layoutOf(spec)`, `splitOf(spec, turned)`, `coverMatrix(spec, coverAngle)`, `staticGeometries(spec)`, `blockSlabGeometry`, `blockGeometries(spec, turned)`, `bowAmplitude(split)`, `bandGeometries(spec, turned)`, `ribbonPath` / `ribbonGeometry(spec, { yTop, swing?, sag? })`, `bookBounds(spec, state, { ribbon? })`, `anchorFrames` / `anchorsInBookFrame(spec, state, opts?)`, `ANCHOR_NAMES`, `poseEuler(pose)`.
- `book/Book.tsx`: `<Book id coverAngle? turned? pose? ribbonSwing? ribbonSag? castShadow? receiveShadow? slots? ref?>children</Book>`; `BookHandle { spec, anchors }` through `ref` (live three.js objects named `anchor-spine`, `anchor-front-board`, `anchor-back-board`, `anchor-block-top`, `anchor-ribbon`). `PageBlock` and `Ribbon` are the two parts it is built from.
- `DevBook` (a `Still`): props `view` (`single` or `pile`), `id`, `coverAngle`, `turned`, `yawDeg`, `pitchDeg`, `rollDeg`, orbit and zoom, `ribbonSwing`, `bounds`, `grid`, `lamp`. It prints the bounding box in cm (closed, now, and with the ribbon tail) and, for the pile, each book's thickness, base height, yaw and offset.

**Decisions and conventions later patches must follow:**
- **The book frame (guide 02 and `geometry.ts`):** cm; X from the spine (-W/2) to the fore-edge (+W/2), Y up from the underside of the back board, Z from head to tail. Closed, a book is W x H x (spine + 2 x board): MiniMe 15.2 x 22.9 x 3.0, SPHEREx 2.4, MiniLocker 2.6, Immersive 2.2.
- **Trim is the outer size of the boards (D-36).** The page block is smaller by the 3 mm square on the head, tail and fore-edge.
- **The cover is one group.** The front board, its half of the spine, its hinge strip, its endpaper, the turned sheets and their bands rotate together about the hinge axis (x = -W/2 + cloth/2, y = T/2). `coverAngle` 1 is 180 degrees; a spring may overshoot a little past 1 and the geometry follows. Patch 11 drives `coverAngle`; it never moves a board by hand.
- **`turned` only changes block heights.** The page block is two slabs that tile it exactly (right stack on the back board, left stack on the cover) and the bands and the ribbon follow the split. Patch 10 puts the moving sheet between the two stacks.
- **Every deformation goes inward and is seeded** (`seeds.block`, `seeds.ribbon`): the block bows by at most 0.5 mm (never more than half the thinner stack, so a thin stack cannot fold over) and its fore-edge is uneven by up to 0.3 mm, so nothing pokes through a board and the same book gives the same vertices on every render.
- **Texture slots are the five named anchors.** Local +Z is the outward normal, +X reads left to right, +Y is up on the face as a reader holds it, so a plane with no rotation lies on the surface. Patch 08 fills `frontBoard`, `backBoard` and `spine`; Patch 10 fills `blockTop`. `frontBoard` lives on the cover group, the others on the base.
- **Pose order is Y, X, Z** (`poseEuler`). A yaw of 90 degrees turns the spine to the camera; the pile uses 90 plus the slot's offset.
- **Geometry is read back from float32 buffers**, so a bound is only good to about 1e-6 cm. Tests that compare a bound with a nominal number use 1e-5, not 1e-9.

**Known issues:**
- **Not run on the build machine:** the Studio and `DevBook` drawn in it (no browser was available). The acceptance test ("from any angle it reads as a hardback, with bevelled edges catching the lamp") is yours: open `DevBook`, try both views, turn the orbit, set `coverAngle` 0.5 and 1 and `turned` 40, and look at the spine, the hinge groove and the ribbon tail.
- Everything visual is a starting value: flat colours, flat roughness, the lamp in `DevBook` is not the film's rig. Materials are Patch 07, covers Patch 08.
- The board plate is the same shape for every book (only the thickness of the spine differs), as intended.
- The pile's footprint test uses the book's trim footprint turned by the pile yaw; the three books fit zone L with the offsets in `books.ts`.
- `DevBook`'s `turned` slider goes to 128, which is MiniMe's sheet count; the other books have fewer sheets and the value is clamped to the book's own count.

**Warnings for the next patch (07):**
- Replace the flat `meshStandardMaterial`s in `Book.tsx` and `PageBlock.tsx` through `spec.colors`; do not add a second set of colours elsewhere.
- Patch 11 should read the anchors from the `ref` (`BookHandle.anchors`) rather than recompute them, and call `anchorFrames` only in tests.

**Checks run and results** (build machine: Linux, Node 22, no browser):
`npx tsc --noEmit` 0 errors. `npm test` 143 of 143 (126 before, 17 added in `tests/book.test.ts`). The whole Remotion entry bundles with esbuild.

Closed bounding boxes (width x height x thickness, cm), measured from the real geometry:

```
mini-me             15.20 x 22.90 x 3.00   with ribbon tail 15.20 x 25.84   open flat 30.30 x 22.90 x 2.68
spherex-blink       15.20 x 22.90 x 2.40   with ribbon tail 15.20 x 25.84   open flat 30.30 x 22.90 x 2.08
minilocker          15.20 x 22.90 x 2.60   with ribbon tail 15.20 x 25.85   open flat 30.30 x 22.90 x 2.28
next-inc-immersive  15.20 x 22.90 x 2.20   with ribbon tail 15.20 x 25.85   open flat 30.30 x 22.90 x 1.88
pile of three: 2.4 + 2.6 + 3.0 = 8.0 cm
```

## Patch 07 - Materials: cloth, foil, paper, edges  (2026-11-12; the Studio is yours to run, see "Known issues")

**What was built:**
- `src/config/materials.ts`: every number of how a surface looks (guide 03 section 3), the seven textures and their budget, `CLOTH_VARIANTS` (MiniLocker's stronger weave), `PALETTE_TOKENS`.
- `src/paint/textures.ts`: the seven pictures as pure functions of integer hashes (no `Math.random`, no trigonometry). `scripts/make-textures.mjs` (`npm run textures`) writes them to `public/textures/` as PNG (greyscale for one channel, no colour chunks) and `manifest.json` (SHA-256 of the pixels). `-- --check` compares only.
- `src/book/materials.ts`: `clothMaterial`, `foilMaterial`, `paperMaterial`, `edgeMaterial`, `stainedEdge`, `ribbonMaterial`, `bandMaterial`, `wearMaterial`, `dustMaterial`, and `bookMaterials(spec, textures, { wear, dust })` with `disposeBookMaterials`. Without textures every one still returns a correct material.
- `src/book/surfaceUV.ts`: UV in centimetres (a box projection per triangle for boards, spine, hinge strips and pastedowns; by face for the page block, with the sheet lines at v = y), and the yellowing of the page edges as a vertex colour that fades over `edge.reachCm` from a corner.
- `src/book/useBookTextures.ts` loads the seven pictures inside `<ThreeCanvas>`. `Book` takes `textured` (default true), `wear` (default 1) and `dust` (default 0); `PageBlock` and `Ribbon` take their material. The wear and dust decals lie on the front board a few steps above the cloth, inside the bevel.
- `src/config/books.ts`: `colors.foil` and `colors.headStain` (MiniMe's rose-red top edge). `src/lib/color.ts`: `mixHex`, `desaturateHex`.
- `src/paint/patterns.ts`: the endpaper patterns from a project's slug, motif (`rings`, `orbits`, `nodes`, `waves`, `bars`, `tiles`) and palette token, and `paintPattern` for a 2D canvas (Patch 09 paints the real endpaper page with it).
- `src/dev/DevMaterials.tsx` (a Still): lighting presets (lamp only, strips only, all), probe on/off, textures on/off, wear and dust, a book turn (`yawDeg`) and a cover lift (`rollDeg`), five camera targets, foil test shapes (a ring, a dot, rules and a block, no text or logos) and the four books' endpaper patterns.

**Decisions:** D-37 and D-38 in `docs/DECISIONS.md`.

**Things worth knowing:**
- **A flat book cannot flare under a yaw.** Turning a book that lies flat about the vertical axis leaves its normal, and so the mirror direction, unchanged. The lab therefore has `rollDeg` (the cover lifted towards the camera, as in S05); yaw only means something once the cover is lifted.
- The page edges' yellowing is a per-vertex value, so it spreads over a cell: about 0.5 cm along the head and tail and 1.8 cm across the top, wider than `reachCm` (0.5).
- The head is face 5 (-z) of the slab; MiniMe's dye goes there.
- `surfaceUV` returns a non-indexed copy of an indexed geometry (it disposes the old one), so `staticGeometries` now returns non-indexed hinge strips and pastedowns.

**Known issues:**
- **Foil does not visibly flare yet.** Rendered on the build machine with a Chrome and software GL: for `lighting` all, `look` foil, the brightest 1 percent of the foil region measured 17, 18, 18, 18, 19 for yaw -12, -6, 0, 6, 12 with the cover lifted 35 degrees, and 4, 4, 4, 6, 7 at 65 degrees. The probe's lamp spot is just below the horizon in its front face, so only a steeply raised cover can mirror it. The probe's values are marked as starting values for Patch 10; the acceptance test "foil flares across a 5 degree yaw" is open until then.
- Foil colours of MiniLocker, SPHEREx and Immersive and the forest palette token are guesses (D-38).
- The weave, wear and dust were looked at in `DevMaterials` renders but not tuned; use the sliders.
- The benchmark (`npm run bench`) was not re-run, so "within 15 percent of Patch 06" is unchecked.

**Checks run and results** (build machine: Linux, Node 22, a Chrome with software GL):
`npx tsc --noEmit` 0 errors. `npm test` 185 of 185 (143 before, 42 added: `tests/textures.test.ts`, `tests/materials.test.ts`, `tests/patterns.test.ts`). `npm run textures -- --check` matches. The whole Remotion entry bundles with esbuild. `DevMaterials` rendered with `remotion still` (textures load, 3.92 MB on the GPU, no errors).


---

## Patch 08 - Cover painter for the four books  (2026-11-13; the Studio is yours to run, see "Known issues")

**What was built:**
- `src/config/covers.ts`: every number of the covers (guide 04 sections 2 and 3): pixels per cm, the safe areas, the clip inset, the title, line, author and spine numbers, the QR slot, per-book styles (`COVER_STYLE`: what is foil and what is print) and art (`COVER_ART`), `COVER_FILES`. Added in this patch beyond the first draft: `COVER.depth` (foil 1, blind 0.8), `spine.numeralGapCm`, `COVER_ART["spherex-blink"].lineCm` and the globe's `tiltDeg`, `turnDeg`, `blindAlpha`.
- `src/paint/svgPath.ts`: an SVG path in, absolute M, L, C, Z out (relative commands, H, V, Q, S, T and arcs converted), exact bounds, transforms, `parseSvgPaths` for a traced file, circles, ellipses and rounded rectangles as paths.
- `src/paint/typography.ts`: the measure (`Measure`, `measureWith`), tracking, small caps, wrapping, `balancedWrap` (the same number of lines, evened out, so a blurb never ends on one short word), justification, `fitSize`, `layoutTitle`, `fontsReady` (throws, naming the fix, when a face is missing).
- `src/paint/covers/`: `types.ts` (the plan: operations on three surfaces, layers `ink`, `foil` and `blind`), `brand.ts` (the dial's `CX`, `CY`, `RADII`, `arcPath` copied word for word from `minilocker-film/src/ui/RadiusDial.tsx`, and the Mark's five circles from `minilocker-film/docs/bible/appendix-A.md`), `common.ts` (the shared grammar: title block, line, authors, spine top to bottom, back with the QR slot, the publisher's x, the traced mark), `miniMe.ts`, `spherex.ts` (the Patch 07 `orbits` pattern as foil), `miniLocker.ts`, `immersive.ts` (the blind-stamped globe), `render.ts` (a plan drawn on a colour, a foil and a height canvas, and `normalFromHeight`), `data.ts` (`coverDataFor`: selectors and `bookText.ts`), `index.ts` (`planFor`, `coverKey`, `paintCover` cached by content hash, `loadArtwork` for the browser).
- `src/book/coverMaterials.ts` and `src/book/CoverSlots.tsx`: the painted covers on the Book. `Book` takes `covers` (default true; needs `textured`) and puts the print and foil overlays in the `frontBoard`, `backBoard` and `spine` slots, holding the render with `delayRender` until they are painted.
- `src/dev/DevCovers.tsx` (a Still, registered in `Root.tsx`): `flat` (one book's back, spine and front), `fronts`, `spines`, `backs` (all four), each with an overlay of the safe area, the clip inset and the QR slot; `book` (one cover on its Book under the film's rig and probe, from the front, spine or back, with the cover liftable and openable). The painter's notes are printed in red.
- `src/lib/color.ts`: `relativeLuminance`, `contrastRatio`. `DevMaterials` passes `covers={false}` (its foil test shapes stay as they were); `DevBook` now shows the covers (and its pile view the three spines).

**PUBLIC API:**
- `coverDataFor(id): CoverData`; `planFor(id, tokens, data?): CoverPlan` (pure); `coverKey(data, tokens): string`; `paintCover(id, data, tokens, make?): Artwork` (`{ id, key, plan, layers, normals }`, cached); `loadArtwork(id): Promise<Artwork>`; each book's `paintCover(data, tokens)` (and `plan...`) in its own file; `clearCoverCache()`.
- `CoverTokens = { spec, measure, miniMeMarkSvg: string | null }`. `useArtwork(id, enabled)` and `useCoverSlots(id, enabled)` in `src/book/CoverSlots.tsx`.
- `<Book covers>`; `normalFromHeight(rgba, w, h, depthPx)`; `coverTextureBytes(plan)`; `spineHalfGeometry(spec, "back" | "front", lift)`.

**Decisions:** D-39 to D-42 in `docs/DECISIONS.md`.

**Decisions and conventions later patches must follow:**
- **A cover is planned, then drawn.** A planner is pure (data and tokens in, operations out); only `render.ts` touches a canvas. A test or a tool can plan in Node with a fixed-width `Measure`.
- **Surfaces are read the way the anchor frames say** (+X right, head up): the front's hinge is on its left, the back (turned over like a reader turns a book) has it on its right, the spine reads top to bottom with the front board on its right. Sizes: the board face is `W/2 - hingeX` by `H` (14.65 x 22.9 on MiniMe), the spine is the ARC of the rounded back (3.14 cm on MiniMe), painted at 100, 100 and 70 px/cm.
- **The cover's facts are the data's.** Titles of the data, summaries, names and numerals come through `select.ts`; how a title is set, the spine text and the lines come from `bookText.ts`. `tests/covers.test.ts` checks that every printed text is one of them and that `minime.app`, "Try" and a NASA logo appear nowhere.
- **The QR slot is reserved, not painted.** The back plan carries `qrSlot` (4.4 cm square, 3.9 cm above the bottom, centred). Patch 09 prints its code and its light quiet zone there.
- **The cache key carries `COVER.version`.** Bump it when a number in `config/covers.ts` is meant to change every cover; the key also hashes the data, the colours, the seeds and the mark file's text.
- **Foil is metal and has no alpha.** Its colour comes from the canvas, so one surface can hold two foils; `foilMaterial` is built white. Translucent things (the MiniLocker Mark) are print.
- **The front half of the spine is in the `frontBoard` slot** (it follows the cover); the back half is in `spine`. `CoverSlots.tsx` carries the spine anchor's frame into the front board's with the two closed-pose anchors.

**Known issues:**
- **Not run on the build machine: the Studio and every 3D view** (no browser was available). The flat 2D painting WAS looked at: the four covers were drawn with the same planners on a Node canvas with the site's own CMU faces and checked by eye (the layouts, the dial, the orbits, the globe, the spine top to bottom, the x colours). What is yours to do: open `DevCovers` in each view; `book` view with the cover lifted 35 degrees, face front, spine and back; and `DevBook` (single and pile). Things to look for: the foil overlay standing cleanly on the cloth (no flicker at the board's edge, no z-fighting under the corner wear), the spine overlay meeting the boards, and the foil's flare (the probe is Patch 10's).
- **`public/brand/mini-me-mark.svg` does not exist yet (you vectorise it).** Until it does the MiniMe cover has no mark (front and spine head) and `DevCovers` prints the note. When you add it check its size, that its holes are cut with opposite winding (the nonzero rule), and that there is no background path in it (every `<path>` is drawn).
- **The foil colours are still the starting values of D-38.** The three project cover images in `public/site/img` are dark web art, not book cloth, so sampling them gave nothing to improve on; the hexes of `config/books.ts` stand. Sample real swatches when you have them.
- The spine's front half rides the cover when the book opens, but the page block's bow and the hinge groove are Patch 06's and were not changed; open the cover in `DevCovers` to see that the spine sheet does not tear at the hinge.
- Wear and dust lie over the covers (the lifts are print 0.002, foil 0.003, wear 0.004, dust 0.008 cm). If a lamp raking the cloth shows the steps, tune `PRINT_LIFT_CM` and `FOIL_LIFT_CM` in `coverMaterials.ts`.
- The print overlay is flat paint over the cloth: where ink is opaque the weave is hidden (translucent print keeps some). If that reads as plastic, lower the opacity of the print material or give it the weave normal map.
- The dial of Vol. III reaches within 0.85 cm of the board's top edge and 1.0 cm of the fore-edge with the guide's 11.6 cm and (0.52, 0.31); it is art, not text, so it may leave the safe area, but look at it near the corner wear.

**Warnings for the next patch (09):**
- Fonts: `fontsReady()` (in `typography.ts`) is what to call before painting a page; it checks that every declared face is loaded and throws otherwise. `paintCover` is not what to reuse for pages, but `layoutTitle`, `balancedWrap`, `justify`, `smallCapsLayout` and the `Measure` are.
- The back cover's `qrSlot` is in px of the back surface; its cm numbers are in `COVER.back`.
- `Book` now waits for covers (`delayRender`). A scene that mounts a `Book` outside `<ThreeCanvas>` or with `textured={false}` is not affected; one that wants the bare cloth passes `covers={false}`.

**Checks run and results** (build machine: Linux, Node 22, no browser):
`npx tsc --noEmit` 0 errors. `npm test` 217 of 217 (185 before, 32 added in `tests/covers.test.ts`: the SVG parser, typography, the dial and the Mark against the source's numbers, the x and its colour on every cloth, the plan of every cover (sizes, the guide's placements, nothing outside the safe area, the spine's order, the QR slot, layers), the cache key, the drawing through a recorder, the normal map, the memory budget, the curved spine). The whole Remotion entry bundles with esbuild.

Measured: textures per book 87.2 MB (MiniMe), 85.2 (SPHEREx), 85.9 (MiniLocker), 84.4 (Immersive), 343 MB for the four, budget 400 MB (the first estimate in `config/covers.ts` said 91 and 365; the board face is a little narrower than the trim). Contrast of the crimson x against the cloth: MiniMe 3.10, MiniLocker 3.25, SPHEREx 1.88, Immersive 1.73.

---

## Patch 09 - Interior page painters, QR codes, spreads  (2026-11-13; the Studio and a phone scan are yours to run, see "Known issues")

**What was built:**
- `src/config/pages.ts`, `src/config/pageSpecs.ts`, `src/paint/qr.ts` (from your sample files, extended): every number of the pages (`PAGE`: margins, the type scale, each page type's layout, the print, the film frame, the codes), the page list of each book (`BOOK_PAGES`: MiniMe 13 pages, MiniLocker 7, SPHEREx 11 and Immersive 10 for the riser and `DevPages`), the acts in which each book's pages are alive, and the QR rules (level M, 4-module quiet zone, 3.4 cm minimum, vector squares). `PAGE_BACK_TEXT` says which editorial lines the back page prints (the same choice as each back cover).
- `src/paint/pages/`: `types.ts` (`PagePlan` and its operations), `data.ts` (`pageDataFor`: selectors and `bookText.ts`, the film frame, the figure), `common.ts` (frame, text lines, tracked and small-cap lines, justified paragraphs with a drop cap, whole-sentence flow, shapes), `print.ts` (the mounted print: shadow, white border, hairline, picture, four corner mounts, a turn of 0.4 to 0.8 degrees from a hash), `planners.ts` (the eleven page types and `planPageOf`), `render.ts` (`paintPage`: paper, grain, endpaper pattern, text, shapes, pictures; recorder-friendly), `index.ts` (`planPage`, `planBook`, `pageKey`, `loadBookPages`, `releaseBook`, `spreadOf`).
- `src/paint/spread.ts`: `paintSpread(bookId, leftIndex)`, `prepareAct(act)` and `disposeAct(act)` (one book's pages alive at once, by `BOOKS_OPEN_IN_ACT`).
- `src/paint/covers/`: the back cover now prints its QR and its light quiet zone in the reserved slot (`qrOps` in `common.ts`; the plan carries `surfaces.back.qr`; `CoverData.qr` is target 1).
- `src/dev/DevPages.tsx` (a Still, registered in `Root.tsx`): `spread`, `sheet`, `types` (one of every page type the book uses) and `page` (one page, for the QR check), a margin overlay, the codes' light squares, a "readable only" toggle (green box: passes the 8-word and 7 to 1 rules; red: breaks one), and the painters' notes in red.
- `scripts/check-qr.mjs` (`npm run qr:check`): renders each page that carries a code through `DevPages` at 40 px per cm, decodes each code with jsQR and compares with `getQrTargets`; exit code 1 on any failure.
- `scripts/crop-screens.mjs` (`npm run screens`): crops your raw captures to the app content (guide 07). It writes `public/screens/mini-me/01-chat.png ... 06-build.png` and `public/screens/next-inc-immersive/01-hero.webp, 02-globe.webp, 03-intro.webp`; your originals are not touched.
- `src/config/bookText.ts`: `figure` and `filmFrame`, and the screenshots and draft captions of MiniMe and Immersive.
- New dependencies: `qrcode-generator` 2.0.4, `jsqr` 1.4.0 (dev).

**PUBLIC API:**
- `pagesData(id): PageData`; `planPage(id, index, tokens, data?): PagePlan`; `planBook(id, tokens, data?): PagePlan[]` (pure); `pageKey(plan, data, tokens): string`; `loadBookPages(id): Promise<BookPages>` (`{ id, data, pages: { plan, key, canvas }[], bytes }`, cached, refuses a book over the budget); `paintBook(id, tokens, pictures, make?)`; `releaseBook(id)`; `spreadOf(book, leftIndex)`; `paintPage(plan, make, images)`.
- `PageTokens = { spec, measure, imageSize(file) }`. `paintSpread(id, leftIndex)`, `prepareAct(act)`, `disposeAct(act)`.
- `qrMatrix(text)`, `qrBox(m, cx, cy, codeSide)`, `qrCmds(m, x, y, module)`.

**Decisions:** D-43 to D-46 in `docs/DECISIONS.md`.

**Decisions and conventions later patches must follow:**
- **A page is planned, then drawn** (as a cover is). Read the plan in Node, draw it in the browser. `PAGE.version` is in every cache key.
- **Left and right pages**: the index decides the side (even is left); the inner margin (2.0 cm) is on the right of a left page. A leaf's front is an odd index and its back the next even one, so P-BLANK (index 2) is the back of P-HALF (index 1): it shows the half-title through, mirrored, at 5 percent.
- **Read strings and texture** (D-44). A string at most 8 words long is read and has 7 to 1 contrast; anything longer is texture of real sentences. Add a string to a page and the tests check both.
- **Pictures**: a print is never cropped (the film frame, 16:9, is); a picture that is missing is drawn as an empty frame and the plan carries a note (red in `DevPages`). Pictures come from the `ImageLookup` given to `paintPage`.
- **Codes** are drawn only by `qrCmds` with `qrBox`'s quiet zone, and tagged `qr-quiet` and `qr-modules`, so `qr:check` and the tests can find them. Never draw a code from a picture.
- **Texture memory**: 13 pages of MiniMe are 13 x 32 MB = 416 MB, under the 512 MB budget of one book. MiniLocker's 7 pages are 224 MB. Patch 11 must drop one book before it loads another (`disposeAct`).

**Known issues:**
- **Your pictures are missing for MiniLocker and SPHEREx.** `public/screens/minilocker/` and `public/screens/spherex-blink/` hold nothing yet (the MiniLocker files come from `minilocker-film/public/deck/*.png`). Until then those books' gallery pages show empty mounted frames and `DevPages` prints a red note for each. SPHEREx's figure and the Immersive figure read from `public/site/img/...` (run `npm run sync -- --copy-media`).
- **All captions are drafts** (`draft: true` in `bookText.ts`). They say only what the picture shows. Check each MiniMe tab is a feature the project's guide marks Available before you approve them; `content/books.md` has the approved wording to compare.
- **The Studio and a phone scan were not done by hand.** `qr:check` and the stills were rendered with Remotion in headless Chromium on the build machine (software GL): all 12 codes decode and the 11 page types look right by eye. Point a real phone at `DevPages` (`page` view, any QR page) on your monitor, as the patch asks.
- Small type is small: body text is 11 pt on a 15.2 cm page (4.75 px per point at 2048 px). The abstract, colophon and gallery text are texture; the captions, names, labels and addresses are the read strings. If the sheet at 100 percent is hard to read, raise `PAGE.type` and `PAGE.colo` numbers; every number is in `config/pages.ts`.
- Patch 10 bends these canvases; they are flat 2048 x 3072 RGBA with no mip maps made yet (the budget counts them).

**Warnings for the next patch (10):**
- A page texture is `PaintedPage.canvas` (HTMLCanvasElement) in the book's `loadBookPages` result; do not repaint it per frame. A spread's two canvases come from `spreadOf` or `paintSpread`.
- The texture covers the whole leaf face, 2048 x 3072 for 15.2 x 22.8 cm of the 22.9 cm trim (D-36 and `PAGE_PX_PER_CM`): map the page's UV to the leaf so the text does not swim.

**Checks run and results** (build machine: Linux, Node 22, headless Chromium):
`npx tsc --noEmit` 0 errors. `npm test` 241 of 241 (217 before, 24 added in `tests/pages.test.ts`: the page lists and parity, the margins and nothing outside them, no notes on any page, the read rules, real words only, whole sentences, D-17 and D-20, each page type, every code decoded from its own squares with jsQR, its size and quiet zone, the budget, determinism, and the drawing through a recorder). `npm run qr:check` 12 of 12 codes decode from rendered stills at 40 px per cm. `DevPages` rendered and looked at: `types`, `spread` and `sheet`.

---

## Patch 10 - Sheets, bending, translucency, riffle  (2026-11-13; the Studio, the bench and the strip of stills are yours to run, see "Known issues")

**What was built:**
- `src/config/sheets.ts`: every number of a loose sheet (`SHEET`): the 24 x 36 mesh, the bend (curl 38 degrees, lag 0.12, edge weight power 1.6), the finger's corner, the landing's flutter, the real depth (0.012 cm) and the offset between neighbours (0.004 cm), the light through the paper, the printed-in gutter, the blob shadow, the page faces, the per-sheet variation, the turn (54 frames, 36 quick) and the riffle (13 sheets of 30 frames, starts 6 to 10 frames apart), and the length read-out's progress values and tolerance.
- `src/book/sheetShape.ts`: the maths, pure. `sheetLayout`, `shapeOf`, `sheetVariation`, `sheetAngle`, `sheetRow` (a polyline of unit segments, so a row is exactly W long), `sheetPivot` (the gutter travels on an arc about the hinge axis), `restOffsets`, `restWeightAt`, `sheetMesh` (the CPU twin of the shader), `lengthReadout`, `sheetBlob`.
- `src/book/sheetShader.ts`: the vertex shader (`shAngle`, `shEval`, line for line the twin of `sheetAngle` and `sheetMesh`), the fragment additions (the page, the other side's ink at 8 percent, the gutter, the light that reaches the far side of the face and passes through), and the colour, depth, distance, page-face and wire materials. `uCpu` makes the shader draw the grid's own positions so the two can be compared by eye.
- `src/book/sheetGeometry.ts`: the grid (two layers, `aGrid` = u, v, layer), `writeSheetMesh`, the page printed on a stack's face (`pageFaceGeometry`) and the blob's alpha bytes.
- `src/book/sheetUniforms.ts`: which number goes into which uniform, as a pure function (`sheetUniformValues`) and the copy into the real uniforms.
- `src/book/Sheet.tsx`: `<Sheet>` (one sheet) and `<PageFaces>` (the next page on each stack's face, so a lifting sheet never shows a hole).
- `src/book/pageTextures.ts`: a painted page's canvas as a texture (made once, sRGB, mip maps, 16x anisotropy), `releasePageTexture`, a white texture and the marked checker used by `DevPageTurn`.
- `src/book/rig/turn.ts` (`turnProgress`, `landSeconds`, `turnState`, `turnFrames`, `turnedDuring`) and `src/book/rig/riffle.ts` (`riffleStarts`, `riffleFrames`, `riffleSheets`, `riffleTurned`).
- `src/dev/DevPageTurn.tsx` (a Still, registered in `Root.tsx`): a scrubber (`frame`), single and riffle modes, a checker or the painted pages, three lamp setups (the "behind" one is the glow test), orbit and zoom, toggles for the mesh, the hinge, the blob, the page faces and the CPU twin, and the length read-out printed green or red against the tolerance.
- `tests/sheets.test.ts`: 16 tests.
- `src/book/geometry.ts`: `blockBackX` is exported (it was private; the sheets need the same rounded back as the block). Nothing else in the file changed.

**PUBLIC API:**
- `turnProgress(frame, start, durationFrames, ease?)`, `turnState(...)`, `landSeconds(...)`, `turnFrames(quick?)`, `turnedDuring(baseTurned, P)`.
- `riffleSheets(frame, { start, count?, turnFrames?, gapFrom?, gapTo?, ease?, first?, baseTurned? })` gives each sheet's `rank`, `index`, `P`, `landSec` and `place`; `riffleTurned(frame, params)` is the number to give the Book as `turned`.
- `<Sheet id coverAngle turned baseTurned progress landSec place index front back />` inside the `<Book>`; `<PageFaces id coverAngle turned right left />` next to it.
- `sheetLayout(spec, state, baseTurned?)`, `shapeOf(layout, variation?)`, `sheetAngle(u, v, P, landSec, shape)`, `lengthReadout(P, layout, shape, landSec?)`.

**Decisions and conventions later patches must follow:**
- **A vertex shader, not a skinned mesh.** The bend depends on u and v (the corner lifts one corner only), so every row is its own polyline; twelve bones along x would give every row the same bend. A skinned mesh also shortens the paper at each joint where the bones blend. The shader integrates unit segments, so a row is exactly W long, and the same code runs in the lamp's depth passes, so the shadow bends with the paper.
- **Directions are integrated, not positions.** `angle(u, v)` is clamped to `[0, restAngle]`, which is what keeps a sheet from going through its neighbour (the flutter only lifts).
- **Progress and time**: a sheet is a pure function of `P` (0 to 1) and `landSec` (seconds since `P` reached 1). Nothing in a sheet reads the frame; the rigs turn the frame into those two numbers.
- **The leaf's width is fixed where the turn starts** (`baseTurned`), while `turned` moves with the crossing, so the stacks tile the block exactly and the sheet does not change size in the air.
- **Each point decides for itself whether it lies on a stack** (`restWeightAt`, from its own angle), so the part of a sheet that has settled follows the bowed face while the rest is still in the air.
- **A sheet's variation is seeded** by the book's block seed and the sheet's number (`sheetVariation`), so the same sheet is the same in every render.
- The page's texture is mapped to the whole leaf face (D-36), the front with u from the gutter, the back mirrored.
- `PageBlock` needed no change: its heights already come from `splitOf(spec, turned)`, and the riffle feeds it a continuous `turned`.

**Known issues:**
- **Not looked at.** No browser or GPU was available, so nothing was rendered. Open `DevPageTurn` in the Studio and check by eye: the glow with the lamp set to `behind` and the sheet near vertical, the lag (the outer edge arriving late), the corner lift, the two or three small wiggles on landing, the page faces under a lifting sheet, and the `cpu` toggle (the two meshes must look the same).
- **The shader was not compared with its twin by a test.** `sheetUniformValues` is pure so a JavaScript copy of the GLSL can be run on it, but that copy was not written; the `cpu` toggle is the check for now.
- **The strip of stills** (frames 0, 4, 8 ... 44) and **`npm run bench` on a riffle frame** (the patch asks for under 4 s) are yours to run.
- The riffle's 88 to 104 frames (first start to last start) holds for 12 to 14 sheets, as the config says; 10 and 11 sheets are allowed (`min` is 10) but their span is shorter.
- Wiring the sheets to the shots is not part of this patch.

**Warnings for the next patch (11):**
- Give the Book `coverAngle` 1 and `turned` from `riffleTurned` or `turnedDuring`, and one `<Sheet>` per sheet in the air, with the same `coverAngle` and `turned` as the Book and `baseTurned` set to the sheets turned before the turn began.
- Load a book's pages before the first frame that shows a sheet (`loadBookPages`), and drop one book before loading another (`disposeAct`); call `releasePageTexture` for the textures made from the canvases that were dropped.
- `<Sheet>` and `<PageFaces>` build their own materials and uniforms per instance (the program cache keys are fixed). Whether a riffle of 14 sheets holds the 4 s bench budget has not been measured.

**Checks run and results** (build machine: Linux, Node 22, no browser):
`npx tsc --noEmit` 0 errors. `npm test` 257 of 257 (241 before, 16 added in `tests/sheets.test.ts`: the clock, the riffle's starts and span, the sheets of a riffle in order, the length of rows at p = 0, 0.25, 0.5, 0.75 and 1 for all four books and several sheets, the columns, the mesh's rows on both layers, the ends of a turn and the lag, the landing's rebound, determinism and unit normals, the stack weight, the pivot's arc and the offsets, the blob, the variation's seed and range, the uniform order, the grid, the checker).

Measured length read-out (sheet 10 of each book, open flat): worst deviation of any row or column from the paper's size is 0.0012 percent at every one of the five progress values, for all four books, against the 0.5 percent tolerance. W is 14.62 to 14.74 cm and H 22.30 cm.

---

## Patch 11 - Book motion rigs and Gate G1

Owner: reel team.

**What it adds**
- `src/config/bookMotion.ts`: every number of the book's motion (weight scaling, the press, the lift, the hold's sway, the cover, the set-down).
- `src/book/rig/pose.ts`: shared pure helpers (quaternion slerp, `hermiteIn`, `reboundAt` / `bounceAt`, `windowed`, `lowestPointCm`).
- `src/book/rig/lift.ts` (press, rise, overshoot, settle), `hold.ts` (reading pose, noise sway, ribbon swing), `cover.ts` (open and close), `setDown.ts` (carry, touch, 0.3 mm rebound).
- `src/config/ledger.ts`: the continuity ledger (`LEDGER`, `getBookLocation`, `getBookPose`, `getBookState`, `BOOK_SCRIPT`, `movesAt`). MiniMe is lifted at 960, opened at 1440, turns at 1560 and 1680, closed at 2808 and set down at 2880. MiniLocker is lifted at 3000 (speed 1.3), opened at 3360, closed at 3828 and set down at 3840 (speed 1.3).
- `src/dev/DevBookMotion.tsx`, registered in `src/Root.tsx` as `DevBookMotion`: a lab still that shows every scripted book in context at any frame.
- `tests/bookMotion.test.ts`: the Gate G1 checks (17 tests).

**Decisions**
- Every rig is a pure function of the frame number. Durations scale with (weight / 500) to the power 0.5, sway with 500 / weight.
- The cover opens as a swing that hands over to the `cover` spring. The step the spring gets is solved by bisection so the overshoot is exactly 3 degrees. A quick swing arrives with so much speed that the spring alone would overshoot more, so the hand-over slope is brought down (`OpenShape.slope`).
- A book's cover timing uses that book's weight (`coverEventsOf` in the ledger).
- The `BESIDE` places in the ledger are provisional and overlap each other; Patch 12 replaces them. The riser and the swap give `null` from `getBookPose` until then.

**Known issues**
- Stills were looked at on software GL, with shadows off and painted covers off (`covers` false, `settleMs` 10000), because painted covers did not finish drawing in the build sandbox. Check the lab with the defaults on your machine.
- The lab prints a red warning where `BESIDE` books overlap; that is expected until Patch 12.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 274 of 274 (17 added).

**Not part of this patch, but asked for with it**
- `Can't resolve 'qrcode-generator'` in `npm run studio` is a missing install on the machine, not a code error: the package is already in `package.json` and `package-lock.json`. Run `npm install` (or `npm ci`) in the repo and start the Studio again.

---

## Patch 12 - Pile, riser, dust, continuity ledger

Owner: reel team.

**What it adds**
- `src/config/books.ts`: `RISER`, every number of the riser (36 x 24 cm, lower tier top 4 cm, upper 6 cm higher and 8 cm back, books leaning 4 degrees, the brass lip, the walnut colour and the four slots with their small offsets and turns).
- `src/config/riser.ts` (pure): `riserBoxes()`, `riserFootprint()`, `getRiserSlots()` (the pose of Vol. I to Vol. IV: each standing, leaning back, its lowest edge on its tier, its cover edge just behind the lip, with the patch of its foot), `riserPose(id)`, `standingCorners()`.
- `src/config/dust.ts` and `src/scene/dustField.ts` (pure): the dust field. `dustAt(frame, sources?)` gives every lit mote's place and brightness; `disturbance()` is the seeded puff used when a book lifts, a cover closes or a book touches down; `dustSources()` reads those moments from the ledger's scripts and the rigs' key frames (6 in the film).
- `src/scene/Pile.tsx`: draws the books the ledger puts on the left of the desk at a frame (pile, hand, beside), the contact patch under each one that lies on the desk, the dust film on the top book of the pile. `skip` leaves out a book a shot draws itself with its pages.
- `src/scene/Riser.tsx`: the walnut tiers (rounded boxes, a seeded grain from `src/scene/woodGrain.ts`), the brass lips, the contact patch under the whole riser, a soft patch under each standing book's foot, and the books the ledger puts on it.
- `src/scene/Dust.tsx`: the motes as additive soft discs in one instanced mesh.
- `src/config/ledger.ts`: `getBookPose` and `getBookState` now give the riser's slot for a book on the riser and null only under the swap or before a book is there; `booksAt(frame)` lists every book by place; `BESIDE` has real spots.
- `src/dev/DevPile.tsx` and `src/dev/DevRiser.tsx`, registered in `src/Root.tsx` as `DevPile` and `DevRiser`.
- `tests/set.test.ts` (24 tests). `tests/bookMotion.test.ts` has two lines changed: the riser and the swap are no longer null / the same.

**Decisions**
- **Beside the pile** (replacing the provisional spots): MiniMe at X -22.5, MiniLocker at X -40 (relative to the pile's anchor), lying face up with the spine to the left and turned -2 and +1.5 degrees. Lying that way a book is 15.2 cm across, so the pair spans X -47.9 to -14.5: 2.4 cm from the pile, 1.6 cm between the books, 5.6 cm inside the desk's left end and 25 cm in front of the lamp's base (Zd 53 and more). The pile zone is 48 cm wide and two books side by side did not fit it, so the spots are outside zone L and `tests/set.test.ts` checks them against the desk, the pile and the exclusions instead.
- **The swap.** Frames 4140 to 4199 are one ledger row. Under it MiniMe, MiniLocker and SPHEREx are not drawn (`getBookPose` is null), Immersive is on the riser from 4140, and from 4200 all four stand on it. The chair covers the frame for that second, so nothing needs to move in the picture.
- **The riser's layout is the guide's** (guide 04 section 7): Vol. I and II on the lower tier, III and IV on the upper tier, 6 cm higher and 8 cm back. The lip stands 4.5 mm high; the clearance under a leaning cover is 1.5 to 2.1 mm, so the lip hides it. Books are 0.2 cm behind the lip so that a 1 degree turn never puts a corner into it.
- **The walnut's colour** is the average of two samples of the desk top in the plate (#704128 beside the pile, #4c3328 at the riser's end), brightened by the grain's mean (0.88). The riser is not in the plate, so there is no better sample.
- **The dust** (numbers in `config/dust.ts`, how it works in its header): a seeded set of 520 motes wrapped round a box, shown only inside the lamp's cone, so about 190 are lit at any frame (174 to 201 over the whole film). No state is carried from one frame to the next. A lift's puff is the strongest (1 x 6 cm at the nearest mote), a set-down 0.6, a close 0.35.
- Pile contact is the baked patch under the bottom book, the bevels and the lamp's shadow map where one book meets another; there is no extra seam geometry between books.

**Known issues**
- **Not looked at.** No browser or GPU was available, so nothing was rendered: the stills at M = 4.49 (`DevPile`, frame 840) and M = 3.98 (`DevRiser`, frame 4580) are yours to take, and so are the wood's tone under the lamp and the strips, the brass's reflection, and the dust's size and level (`DUST.level`, `DUST.sizeCm`; `DevPile` has a gain slider to find the motes).
- **The upper books show little.** The lower books are 27 cm high at the top and the upper books' tops are at 33 cm, so over the lower books only the top 6 cm (about a quarter) of Vol. III and Vol. IV can be seen from the match camera, which is almost at the desk's height. Guide 04 asks for exactly this rise (6 cm) and set-back (8 cm). If S23 needs the covers, raise `RISER.riseCm` (a rise of 12 shows half), or put the upper books between the lower ones' gap; everything else follows from `config/books.ts`.
- The riser's books and the pile's books are drawn closed. A book that is open or being turned (S06 to S21) needs the pages the shot patches give it: pass its id in `skip` to `<Pile>` and draw it with its `PageFaces` and `Sheet`s, as `DevBookMotion` does.
- `Pile`, `Riser` and `Dust` are not yet in `ReelFilm`: placing them in the film is Patch 13's (the patch says no shots here).
- The dust and riser were checked by their numbers only (`tests/set.test.ts`): the discs' billboard facing assumes the match camera never turns, which is true of every shot so far.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 298 of 298 (274 before; 24 added in `tests/set.test.ts`: the riser's footprint, zone, exclusions and chair; its tiers, lips and slots; every book resting on its tier, behind its lip and clear of every box; the grain; the pile's order and askew offsets; the beside spots; the storyboard's table at frames 0, 960, 2880, 3000, 3840, 4139, 4200 and 5399; the swap's frames; one place per book at every frame; poses for the pile, hand, beside and riser; and the dust: a pure function of the frame, lit counts, cone and box, sources, the puff's shape, a lift's push, and no pop in total brightness). `npx remotion bundle src/index.ts` compiles with `DevPile` and `DevRiser` registered.

Measured: the riser's footprint lands at photo x 898 to 1048 and the four books at x 911 to 1042, well clear of the chair (x 740 to 872) and inside the window of S23's view (M 3.98 at x 971). A standing book's lowest edge is on its tier to within 1e-6 cm.

---

## Patch 13A - Shot registry: shot types, stubs S00-S25, checks  (2026-11-14)

Owner: reel team.

Patch 13 is split into four parts because it is too big for one session (guide 14, section 5): **13A** the shot registry (this entry), **13B** the master composition (the film plays from the registry, the set, the overlay layer, grain and vignette), **13C** the stills tool, **13D** the shot strip and the scrub check. 13B and 13C may swap; 13D comes last; Patch 14 needs all four. Each part has its own file (`docs/patches/P13A-...` to `P13D-...`), `docs/patches/INDEX.md` lists them, and `node tools/make-prompt.mjs 13a` (or 13b, 13c, 13d) assembles a part's prompt.

**What it adds**
- `src/shots/types.ts`: `SfxCue` and `Shot`.
- `src/shots/define.ts`: `defineShot`, `checkShot`, `checkShots`, `tableRow`.
- `src/shots/S00.tsx` ... `S25.tsx`: one file per shot, each exporting its shot (`S00` ... `S25`). S00-S03 provide the camera keyframes that already existed; S04-S25 are empty and name the patch that fills them.
- `src/shots/index.ts`: the registry (`SHOT_REGISTRY`, `shotById`, `activeShot`, `FILM_CAMERA_KEYFRAMES`, `FILM_CUES`), checked against the SHOTS table when it loads.
- `src/config/camera.ts`: `SHOT_KEYFRAMES`, the keyframes of S00-S03 as one array per shot. `CAMERA_KEYFRAMES` is built from it and is the same 13 keyframes (the JSON of the array is byte for byte what it was before this patch).
- `tools/audit-motion.mjs` (`npm run motion`): audits `FILM_CAMERA_KEYFRAMES`, prints the registry line, and exits 1 with `SHOT REGISTRY: INVALID` and the shot's name when a shot file disagrees with the table.
- `tools/make-prompt.mjs`: accepts a part such as `13a`; `--all` also assembles the parts of split patches.
- `tests/shots.test.ts` (17 tests), `docs/patches/P13A-...` to `P13D-...`, a note in `docs/patches/P13-timeline-and-shots.md`, the rows of `docs/patches/INDEX.md`, decisions D-51 and D-52.

**PUBLIC API**
```
interface SfxCue { frame: number; name: string }            // frame is a film frame inside the shot
interface Shot { id: string; from: number; to: number; camera: readonly CameraKeyframe[]; overlay?: FC; cues: readonly SfxCue[] }
defineShot(id: string, parts?: { camera?, overlay?, cues? }): Shot       // from and to come from the SHOTS table
checkShot(shot: Shot, row?: TimelineShot): void                           // throws, naming the shot
checkShots(shots: readonly Shot[], table?: readonly TimelineShot[]): void
tableRow(id: string, table?): TimelineShot
SHOT_REGISTRY: readonly Shot[]                              // S00 ... S25, position i is shot i
shotById(id: string): Shot                                  // throws naming the id
activeShot(frame: number): Shot                             // clamps like shotAt
FILM_CAMERA_KEYFRAMES: readonly CameraKeyframe[]            // every shot's keyframes in shot order
FILM_CUES: readonly SfxCue[]
SHOT_KEYFRAMES: Record<"S00" | "S01" | "S02" | "S03", readonly CameraKeyframe[]>   // config/camera.ts
```
`Shot` in `src/shots/types.ts` is what a shot FILE provides; `Shot` in `src/config/timeline.ts` is a row of the table (id, name, from, to, regime). `define.ts` imports the second as `TableRow`.

**Decisions and conventions later patches must follow**
- A shot file is `export const Sxx = defineShot("Sxx", { camera, overlay, cues })` and nothing else. It never types a frame range; a frame range is only ever in `config/timeline.ts` (D-52).
- A shot's keyframes are in `src/shots/Sxx.tsx` from Patch 14 on (D-51). A key lies inside its shot or on the first frame of the next shot (the closing key, the state the next move starts from). If the next shot also wants a key on that frame, ONE of them owns it: the registry refuses two keys on one frame, so leave the closing key out of the earlier shot, as S02's glide leaves out its last key for S03.
- Cues are on film frames inside their own shot, in frame order, with a name. A sound that starts before the cut belongs to the earlier shot at its own frame.
- A shot patch that changes the keys of S00-S03 keeps `SHOT_KEYFRAMES` in `config/camera.ts` as the place they are built, or moves the builders into the shot files; either way `CAMERA_KEYFRAMES` and the test that compares it with the registry's first keys (`tests/shots.test.ts`, "S00 to S03 provide the camera of Patch 05") must be updated in the same patch, on purpose.
- The overlay is a `React.FC` without props, as the patch text says; one that needs the frame calls `useCurrentFrame()`.

**Known issues**
- Nothing is drawn by this patch and nothing was rendered, so there is nothing to look at in the Studio yet. The registry is read by the audit and the tests only; `ReelFilm` still draws the camera of `config/camera.ts` until 13B.
- `cameraAt`'s default `keys` is still `CAMERA_KEYFRAMES` (S00-S03 only). A keyframe added to a shot file after S03 is seen by `npm run motion` but not by the dev sheets until 13B changes that default.
- `npm run stills` is still the stub (13C).
- The progress sentence at the top of `docs/patches/INDEX.md` stops at Patch 09 (Patches 10 to 12 were done without updating it); only the sentence about Patch 13 was added.

**Warnings for the next patch (13B)**
- `scripts/verify-plate.mjs` renders `ReelFilm` with `{ hud: false, feather }`. Once the set, grain and vignette are in `ReelFilm`, that call must turn them off, or frame 0 is no longer the bare photo and gate G0 fails. The 13B prompt says so.
- Repointing `cameraAt`'s default to `FILM_CAMERA_KEYFRAMES` is safe (no import cycle: `shots/index.ts` imports `config/camera.ts`, never `camera/path.ts`) and `tests/camera.test.ts` must pass unchanged.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 315 of 315 (298 before; 17 added in `tests/shots.test.ts`: 26 shots on the table's frames; every row of guide 01's master shot list against the registry (id, frames, bars, name, regime); no gap or overlap; the active shot on the first, middle and last frame of every shot and on the frames either side; clamping; `shotById`; S00-S03 give the camera of Patch 05 unchanged; every key inside its shot; stubs allowed; `defineShot`; and the error cases: unknown shot, wrong range, missing, extra or swapped shot, key outside its shot or off a whole frame or out of order, two shots owning one boundary frame, a camera that does not start on frame 0, and the four kinds of bad cue). `npm run motion`: STILL 1 (the documented exception), FAST 0, DEEP 0, EDGE 0, POP 0, LATE 0, peak sideways speed 36.7 cm/s, peak change of M 1.477 x per second, largest jump 0.65%; `shot registry: VALID, 26 shot files (S00-S25), each on its table frames; keyframes S00 3, S01 4, S02 3, S03 3 (none yet: S04-S25)`. Three deliberate breakages were each caught by name and then undone: a frame changed in the copy of the storyboard's table (the test names S11), a keyframe of S07 placed on frame 60 (`npm run motion` exits 1 and names S07), and a key of S04 on S03's closing frame 960 (refused as a second key on one frame). `node tools/make-prompt.mjs --all`: the 27 patch files and the 4 parts assemble, every guide section resolves.


---

## Patch 13B - Master composition: the film plays from the registry  (2026-11-14)

Owner: reel team.

**What it adds**
- `src/ReelFilm.tsx`: the camera rig now follows `FILM_CAMERA_KEYFRAMES` (the keyframes of the shot files). Inside the `Stage`, `FilmSet` puts in the lights (`LightRig`), the environment probe, the shadow catcher, the pile, the riser and the dust, composed as `DevPile` composes them. Above the canvas, `OverlayLayer` draws `activeShot(frame).overlay` when the active shot has one. Then `Grain`, `Vignette`, then the readout. New props, all default true: `scene` (lights, set and dust), `grain`, `vignette`. The file never names a shot.
- `src/fx/Grain.tsx`, `src/fx/grainField.ts`: faint monochrome grain. The pixels are a pure function of the frame number and a seed (`src/lib/prng.ts`): a 256 px tile per frame, laid over the frame at a whole-pixel offset that also changes per frame. Plain alpha blending, no blend mode.
- `src/fx/Vignette.tsx`, `src/fx/vignetteField.ts`: a static radial gradient, a warm black, clear in the middle and 30 percent in the corners.
- `src/config/fx.ts`: every number of the two layers (`GRAIN`, `VIGNETTE`). Placeholders; Patch 22 tunes them.
- `src/camera/path.ts`: the default `keys` of `cameraAt` and `authoredAt` are `FILM_CAMERA_KEYFRAMES`. `CAMERA_KEYFRAMES` stays in `config/camera.ts` for the tests. `src/dev/DevCamera.tsx` reads the film's last keyframe for its range.
- `scripts/verify-plate.mjs`: renders frame 0 with `scene`, `grain` and `vignette` off (and `hud` off), so gate G0 still compares the bare photo.
- `tests/film.test.ts` (11 tests), decisions D-53 to D-55, the progress line of `docs/patches/INDEX.md`.

**PUBLIC API**
```
ReelFilmProps { hud: boolean; feather: boolean; view?: PlateView; scene?: boolean; grain?: boolean; vignette?: boolean }   // the last three default true
defaultReelFilmProps                                   // all three on
<Grain on? seed? amount? />   <Vignette on? strength? />   // on = false (or amount / strength 0) returns null: nothing is drawn
grainTile(frame, { seed?, tilePx?, amount? }): Uint8ClampedArray     // RGBA, pure
grainOffset(frame, seed?, tilePx?): { x, y }                          // whole pixels, pure
vignetteAlpha(t, opts?): number     vignetteBackground(opts?): string   // pure
cameraAt(frame, { keys? })                              // keys default to FILM_CAMERA_KEYFRAMES
```

**Decisions and conventions later patches must follow**
- Layer order, bottom to top: plate and scene (one canvas), overlay, grain, vignette, readout. The labels of S23 and the wordmark of S24 therefore sit under the grain and the vignette.
- A shot's overlay is a `React.FC` without props. It is not inside a `<Sequence>`, so `useCurrentFrame()` in it is the film frame.
- The riser is drawn only from the first frame the ledger puts a book on it (4140, under the chair wipe) and not before (D-53). Where Patch 19 needs it earlier, change that one condition in `FilmSet`.
- `ReelFilm` stays free of shot names; a test reads its source (comments removed) and fails if one appears. The same test fails if the layers use a clock, `Math.random`, `useFrame` or a timer.

**Known issues**
- **Not rendered and not looked at.** There was no browser or GPU, so `npm run plate:verify`, the Studio scrub and every still are yours to run. What was checked is below: the types, the tests, the audit and that `remotion bundle` compiles the project with the new layers.
- **The wording of the patch for frame 0 is not what the ledger says.** The patch text says frame 0 is "the photo plus grain, vignette and dust only"; the ledger puts the pile on the desk from frame 0, and the same patch asks for the pile in the Studio. With `scene` on, frame 0 has the pile, its shadows and the dust, plus grain and vignette. With `scene`, `grain` and `vignette` off it is the bare photo, which is what `plate:verify` needs. If you meant a plate-only first frame, the pile would have to be left out of S00 (the ledger and guide 01 say otherwise).
- **No defocus on the books.** `ObjectDefocus` (Patch 04) is not mounted: the patch does not list it, and it needs the lens of the current frame. The plate is defocused by the camera rig as before; the books are sharp. Mount it where the focus pull of S02 needs it (Patch 14) or in Patch 22.
- **The covers paint on the first frame that shows them.** `Pile` draws the painted covers (its default); the film has no `settleMs` as `DevPile` has, so a machine without a GPU may need one for stills. Add it if a first frame comes out with plain boards.
- **`npm run sheets -- --render` now renders the film as it is** (set, grain, vignette on), no longer the plate alone. Pass `scene`, `grain` and `vignette` as false in `scripts/make-sheets.mjs` if you want the Patch 05 sheets back.
- `src/camera/audit.ts` still defaults to `CAMERA_KEYFRAMES` when called with no keys. `npm run motion` and `DevCamera` pass the film's keys, so nothing reads the old default; it can follow in Patch 14.
- The grain and vignette are untuned (Patch 22). Frame 0 of a real render has both on; the poster rule in guide 10 ("keep the poster frame different from frame 0") is unaffected.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 326 of 326 (315 before; 11 added in `tests/film.test.ts`: the default camera is the film's and S00-S03 give Patch 05's camera unchanged; the camera holds after its last key; the registry's shot at the boundaries; no riser before frame 4140; the grain is a pure function of frame and seed, faint, balanced and zero at amount 0; its offsets are whole and move; the vignette is clear inside its radius, smooth, and exact at the corner; `ReelFilm` names no shot and the layers use no clock; `verify-plate` turns the layers off). `npm run motion` unchanged: STILL 1 (the documented exception), FAST 0, DEEP 0, EDGE 0, POP 0, LATE 0, peak sideways speed 36.7 cm/s, peak change of M 1.477 x per second, largest jump 0.65%; `shot registry: VALID, 26 shot files`. `npx remotion bundle src/index.ts` compiles.

**To run on your machine**
`npm run plate:verify` (gate G0 must pass), then `npm run studio`: scrub 0-5399, switch `grain`, `vignette` and `scene` off in the props one at a time, and look at frames 0, 840, 960 and 4140-4200.


---

## Patch 13C - Stills tool: `npm run stills`  (2026-11-14)

Owner: reel team.

**What it adds**
- `scripts/make-stills.mjs` (replaces the stub; `package.json`: `"stills": "node scripts/make-stills.mjs"`). Renders chosen frames of `ReelFilm` to `out/stills/fNNNN.png` (the names `npm run sheets` already looks for) and writes `out/stills/contact-sheet.png`, a grid of the frames, each cell labelled with the frame, the shot id and the time. The readout is off unless `--hud`. Browser and GL options are the ones of `scripts/lib/env.mjs`.
  - `--frames 0,600,840`: those film frames.
  - `--shot S05`: the shot's first, middle (`floor((from + to) / 2)`) and last frame; with `--every N`, every Nth frame of the shot from its first.
  - `--every N`: every Nth frame of the film from frame 0 (`--every 120` is 45 frames, f0000 to f5280).
  - `--golden`: the ten golden frames of guide 11 (0, 600, 840, 1250, 1500, 2100, 2640, 3250, 4580, 5100). Each is compared with `docs/reference/golden/fNNNN.png` when that file exists: it prints the SSIM, `ok` or `BELOW 0.97`; when there is no copy it prints `no golden copy yet` and still renders. Nothing is written to `docs/reference/golden/`.
  - `--flag value` and `--flag=value` both work. The sources add up (`--shot S03 --golden`). Extras: `--scale`, `--cols`, `--thumb`, `--out` (a folder inside `out/`), `--help`.
- `scripts/lib/stills.mjs` (+ `.d.mts`): the choice of frames, the argument splitting, the output folder rule and the sheet's column count, as pure functions. `scripts/lib/env.mjs` and `parseArgs` are NOT changed: `--every 120` is turned into `--every=120` before `parseArgs` sees it, for this script only.
- `scripts/lib/ssim.mjs` (+ `.d.mts`): `ssim`, `lumaOf` and `ssimRgb`, moved out of `scripts/verify-plate.mjs` without a change. `verify-plate.mjs` imports them. Checked: on three random image pairs (64x48, 200x120, 320x180) the old function (taken from the file before this patch) and the new module return bit-identical numbers (0.987871460817793 and so on, equal to the last digit), and the luma function is identical, so `npm run plate:verify` gives the same SSIM as before.
- `tests/stills.test.ts` (14 tests), the `README.md` command row, decision D-56.

**PUBLIC API**
```
npm run stills -- [--frames a,b,c] [--shot Sxx [--every N]] [--every N] [--golden] [--hud] [--scale N] [--cols N] [--thumb N] [--out DIR]
exit 0 done   1 a render or file problem   2 a usage error (the message says what was wrong)
GOLDEN_FRAMES, GOLDEN_SSIM_MIN (0.97), StillsUsageError, splitArgs(argv, valueFlags), selectFrames({ frames, shot, every, golden }, shots, total),
stillName(frame), resolveOutDir(root, requested), sheetColumns(n, requested)      // scripts/lib/stills.mjs
ssim(a, b, w, h), ssimRgb(a, b, w, h), lumaOf(r, g, b)                              // scripts/lib/ssim.mjs
```

**Decisions and conventions later patches must follow**
- A frame outside 0-5399, a frame that is not a whole number, an unknown shot id, a bad `--every`, a path outside `out/` and an empty request are usage errors (exit 2) that name what was wrong and render nothing.
- `--every` counts a shot's frames (with `--shot`) or the whole film's (on its own). Next to `--frames` or `--golden` without `--shot` it is refused, because it would not be clear what it counts (D-56).
- `--golden` prints the SSIM and flags frames below 0.97 but does not change the exit code: guide 11 calls a drop a regression only "on a frame you did not intend to change", and only a person can say that.
- Patch 23 stores the golden copies as `docs/reference/golden/fNNNN.png` at 1920x1080. At any `--scale` other than 1 the comparison is skipped and says so. A copy of another size is not compared and says so.
- Stills are written under `out/` only. The original plate is never touched.

**Known issues**
- **The render itself was not run.** There was no browser or GPU, so `npm run stills -- --frames 0,840` and the other CHECK lines of the patch are yours to run. What was run: every usage error through the real script (exit 2, message), `--help`, and a copy of the script with the renderer replaced by a stub that writes synthetic PNGs, to check the selection, the file names, the contact sheet (45 labelled cells for `--every 120`, 3 for `--shot S03`, a 5 x 2 block for the golden frames; I looked at the 45-cell sheet) and the golden comparison (an identical copy scores 1.00000, a noisy one is flagged BELOW, a missing copy, a copy of another size and `--scale 0.5` are each reported). The stub copy and the test golden files were deleted afterwards; nothing of it is in the patch.
- **One browser start per frame.** The script renders through `renderPng` of `scripts/lib/env.mjs`, as `plate:verify` and `sheets --render` do, and that opens a browser for each frame. `--every 120` (45 frames) will take a while; `--every 240` or `--scale 0.5` is quicker for a first look. Keeping one browser open for the whole run would be a change to `env.mjs`, which this patch leaves alone.
- The stills show the film as `ReelFilm` draws it with its defaults (set, grain and vignette on, as 13B left them). There is no flag yet to turn those off for a still; `ReelFilm`'s `scene`, `grain` and `vignette` props exist if that is wanted.
- The contact sheet is one image for any number of frames (a sheet of 45 at the default width is 2650 x 1306 px); `--thumb` and `--cols` change its size.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 340 of 340 (326 before; 14 added in `tests/stills.test.ts`: the golden list equals guide 11's; `--frames`, `--shot` (all 26 shots), `--shot --every`, `--every` (45 frames, every frame, 0 and 5399) and `--golden` pick what the patch says and add up; every usage error names what was wrong; the `=` and space forms; the output folder rule (eight bad paths refused); the sheet's columns for 1 to 200 cells; the SSIM is 1 for the same picture, symmetric, and `ssimRgb` equals the SSIM of the luma; `package.json`, `verify-plate.mjs` and `make-stills.mjs` are wired as described). `npm run motion` unchanged (the same findings and `shot registry: VALID`). Shell checks of the script's usage errors: ten bad requests, ten exit codes of 2.

**To run on your machine**
`npm run stills -- --frames 0,840`, `-- --shot S03`, `-- --every 120` and `-- --golden` (the four CHECK lines), then `npm run plate:verify` (the same SSIM as before this patch). Look at the contact sheet of `--every 120`: the photo to the last frame, each cell labelled with its shot.

---

## Patch 13D - Shot strip and the scrub check; closes Patch 13  (2026-11-14)

Owner: reel team.

**What it adds**
- `src/dev/DevShotStrip.tsx`: a still (`DevShotStrip`, registered last in `src/Root.tsx`, after the film and every other dev composition, so `ReelFilm` stays the default) with 26 labelled cells, S00 to S25, in reading order. Each cell is the film at the first frame of its shot, drawn by the film's own camera rig on the film's own keyframes, the film's own set (`FilmSet`), the shot's own overlay (`OverlayLayer`, at the cell's frame inside a `<Freeze>`) and the vignette. Props (zod, like the other dev sheets): `offset` (0 to 479, default 0: how far into each shot the cell is; a shorter shot shows its last frame), `columns` (4 to 13, default 7: 4 rows of 7, cells 252 x 141 px), `hud` (a second and third line under each cell: time, regime, length in bars, and the shot's name) and `settleMs` (a wait before each cell is drawn, default 100, for a slow machine). Changing `offset` draws the cells again.
- `src/dev/shotStrip.ts` (no React, no three.js, so Node reads it): which frame each cell shows (`stripCells`, `cellFrame`), the labels (`cellLabel`, `labelHeight`) and the grid (`stripLayout`). The shots come from the registry and their names and regimes from the table.
- `src/ReelFilm.tsx`: `FilmSet` and `OverlayLayer` are now exported (the word `export` and two sentences of comment; nothing else changed), so the strip draws with them and not with a copy.
- `tests/shotstrip.test.ts` (14 tests): the cells and their frames for every offset 0 to 479, the labels, the layout for 1 to 13 columns with and without `hud`, and **the scrub check**: on every one of the 5400 frames the timeline (`shotAt`, what the readout prints) and the registry (`activeShot`, what the overlay layer asks) name the same shot, inside its range, never going back; the shot changes on exactly the 25 frames of the table's cuts (240, 480, ... 5280); and on both sides of every boundary (239/240 to 5279/5280) the right shot is active. Plus the source rules below.
- decisions D-57 and D-58, this entry, the progress line of `docs/patches/INDEX.md`.

**What Patch 13 added, 13A to 13D together**
- 13A, the shot registry: `src/shots/types.ts` (`Shot`, `SfxCue`), `defineShot` and the checks, the 26 shot files `S00`-`S25` (S00-S03 carry the Patch 05 camera, S04-S25 are empty), `SHOT_REGISTRY`, `activeShot`, `shotById`, `FILM_CAMERA_KEYFRAMES`, `FILM_CUES`; `npm run motion` prints `shot registry: VALID` and exits 1 when a shot file disagrees with the table; 17 tests; D-51, D-52.
- 13B, the master composition: `ReelFilm` plays from the registry: the camera rig on `FILM_CAMERA_KEYFRAMES`, the set (`FilmSet`), the overlay layer, the grain, the vignette and the readout, with `scene`, `grain` and `vignette` switches; `plate:verify` turns the set and the two layers off; 11 tests; D-53 to D-55.
- 13C, the stills tool: `npm run stills` with `--frames`, `--shot`, `--every` and `--golden`, a contact sheet, the golden comparison; the shared SSIM; 14 tests; D-56.
- 13D, this patch: the shot strip and the scrub check; 14 tests; D-57, D-58.
- The film is still 5400 frames and every shot boundary is the storyboard's; no shot has any content of its own yet. Patch 14 needs all four parts and starts from them.

**PUBLIC API**
```
<DevShotStrip offset? columns? hud? settleMs? />        // Still, 1920 x 1080; defaults { offset: 0, columns: 7, hud: true, settleMs: 100 }
stripCells(offset?, shots?): StripCell[]                  // { index, id, name, regime, from, to, frame, into, bars } x 26
cellFrame({ from, to }, offset): number                   // from + offset, cut at to; throws for a negative or fractional offset
cellLabel(cell, hud): { title, detail, name }             // title "S05 . f1080" (+ "(+30)" when offset > 0); detail and name only with hud
labelHeight(hud): number                                  // 26 px, or 62 with hud
stripLayout({ columns, count, width?, height?, margin?, gap?, headerH?, labelH? }): { columns, rows, cellW, cellH, labelH, cells[] }
MAX_OFFSET 479   DEFAULT_COLUMNS 7   MIN_COLUMNS 4   MAX_COLUMNS 13   MIN_CELL_W 96       // src/dev/shotStrip.ts
FilmSet, OverlayLayer                                      // now exported from src/ReelFilm.tsx
```

**Decisions and conventions later patches must follow**
- **One WebGL canvas, drawn cell by cell** (D-57). Not 26 canvases, and not stills of the film. A cell is a pure function of its frame; nothing of an earlier cell stays in it. Because the strip draws the live film, it follows every shot patch with no step in between (stills would be out of date the moment a shot changed).
- A shot patch does not touch the strip: it asks the registry for the shots and the table for their names, and names no shot (a test reads the source).
- A cell has the film's camera, set, overlay and vignette, and not the grain (D-58). When Patch 19 gives S23 and S24 an overlay, the strip shows it with no change here.
- The layout raises `columns` when the page is too short for the rows (fewer than 4 do not fit 26 cells), and reports the number it used.

**Known issues**
- **Not rendered and not looked at.** There was no browser or GPU, so `DevShotStrip` in the Studio, the Studio scrub of `ReelFilm`, `npm run plate:verify` and `npm run stills -- --every 120` are yours to run. What was checked is below. The drawing path (set a frame, draw once with the renderer's own `advance`, copy the canvas small) was read against the source of the installed `@react-three/fiber` (`advance` always renders and runs the `useFrame` callbacks; the root is concurrent, so the effect inside the canvas runs after the scene has the new frame) but never run. If it misbehaves, the first things to look at are: cells with plain boards instead of painted covers (raise `settleMs` to 500 or more), cells all showing the first frame (the Studio drew before the camera was set: raise `settleMs`), and a `remotion still` that times out (the strip holds the render for up to 240 s; the covers of all four books are painted before the first cell).
- **`plate:verify` and the stills tool are unaffected in principle** (the only change to a file they use is two `export` keywords in `src/ReelFilm.tsx`), but they were not run.
- **Cells from S04 on look alike until Patches 14 to 20.** The shots S04-S25 add no keyframe, so the camera holds the state S03 left it in; what differs from cell to cell is the ledger's: the lifted book from frame 960, the books set down, the riser from frame 4140. No shot has an overlay yet, so the 2D layer of every cell is empty.
- **All four books' covers are painted before the first cell** (about 343 MB of canvases, D-40, as much as the film holds at its peak, but here all at once). On a small machine close other tabs; the strip has no switch for it.
- The picture kept for each cell is 480 x 270 px, which is more than the page ever shows at 1920 x 1080. At a render scale above 1 the cells are not sharper.
- `settleMs` defaults to 100 here and to 0 in the other sheets: a cell is drawn right after a scene change, which the other sheets are not.
- The strip's own `performance.now()` is only the timestamp handed to the renderer's `advance` (Remotion's frame renderer does the same). Nothing in the film reads it.
- `npm run motion` does not run the scrub check; `npm test` does.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 354 of 354 (340 before; 14 added in `tests/shotstrip.test.ts`: 26 cells S00-S25 at the table's frames; every offset 0 to 479 puts each cell inside its shot and both `shotAt` and `activeShot` agree; the cells are the same twice; a bad offset is refused with its value; the labels with and without `hud`; the layout fits the page, in reading order with no two cells on each other, for 1 to 13 columns with and without `hud`; the default is 4 rows of 7; too few columns are raised and never lowered, and more columns than fit by height are left alone; the scrub over all 5400 frames; both sides of all 25 boundaries; `DevShotStrip` is registered last; one camera rig and no other canvas, no clock or random, the schema's props). Two of these tests failed on the first run and were fixed in the patch: a 1-column layout hung off the bottom of the page, and the first fix for it (more columns) ran away to 26 columns when the width, not the height, was the limit. `npm run motion` unchanged: STILL 1 (the documented exception), FAST 0, DEEP 0, EDGE 0, POP 0, LATE 0, `shot registry: VALID`. `npx remotion bundle src/index.ts` compiles with `DevShotStrip` in it.

**To run on your machine**
`npm run plate:verify`, then `npm run studio`. Open `DevShotStrip`: 26 labelled cells, S00 to S25, the first frame of each shot (S00 f0000, S01 f0240, S02 f0480, S03 f0840, S04 f0960, S05 f1080, ... S25 f5280). Try `offset` 60 and 300, `columns` 5 and 9, `hud` off, and `settleMs` 500 if a cell has plain boards. Then open `ReelFilm` and scrub across every boundary (239/240, 479/480, 839/840, 959/960, ..., 5279/5280): the shot id in the readout is the earlier shot on the first frame and the later one on the second, on every one. Last, `npm run stills -- --every 120` still renders the contact sheet.

---

## Patch 14 - Shots S00-S04: plate, approach, pile, lift  (2026-11-14)

Owner: reel team.

**What it adds**
- `src/shots/S04.tsx`: the camera of the lift and its cues. One key, on frame 1080 (the closing key on the first frame of S05, D-51), built from S03's closing key and `VIEW_LIFT`: M 4.63 to 6.0, the pan of the pile hold (the plate does not slide behind the book), focus 36 to 30, f/2, regime R3. The segment from frame 960 to it is the R2 to R3 handover. The book's own moves are the ledger's and were not changed: `BOOK_SCRIPT` lifts MiniMe on frame 960 (press 6 frames, rise 78, settled by frame 1083) and the other two books stay in the pile.
- Sound cues for S00-S02 and S04 in their shot files (`cues`, see D-61): S00 `room-tone-in` and `lamp-hum` on 0 and `clock-tick` on 120; S01 `cloth-rustle` on 240; S02 `arrival-breath` on 480; S04 `cover-board-thud` on 960, `cloth-on-cloth` on 990, `breath-held` on 1050. S03 has none (the guide gives the pile hold no sound). The comments of S00-S03 say what each file holds now.
- `src/config/camera.ts`: `VIEW_LIFT` (`{ M: 6.0, focusCm: 30, aperture: 2 }`) and two comments. `CAMERA_KEYFRAMES` is still S00-S03 (the 13 keys), so the tests that read it did not change.
- `src/camera/operator.ts`: the reach and the settle are slower (D-60): dip 24 to 48 frames, settle spring 2 Hz to 1 Hz, `REACH.settle` 1020 to 1050. Nothing else of the operator changed.
- `src/camera/audit.ts`: with no `keys` the audit reads `FILM_CAMERA_KEYFRAMES` (the note of Patch 13B said Patch 14 could do this). Its default range is now frames 0-1079.
- `tests/acts0to2.test.ts` (13 tests), `tests/camera.test.ts` and `tests/film.test.ts` (3 lines each: the camera holds after frame 1080, the audit range is 0-1079, the default-keys comparison stops at frame 959).
- decisions D-59 to D-61, a sentence in guide 05, the progress line of `docs/patches/INDEX.md`, this entry.

**PUBLIC API**
```
S04: Shot                                              // src/shots/S04.tsx; camera [{ frame 1080 }], cues x 3
VIEW_LIFT = { M: 6.0, focusCm: 30, aperture: 2 }       // src/config/camera.ts: where S04 ends and S05 starts
OPERATOR.reachDip { downCm: 2, frames: 48 }, OPERATOR.settle.spring { zeta: 0.32, hz: 1 }, REACH { dip: 990, settle: 1050 }
auditMotion(): default keys are FILM_CAMERA_KEYFRAMES
```

**Decisions and conventions later patches must follow**
- S04 owns the key on frame 1080. S05 (Patch 15) starts from it and puts its first key AFTER frame 1080, or leaves the key out of S04 and takes it over (the registry refuses two keys on one frame). The held book is in front of the lens from here: `VIEW_LIFT` is where Patch 17 takes M back from, and S15 should fall from it to 4.63 (the guide says 6.51; D-59).
- The sideways limit of R3 (10 cm/s) holds for the operator too: a new reach, lean or settle in an R3 shot has to fit it, which is what moved the numbers of D-60.
- The lens of the held book is f/2 on a focus of 30 (437 cm on the match camera). A shot that wants another focus changes `focusCm`; it does not change the book.
- A cue lands on a beat, inside its shot, in order, with a name; `defineShot` refuses one that does not.

**Not done, on purpose**
- Frame 0 is not the bare photograph in the Studio: the ledger puts the pile on the desk from frame 0 (see the notes of Patch 12), so frame 0 is the photo plus the pile, its shadows, the dust, grain and vignette. `plate:verify` turns the set and both layers off and compares the bare photograph. The patch text's wording is kept as the rule for that command.
- No new component, no `ObjectDefocus` mount (Patch 22 or the first shot that needs it) and nothing in `src/scene`: the dust was already in the set from frame 0 (a test now holds 100 or more lit motes on frames 0, 30, 239, 480, 960, 1000, 1079).
- The dust puff at the lift, the contact shadow and the pile's other two books are Patch 12's and the ledger's, unchanged.

**Known issues**
- **Not rendered and not looked at.** There was no browser or GPU, so the contact sheet every 30 frames of S00-S04 and the frame-by-frame look at 940-1080 (the handover) are yours to do. What was measured is below: the handover does not pop (largest jump 0.94 percent of the frame, limit 2), M changes at most 1.477 x per second (limit 1.5), and the plate is in the bokeh band (blur 25 px or more) on every frame above M 5.
- **M 6.0 and not 6.51** (D-59). At 6.51 the S04 ease changes M 1.62 x per second.
- **The reach is slower than the guide's table** (D-60); a viewer will see a camera that drops 2 cm over 0.8 s and rings back about one second after it is let go, not 0.6 s. If it reads too soft, shorten the dip and raise the sideways limit of R3 in `REGIME_LIMITS` knowingly, with a note.
- `settled` for the lift is frame 1083, three frames into S05: the last tenth of a degree of the overshoot rings out under S05's first frames. Nothing is visible at that size; Patch 15's cover hero should not start a book move before frame 1083.
- The first 66 frames are still the documented STILL of Patch 05.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 367 of 367 (354 before; 13 added in `tests/acts0to2.test.ts`: S04's one key on frame 1080; the handover (M up and never down, the pan kept, focus 36 to 30, f/2); the audit clean for 0-1079 and the handover 940-1079 under 2 percent and 1.5 x per second; the blur budget above M 5; the reach fits the R3 sideways limit and the dip ends before the settle; S00 inside the R1 budget; the walk bob gone by 480; the focus pull of S02; the S03 hold (3 percent push, 1.5 cm slide, not a STILL); MiniMe in the pile until 959 and in the hand from 960 with the other two staying; the lift finishes inside S04 and the book never moves 1.2 cm in one frame; the dust lit on seven frames; the cues). `npm run motion`: STILL 1 (the documented one), FAST 0, DEEP 0, EDGE 0, POP 0, LATE 0, `shot registry: VALID`, keyframes S00 3, S01 4, S02 3, S03 3, S04 1.

**To run on your machine**
`npm run plate:verify`, `npm run motion`, `npm test`. Then `npm run sheets -- --from=0 --to=1079 --every=30 --render` and look at the contact sheet (the photo, the walk, the pile, the lift); open `ReelFilm` in the Studio and step 940 to 1080 a frame at a time: the plate should swell behind the book without a jump, the book should rise, turn and settle without a visible stop. `npm run stills -- --shot S04 --every 30` gives the five frames of the shot.

---

## Patch 15 - Shots S05-S09: cover hero, open, first pages  (2026-11-14)

Owner: reel team.

**What it adds**
- **The camera of S05-S09** (`src/config/camera.ts`, `src/shots/S05.tsx` to `S09.tsx`, D-62, D-63, D-64). One path from S04's key on frame 1080 (M 6.0, the pile hold's pan, focus 30, f/2): S05 is a glide (60 frames in, a straight run, 60 out) to the hero view on frame 1440, M 6.24 (a 4 percent push) with the window slid 48 photo px so the held book stands in the middle of the frame (at M 6.0 its top edge was 2 px above the frame); S06 is one `signature` ease to the open view on frame 1560 (M 6.32, 20 px to the left, towards the open spread's middle, focus 32, f/2.8); from there to S09's closing key on frame 1920 it is one straight run at constant speed to M 6.52, 12 px down the page. Keys: S05 1140 and 1380, S06 1440, S07 1560, S09 1920; S08 has none. `VIEW_HERO`, `VIEW_OPEN`, `VIEW_READ`, `HERO_STATES` are new exports; `State` and `stateOf` are now exported; `SHOT_KEYFRAMES` has S05-S09. S04's key now has the ease `signatureIn` (it is the ease of the segment that starts there, which is S05's).
- **The hero motion as data** (`src/config/heroMotion.ts`, D-65). The slow yaw orbit of +-8 degrees (frames 1083-1437, the middle of the sweep, yaw 0, is frame 1260, beat 3 of bar 10 counted from 0; peak 8.5 degrees a second) and the reading tilt (the book's pitch 80 to 70 degrees over frames 1440-1560, held, and back to 80 over 2760-2880). Cosine eases between keys, so the book never jumps. The match camera cannot orbit or tilt, so these are the book's own yaw and pitch. `getBookPose` adds them for a book in the hand (`withHero` in `src/book/rig/hold.ts`: the book turns about the middle of its closed self), so nobody places the book by hand; both tracks are 0 from frame 2880, where Patch 17's set-down starts.
- **The specular sweep** (`LIGHTS.probe.sweep`, `src/light/PlateProbe.ts`, D-66). A cover facing the camera reflected the camera's side of the probe, which was nearly black, so the foil could not show at any yaw. That side now has one soft tall window at the column where the held cover reflects at yaw 0 (10 nits, 5 px wide), so the foil flares as the orbit crosses yaw 0 on frame 1260.
- **The pages of MiniMe in the film** (`src/scene/useActPages.ts`, `src/scene/OpenPages.tsx`, `Pile`, `FilmSet`, D-67). `useActPages(frame)` paints the pages of the frame's act when the film first reaches it (frame 1440, Act 3), holds the render with `delayRender` until they are ready, and frees the textures and canvases of a book the act no longer needs. `Pile` draws an open book with `PageFaces` and a `Sheet` for each sheet in the air, with the pages `faceIndices` names (`config/ledger.ts`, new, with `stacksAt`, which `DevBookMotion` now uses instead of its own copy). `PageFaces` draws the left face when a page is given for it even with no sheet turned: the endpaper (P-END) on the inside of the front board for S06.
- Cues (D-68): S06 `cover-open` 1440, S07 `page-turn` 1560, S08 `page-turn` 1680.
- `tests/acts3to4a.test.ts` (19 tests) and updates to five older tests that assumed the camera ends on frame 1080 (`tests/acts0to2.test.ts`, `tests/camera.test.ts` twice, `tests/shots.test.ts`, `tests/lights.test.ts` for the probe's camera side).
- decisions D-62 to D-68, one sentence in guide 05, the progress line of `docs/patches/INDEX.md`, this entry.

**PUBLIC API**
```
VIEW_HERO  { M 6.24, panX 415, panY 497, focusCm 30, aperture 2 }          // src/config/camera.ts
VIEW_OPEN  { M 6.32, panX 395, panY 500, focusCm 32, aperture 2.8 }        // frame 1560
VIEW_READ  { M 6.52, panX 392, panY 512, focusCm 32, aperture 2.8 }        // frame 1920 (S09's closing key)
HERO_STATES { lift, hero, open, read }: State; State; stateOf(key)
HERO { yaw: HeroTrack, pitch: HeroTrack, specularFrame: 1260 }; heroOffsetAt(frame): { yawDeg, pitchDeg }; trackAt(track, frame); checkHero()   // src/config/heroMotion.ts
withHero(pose, id, offset): BookPose                                        // src/book/rig/hold.ts
stacksAt(frame, turns): { left, airborne }; faceIndices(frame, turns): { left, right }   // src/config/ledger.ts
useActPages(frame): readonly PageSet[]; PageSet { id, texture(index) }      // src/scene/useActPages.ts
<OpenPages id frame state pages shadows /> ; isOpen(state)                  // src/scene/OpenPages.tsx
<Pile ... pages?: readonly PageSet[] />
LIGHTS.probe.sweep { nits, colPx, sigmaPx, rowsFull, rowsFade, color }
```

**Decisions and conventions later patches must follow**
- The camera ends on frame 1920 with the key `VIEW_READ`, a state reached at speed (the end of a straight run). Patch 16's S10 starts from it and may change the ease of that key (it is S09's file) or add its own first move; the audit refuses a stop of over 60 frames and a move under 48.
- A held book's orbit and tilt are `config/heroMotion.ts`, not a pose in a shot file. Patch 16 (S10-S13: pull back, square-on to the right page) changes the tracks there (for example a pitch key back towards 90 degrees); both must be 0 on frame 2880.
- Pages come through `useActPages`: a shot never loads or disposes a page. MiniLocker's pages appear by themselves in Act 6 and MiniMe's are freed there.
- The sweep window on the camera's side of the probe lights anything that faces the camera: a later shot that turns a cover to the camera (S17's MiniLocker hero, S23's riser) will flare the same way; tune `LIGHTS.probe.sweep` rather than the shots.
- The sheets and page faces cast and receive the lamp's shadows with the book (`shadows` of `Pile`).

**Not done, on purpose**
- No riffle, no gallery, no QR (Patch 16), as the patch text says. The set-down, close and flip-back (S14, S15) are Patch 17's.
- `ObjectDefocus` is still not mounted (it was not asked for). The hero focus is 30 (437 cm on the match camera), 77 cm in front of the book at 514 cm, so if a later patch mounts it the cover is blurred about 4 px: mount it with the book at the focus, or move the focus to about 36 x 514 / 524.
- The camera does not tilt (D-65). No new `KNOWN_EXCEPTIONS`.

**Known issues**
- **NO STILL OF THIS PATCH HAS BEEN LOOKED AT.** The author's sandbox (one CPU, a software-GL Chromium) rendered frame 0 in 12 s, but every frame from 900 on, including frames 900, 1100 and 1200 of the unchanged Patch 14 code, never finished (the browser sat idle until the timeout). So the framing, the pages on the book, the endpaper and the foil sweep are verified by numbers and by reading the code, not by eye. In particular `LIGHTS.probe.sweep.nits` (10) and `sigmaPx` (5) are a first guess from the geometry (the mirror direction of the cover at yaw 0 is x/z = 0.071), the column may need a pixel or two of tuning, and the very first thing to do is render frames 1230, 1260 and 1290 and look at the foil.
- Readability of the small print at M 6.5 is the thing to look at first: the title is big, the authors and the caption are 8 words or fewer and drawn at full alpha (D-44), but at M 6.5 the spread is only about 750 px wide, so the page's text is at most 24 px per cm. If a string does not read at 100 percent, raise `VIEW_OPEN.M` toward 6.6 or the string's size in `config/pages.ts`; do not go above 6.6 (R3 budget).
- `DevShotStrip` cells for S06-S14 draw their set once after a short wait (`settleMs`); the first cell of Act 3 may be drawn before MiniMe's pages are painted and show the bare block. Raise `settleMs` (about 5000) or scrub the film to see the pages.
- The first frame of Act 3 holds the render while 13 pages are painted (a few seconds with a GPU, much longer without one).
- S08's turn lands on frame 1734 and its flutter is drawn as a Sheet until about frame 1760; both fit the shot.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 387 of 387 (367 before; 20 added: 19 in `tests/acts3to4a.test.ts` and 1 in `tests/lights.test.ts`; five older tests updated). `npm run motion`: frames 0-1919 (S00-S09), 19 keyframes: STILL 1 (the documented opening one), FAST 0, DEEP 0, EDGE 0, POP 0, LATE 0, peak sideways speed 36.7 cm/s (in S01, R2 limit 40; in R3 the test holds 10), peak change of M 1.477 x per second (S04, limit 1.5), largest jump 0.94 percent, largest M 6.519, `shot registry: VALID`; `auditMotion({ from: 1080, to: 1919, exceptions: [] })` has no findings at all.
Measured with a projection of the held book through the film's camera (in the tests): from frame 1380 the closed book is within 90 px of the middle of the frame, inside it by at least 20 px at the bottom and 5 px at the top from frame 1140; the open spread is inside the frame by 60 px on every side and within 160 px of its middle on frames 1560, 1680, 1800 and 1919. The title page is readable for 120 frames (turn 1 passing vertical to turn 2 passing vertical), the abstract and caption for 190 frames of S08-S09 alone. The pose of the held book never moves 1.2 cm and, after the lift has settled, never turns 0.5 degrees in one frame, from frame 960 to 2880.

**To run on your machine**
`npm run plate:verify`, `npm run motion`, `npm test`. Then `npm run stills -- --frames 1260,1600,1720,1860` (add `--scale 1`; read each at 100 percent) and `npm run stills -- --frames 1230,1260,1290` for the sweep. Open `ReelFilm` in the Studio at frame 1440 (the pages are painted: wait for them), scrub 1440-1740 a frame at a time (the cover, the two turns), and look at 1260 for the foil: it should flare as the cover passes square and be dark at 1170 and 1350.

---

## Patch 16 - Shots S10-S13: riffle, gallery, film, links; Gate G2  (2026-11-15; gate G2 is OPEN: nothing was rendered, see "Gate G2")

Owner: reel team.

**What it adds**
- **The riffle** (D-69, D-70; `src/config/ledger.ts`). `TurnEvent` has three new fields: `riffle` (10 to 14 sheets instead of one), `through` (sheets of the 128-sheet block the stacks change by) and `leaves` (leaves of the 13-page list the faces move on by). MiniMe's script now has `{ start: 1920, riffle: 11, through: 62 }`: 11 sheets whip across from frame 1920 and the last lands on 2030, and the book lands on exactly the middle of its block (64 sheets turned) with the gallery spread (pages 6 and 7). The riffle's own sheets are blank paper except the first (it carries the figure page it starts from) and the last (its back is the gallery's left page). `faceIndices` returns `BLANK_PAGE` (-1) for a face of body text inside the riffle; `AirSheet` now carries `place`, `front` and `back`, and `OpenPages` and `DevBookMotion` draw every sheet from them. `checkTurns` (runs for every script when the ledger loads) refuses a script whose turns do not close the book on 0 sheets and 0 leaves.
- **The turns of S12 and S13**: full 54-frame turns on frames 2280 (film spread, pages 8 and 9) and 2520 (links spread, pages 10 and 11).
- **S14's flip back, kept consistent** (not Patch 17's design): the two quick turn-backs are now chunks (33 sheets and 3 leaves on 2760, 33 and 2 on 2772), so the block is closed on 0 turned and the cover shuts on the endpaper and the half-title. Without it the closed book would have carried 64 turned sheets to the riser.
- **The book is raised upright** (D-71; `config/heroMotion.ts`): pitch offset -10 to +7 and yaw 0 to 3.5 over frames 1920-2040, held to 2760, back to 0 on 2880. At the reading pitch the QR page was 17.7 degrees off the camera's line of sight; it is 0.2 to 0.7 degrees off on every frame 2574-2759.
- **The hand's sway is faded out for S13** (D-74; `MOTION.steady`, `steadyGain` in `book/rig/hold.ts`, used by `liftPoseAt`): from frame 2532 to 2759 the book's pose is identical on every frame, roll exactly 0. The camera's own steady range was there since Patch 05.
- **The camera of S10-S13** (D-72; `config/camera.ts`, `VIEW_BLOCK`, `VIEW_LINKS`, `HERO_STATES.block` and `.links`): S10 is one `signature` ease from M 6.52 to 5.8 (focus 32 to 36) onto the spread's middle; S11 to S13 are one straight push of 720 frames to M 6.52 (4.0 percent a spread) with the window sliding 18 photo px towards the right page and the focus racked to 28 over the first 60 frames. Keys: S10 2040, S11 2100, S13 2760; S12 owns none.
- **`src/shots/S10.tsx` to `S13.tsx`** with their cues (D-76): `riffle` 1920, `paper-settle` 2040, `page-turn` 2280 and 2520.
- **`npm run qr:check -- --frames=2600-2700`** (D-75): renders film frames and decodes the whole picture, the way a phone looks at a screen. Without the option it is unchanged.
- `tests/acts4.test.ts` (23 tests), five assertions of older tests changed on purpose (`tests/acts3to4a.test.ts` x3: the pitch track is held at -10 to frame 1920 only, the lab uses `faceIndices`, the camera now ends after 1920; `tests/camera.test.ts` x2: the audit's default range is 0-2759). Decisions D-69 to D-76, a paragraph in guide 05, the progress line of `docs/patches/INDEX.md`, the README row for `qr:check`, this entry.

**PUBLIC API**
```
TurnEvent { start, dir?, quick?, riffle?, through?, leaves? }                  // src/config/ledger.ts
BLANK_PAGE = -1; faceIndices(frame, turns): { left, right }                    // either may be BLANK_PAGE inside a riffle
AirSheet { index, baseTurned, progress, landSec, place: SheetPlacement, front, back }   // front/back: indices in BOOK_PAGES or BLANK_PAGE
checkTurns(id, turns)                                                          // throws unless the turns close the book
stacksAt(frame, turns): { left, airborne }                                     // left counts LEAVES of the page list, turnedAt counts SHEETS of the block
MOTION.steady { ranges, blendFrames }; steadyGain(frame, ranges?, blend?)      // config/bookMotion.ts, book/rig/hold.ts
VIEW_BLOCK { M 5.8, panX 387, panY 497, focusCm 36, aperture 2.8 }             // frame 2040
VIEW_LINKS { M 6.52, panX 405, panY 497, focusCm 28, aperture 2.8 }            // frame 2760
HERO.pitch / HERO.yaw: keys now run to 2880 (pitch +7 and yaw 3.5 from 2040 to 2760)
SHOT_KEYFRAMES.S10..S13; HERO_STATES.block, HERO_STATES.links
npm run qr:check -- --frames=A-B [--every=N] [--clean] [--book=ID] [--keep]
```

**Decisions and conventions later patches must follow**
- `turnedAt` is sheets of the block, `stacksAt` and `faceIndices` are leaves of the page list; they differ after the riffle. Anything that draws a sheet takes `place`, `front` and `back` from `airSheetsAt`; nothing computes `2 x index + 1` itself any more.
- A script's turns must close the book (`checkTurns`). Patch 17 can change S14's two chunks (a backward riffle would suit the guide's "the pages flip back to the front" better) but the sums of `through` and `leaves` must come back to 0, and the book must be at pitch 87 and yaw 3.5 on frame 2760, going to 0 on 2880.
- Patch 18 adds MiniLocker's S20 to `MOTION.steady.ranges` (the camera's range for it already exists).
- The camera ends on frame 2760 with `VIEW_LINKS` (M 6.52, focus 28), a state reached at speed (the end of a straight push). S14's pull back to "the whole closing book" starts from it; the audit refuses a stop of over 60 frames and a move under 48.
- `ObjectDefocus` is still not mounted. The focus of the hold is 28 (407 cm on the match camera) and the book is at about 511 cm: if Patch 22 mounts it, move the focus to the book (about 35) for frames 2574-2759 first, or the QR would be blurred.

**Not done, on purpose**
- **No render, no stills, no phone scan** (see "Gate G2"). **No motion blur on the riffle**: guide 01 asks for "slight" blur; the motion-blur decision is Patch 22's.
- **The film page is not animated** and cannot be: the page is a painted texture with no frame input (a test reads the sources for a video or a frame read). No overlay on S10-S13.
- The close, the set-down and the flip back to the front are Patch 17's (S14 only got the consistent chunks above).
- "The camera pushes slowly toward one screenshot, then another" (guide 01, S11) is one straight push with the window sliding towards the right page; it does not aim at individual screenshots (no corner in the path, because a corner is a visible hitch at this speed). Add a pan key inside S11 if you want it to look at one picture and then another.

**Known issues**
- **Quick QR numbers (D-73).** The links page prints its codes at 4.6 cm. In the hold the page is 23.4 to 24.2 px per cm, so a 33-module code is 3.3 px a module and a 29-module one 3.8 px; the page painter's `qrCheckPxPerCm: 40` is about 1.7 times what the film gives. A simulated frame (blurred, with grain) decodes at 3.0 px a module, but a phone looking at a 1080p screen is the real test. If it fails, the levers are: M up to 6.6 for the last 90 frames (1 percent), a bigger code on the page, or one code instead of two.
- **Print size at M 5.8 to 6.5.** The spread is 655 to 737 px wide in a 1920 px frame (the budget of D-63). Screenshot captions are drawn at full alpha and are 8 words or fewer (D-44), but whether they read at 100 percent is for your eyes; the R3 budget (6.6) is the limit.
- **The riffle with a large `through` is untested by eye.** The sheets' geometry was only ever checked with a stack change of up to 14 sheets (Patch 10); here it is 62. Tests hold that the mesh is finite and the leaf has a sensible size; whether the landed sheets sit exactly on the left stack's face (no gap, no z-fighting under the last sheet) is for the stills of frames 2000-2040. A leaf is as wide as the block's face where the riffle starts (`baseTurned`), a little narrower than the face at the middle (the rounded back is wider there): a millimetre or so.
- The first frame of Act 4 needs no new pages (MiniMe's are alive from Act 3); nothing new is painted or freed in this patch.

**Gate G2**
| Part of the gate | Status |
|---|---|
| Motion audit 1920-2759 clean (`npm run motion`) | done: 0 findings, no exception |
| QR page square-on within 4 degrees, flat, steady, at least 90 frames | done by number: 0.2 to 0.7 degrees off square, roll exactly 0 and the pose identical from 2532, 186 frames from the landing (2574) to 2759; `tests/acts4.test.ts` |
| Codes decode at the size the film gives | done by simulation only (3.0 px a module with blur and grain); **not** from a render |
| `npm run qr:check -- --frames=2600-2700` | **not run**: the tool is written and its argument handling checked, but there was no browser |
| Render S05-S13 at 60 fps, look for pops, flicker and plate tears | **not done** (no browser or GPU on the build machine). The numbers say: no camera pop (largest jump 0.48 percent of the frame, limit 2), the book never moves 1.2 cm or turns 0.5 degrees in one frame from frame 960 to 2880 |
| Check the turn against guide 06 section 6 | **not done**: open `DevPageTurn` in the Studio and read the length read-out; the turns of S12 and S13 are the unchanged 54-frame turn, the riffle's sheets are the Patch 10 sheets with a stack change of 62 |
| Scan the QR page from your screen with a real phone | **not done: yours** |
**Gate G2 has not passed.** Everything that can be checked by a number has been; the picture has not been looked at.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 410 of 410 (387 before; 23 added in `tests/acts4.test.ts`: the riffle's clock and where it lands, the stacks (2, then 64 at the middle, then 65 and 66) and that they never jump, the full turns of S12 and S13, the page on each face on 15 chosen frames and the rules on all 1440 frames, the riffle's sheets (first front, last back, blank between, none left by frame 2100), a well-formed sheet at the middle of the block, `checkTurns` accepting the scripts and refusing five bad ones, the book's pitch and yaw tracks and that it never turns 0.5 degrees in a frame, the sway's fade, a pose that does not change at all from 2532 to 2759, the camera keys, the pull back and the three pushes (3.5 to 4.5 percent each), the lens, the audit, the spread's margins, the 90-frame QR hold, the flutter ending before 2640, the pixels per module and a simulated decode, the film page that never plays, the three must-read spreads at 120 frames or more, the cues, the tools). `npm run motion`: frames 0-2759 (S00-S13), 22 keyframes: STILL 1 (the documented opening one), FAST 0, DEEP 0, EDGE 0, POP 0, LATE 0, peak sideways speed 36.7 cm/s (S01, R2 limit 40), peak change of M 1.477 x per second (S04, limit 1.5), largest jump 0.94 percent, largest M 6.520, `shot registry: VALID`, keyframes S10 1, S11 1, S12 0, S13 1. `npm run motion -- --from=1920 --to=2759`: no findings at all; peak sideways speed 6.6 cm/s, peak change of M 1.182 x per second (S10's pull back), largest jump 0.48 percent.
Measured through the film's camera (in the tests, without the operator): the spread keeps 200 px of margin on every side from 1920 to 2759 and is within 70 px of the middle of the frame's height from 2040 on; the page is 21.6 px per cm at the end of S10 and 24.2 at the end of S13; the gallery spread is on screen for 277 frames (from the last landing on 2030 to the next turn passing vertical on 2307), the film spread for 240 (2307 to 2547) and the links spread for 213 (2547 to 2760), each over the 120 frames guide 07 asks for.

**To run on your machine**
`npm run plate:verify`, `npm run motion`, `npm test`. Then, for Gate G2:
1. `npm run stills -- --frames 1920,1960,1990,2010,2030,2040` and look at the riffle (the fan, the right stack thinning, the last sheet landing on the gallery without a gap); `npm run stills -- --frames 2100,2400,2640,2759` and read the screenshots, the film page and the links page at 100 percent (`--scale 1`).
2. `npm run qr:check -- --frames=2600-2700 --every=20` (needs the browser), then again with `--clean` if it fails, to tell grain from size.
3. Play frames 1920-2759 in the Studio (`ReelFilm`) and watch for pops and flicker; step 2280-2340 and 2520-2580 a frame at a time for the two turns.
4. Open the film in the Studio at 2640 on your screen and scan the QR codes with a phone. If it does not scan, see D-73.

## Patch 17 - Shots S14-S15: close and set down  (2026-11-15; not rendered, see "Not done")

Owner: reel team.

**What it adds**
- **The close and the set-down on the beat** (D-77, D-78; `src/config/ledger.ts`, `config/bookMotion.ts`). MiniMe's `close` starts on 2820 and the board lands on 2870 (50 frames), the rebound is gone by 2880; the `setDown` starts on 2880 with `speed: 1.48`, a carry of 60 frames, so the book touches the desk on 2940 (beat 98) and is at rest on 2952. `MOTION.setDown.landSlope` goes from 0.5 to 0.35 so that the 60-frame carry touches at 7.5 cm/s instead of 10.7. After 2880 the ledger has MiniMe "beside" the pile and MiniLocker is the top book.
- **The contact patch tightens as the book lowers** (D-80; `contactLook` in `config/lights.ts`, `ContactDecal` `heightCm`, `decalHeightCm` in `scene/Pile.tsx`): absent from 8 cm up, faint and 1.8 times wider as it comes down, the resting patch at the touch, with no frame changing it by more than a fifth.
- **The camera of S14-S15** (D-79; `config/camera.ts`, `VIEW_SET`, `FOCUS_CLOSE`, `HERO_STATES.set`): one glide from the links view on 2760 to the pile hold's view (M 4.63, focus 40) on 3000, 60 frames in, 90 out; keys S14 2820, S15 2910 and 3000. S13's last key is now `signatureIn`.
- **`src/shots/S14.tsx` and `S15.tsx`** with their cues (D-81): `riffle` 2760, `cover-close` 2820, `book-set` 2938 (two frames before the touch).
- **What was already there and is used as it is**: the two flip-back chunks and the held book's return to the reading pose over 2760-2880 (Patch 16), the cover's close and its rebound (`book/rig/cover.ts`), the set-down's descent and 0.3 mm rebound (`book/rig/setDown.ts`), the dust of the close and of the touch (`dustSources`).
- `tests/acts5.test.ts` (10 tests). Four assertions of older tests changed on purpose: `tests/acts4.test.ts` x3 (the film's camera now ends on 3000, the audit's range is 0-2999, `book-set` is exempt from the cues-on-a-beat rule) and `tests/camera.test.ts` x1 (the audit's default range). Decisions D-77 to D-81, the progress line of `docs/patches/INDEX.md`, this entry.

**PUBLIC API**
```
VIEW_SET { M 4.63, panX, panY (the pile hold's), focusCm 40, aperture 2.8 }    // frame 3000, the state S16 starts from
FOCUS_CLOSE = 38; HERO_STATES.set
SHOT_KEYFRAMES.S14 (2820), SHOT_KEYFRAMES.S15 (2910, 3000)
contactLook(heightCm): { opacity, spread }; LIGHTS.contact.liftCm, .liftSpread  // config/lights.ts
ContactDecal heightCm?: number; decalHeightCm(state): number | null              // plate/ShadowCatcher.tsx, scene/Pile.tsx
BOOK_SCRIPT["mini-me"].setDown { start: 2880, speed: 1.48 }; MOTION.setDown.landSlope 0.35
```

**Decisions and conventions later patches must follow**
- A set-down that has to touch on a beat is made by choosing `speed` (`setDownTimes` gives `contact`); `landSlope` is shared by every book, so check the touch speed again if you change it. Patch 20's S21 has its own beat.
- The film's camera ends on frame 3000 with `VIEW_SET`, a state reached with speed zero from the last key's `signature` ease (the lift of S04 starts from the same view, so S16 is the lift over a pile of two). S16's first key must start from `HERO_STATES.set`.
- The only cue that is not on a beat is `book-set` on 2938 (D-81): the audio patch (21) must not lead it again.

**Not done, on purpose**
- **No render, no stills, no 60 fps look** (no browser or GPU on the build machine). The spec's "stills every 20 frames of S15" is yours: `npm run stills -- --frames 2880,2900,2920,2940,2960,2980,2999`. What to look at: the book is carried to the left of the pile and lowered flat, the patch under it comes in faint and wide and is a tight dark line at the touch, the settle is 4 to 6 frames, the plate does not jump while M falls from 5.3 to 4.63.
- **"The back cover glimpse" of the storyboard (S14) is not a separate effect**: nothing in the code draws or aims at the back cover. What the closing book does is the held book's return from pitch 87 and yaw 3.5 to the reading pose over 2760-2880 (Patch 16's tracks) while the board shuts. If the glimpse is to be a visible beat, it needs its own yaw key in `config/heroMotion.ts` for about 2850-2880; say so and it is a small change.
- The flip back is still Patch 16's two chunks, not a backward riffle (D-70 allows either).

**Known issues**
- The close starts on 2820, so the flipped-back pages are on screen with the cover open for 12 frames (2808-2820) before it swings; the camera is pulling back through them. If it reads as a hold, start the close earlier and move `cover-close` with it.
- M is 5.29 on 2880 (the carry starts), not the table's 6.51: the table's "6.51 to 4.63" is a figure for the whole shot, and the glide is continuous from 6.52 on 2760.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 420 of 420 (410 before; 10 added in `tests/acts5.test.ts`). `npm run motion -- --from=2760 --to=2999`: no findings, peak sideways speed 8.8 cm/s, peak change of M 1.176 x per second, largest jump 0.58 percent. `npm run motion` (frames 0-2999, S00-S15): STILL 1 (the documented opening hold), FAST, DEEP, EDGE, POP and LATE 0, peak sideways speed 36.7 cm/s (S01), peak change of M 1.477 x per second (S04), `shot registry: VALID`.

**To run on your machine**
`npm run plate:verify`, `npm run motion`, `npm test`, then the stills above and a play of 2760-3000 in the Studio.

---

## Patch 18 - Shots S16-S21: the second book (MiniLocker)  (2026-11-16; not rendered, see "Not done")

Owner: reel team.

**What it adds**
- **The second book's script** (`BOOK_SCRIPT.minilocker`, `src/config/ledger.ts`, D-82 to D-85). Lift on 3000 at speed 1.3 (the rise ends on 3065, settled on 3100); the cover opens on 3360 straight onto the colophon and the title page (MiniLocker's page list has no endpaper and no half-title, so S18 has no turn; the skeleton's quick turn on 3420 would have shown the gallery and is gone); one short riffle from 3510 (10 sheets of 20 frames, gaps of 3 to 5, 56 frames to the last landing on 3566, the stacks go 0 to 48 of the 112 sheets) onto the gallery spread (pages 2 and 3); a quick turn from 3690 (lands 3726) onto the film page and the links page (pages 4 and 5); the page-back as one quick chunk from 3816 (49 sheets, 2 leaves, lands 3852); the board closes from 3846 and lands on 3884 (speed 1.72, 38 frames); the carry starts on 3840 and the book touches on 3900 (beat 130, `setDown.speed` 1.385, 60 frames), rests on 3912.
- **`TurnEvent.pace`** (D-83): a riffle may say how fast its sheets go (`turnFrames`, `gapFrom`, `gapTo`). `riffleOf` in the ledger is the one place that hands the pace to the riffle's clock; `checkTurns` refuses a pace on a single turn, a sheet under 6 frames and a gap under 1. MiniMe's riffle has no pace and is unchanged.
- **The hero tracks of Act 6** (D-87, `config/heroMotion.ts`): the orbit of S17 (yaw 0 on 3124, -8 on 3182, 0 on 3240, +8 on 3298, 0 on 3356; `HERO.specularFrameBook2` 3240), the reading tilt 3360-3450, the raising to pitch +7 and yaw 3.5 with the riffle (3510-3570), held to 3816 and back to 0 on 3840.
- **The camera of S16-S21** (D-86, `config/camera.ts`, `HERO_STATES.links2`, `SHOT_KEYFRAMES.S16` to `S21`): S16 is S04's handover from the pile view; S17 a glide to the hero view; S18 one ease to the open view; a rest of 30 frames; the pull back to the block view over the riffle; one straight push of 240 frames to the QR view; one glide from 3810 to the pile view on 3960 (the state S22 starts from). Keys: S16 3120; S17 3180, 3300; S18 3360; S19 3480, 3510, 3570, 3630; S20 3810; S21 3870, 3900, 3960.
- **`src/shots/S16.tsx` to `S21.tsx`** with their cues (D-88).
- **The steady range of S20** (D-85): `MOTION.steady.ranges` has S20 (the camera's range was there since Patch 05); `setDownPoseAt` now multiplies the hand's sway by `steadyGain` (the carry starts on the last frame of the range; without it the book jumped from no sway to the full sway). Outside a steady range nothing changes, so MiniMe's carry is what it was.
- **The cropped screenshots** (D-82): `bookText.ts` names `screens/minilocker/01-attacklab-complete.png`, `02-session.png`, `03-fix-repo-complete.png`, `04-attacklab-running.png`; `scripts/crop-screens.mjs` cuts them from the raw captures; `content/books.md` says so. A test refuses a raw capture's name in the gallery.
- `tests/acts6.test.ts` (24 tests). Older assertions changed on purpose: `tests/acts3to4a.test.ts` (the hero offset is 0 on 3840 and 4000, not 3500), `tests/acts4.test.ts` x3 (two steady ranges; the audit's range is 0-3959; the cues off the beat are named), `tests/acts5.test.ts` x2 (the camera no longer ends on 3000; the audit's range), `tests/camera.test.ts` x3 (the regime after the last key is S22's R2/4; the audit's range and its name). Decisions D-82 to D-88, one paragraph in guide 05, the progress line of `docs/patches/INDEX.md`, the header of `config/ledger.ts`, this entry.

**PUBLIC API**
```
TurnEvent.pace?: { turnFrames, gapFrom, gapTo }                                 // src/config/ledger.ts
HERO.specularFrameBook2 = 3240; HERO.yaw / HERO.pitch: keys now run to 3840      // src/config/heroMotion.ts
HERO_STATES.links2 { M 6.52, panX 405, panY 520, focusCm 28, aperture 2.8 }      // the push of S19-S20 ends here (frame 3810)
SHOT_KEYFRAMES.S16 .. S21; the film's camera ends on frame 3960 with HERO_STATES.set
MOTION.steady.ranges: S13 and S20; setDownPoseAt follows steadyGain
BOOK_SCRIPT.minilocker { lift 3000 x1.3; open 3360; riffle 3510; turn 3690; page-back 3816; close 3846 x1.72; setDown 3840 x1.385 }
```

**Decisions and conventions later patches must follow**
- The film's camera ends on frame 3960 with the pile view (M 4.63, focus 40, f/2.8, ease `signature`, R3), the state S22 starts from; both books beside the pile are in that window (MiniLocker at plate x 240-298, MiniMe at 305-363). Patch 19 owns the keys from 3960 and the shot table's R2/4 regime.
- The only cues off the beat are `book-set` on 2938 and 3898, `riffle` on 3816 and `cover-close` on 3846 (D-88); Patch 21 must not lead `book-set` again and decides the level of the quiet `riffle` of 3816.
- MiniLocker is `beside` from 3840 and its cover is still open for the first 44 frames of the carry (`Pile` draws its pages while the cover is open, wherever the ledger has the book). If Patch 19 changes the ledger rows of 3840, `checkScripts` stops it.
- The screenshots of the gallery are the cropped files. Never put a raw capture's name in `bookText.ts`.

**Not done, on purpose**
- **Nothing was rendered**: no still, no 60 fps look, no `qr:check`, no phone scan (no browser or GPU on the build machine; `npm run plate:verify` also needs one and was not run). Everything below is by number.
- **The four MiniLocker screenshots are not in the repository** (`public/screens/minilocker/` is empty, as Patch 09 said). Until you copy the five captures of `minilocker-film/public/deck/` there and run `npm run screens`, the gallery spread shows empty mounted frames. The crop box is the one of MiniMe's 1920 x 1080 captures and was NOT measured on these files: look at each crop for a left-over strip of tab bar, the address, the task bar or a masked key field.
- The film page is a still and stays one (as Patch 16). The camera does not aim at single screenshots in S19 (one straight push, as S11-S13).
- `ObjectDefocus` is still not mounted; Patch 22's decision on motion blur covers the short riffle too (no blur on it now).

**Known issues**
- **The spread drifts up the frame.** The push ends with the window at panY 520 so that the closing glide stays under 10 cm/s (D-86): the spread is centred at 3570 (y 291-787) and sits at y 112-669 on 3810 (about 150 px above the middle). If it looks high, raise the glide's length instead (start it before 3810) and watch the QR size, or accept a pan nearer 497 with the glide labelled by a longer S22.
- **The QR size is smaller at the start of the hold** (M 6.25 on 3726, 6.52 on 3816): 3.25 to 3.38 px a module, over the 3.0 the simulated decode needs; a phone scan is the real test (D-73).
- **The carry starts while the page-back and the board are still moving** (3840-3852 the chunk lands, 3846-3884 the board swings): it is the price of the QR hold (D-84). If the overlap reads as hurried, the levers are `setDown.start` (it is the ledger's row, 3840) and the length of the close (speed 1.72), not the QR frames.
- The title spread is on screen 3394 to 3522; the gallery 3566 to 3708 (142 frames); the film page and the links page 3708 to 3834 (126 frames): all over the 120 of guide 07. Whether the captions read at 100 percent at M 5.8 to 6.2 is for your eyes.
- Frame 3830 is 5.1 degrees off square (the raising goes back from 3816); `tests/acts6.test.ts` allows 6 inside the `qr:check` window and 4 for the 90-frame hold (102 frames, 3726-3827).
- The first frame of Act 6 needs MiniLocker's 7 pages painted and frees MiniMe's: the render holds for it (`useActPages`), a few seconds with a GPU.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 444 of 444 (420 before; 24 added in `tests/acts6.test.ts`: the keys and their owners, the views, the audit, the push, the ledger rows, the lift, the open on the title spread, the short riffle and its stacks, the film turn and the page-back, the close, the set-down, the carry's hand-over, the hero tracks, the pose never moving 1.2 cm or turning 0.6 degrees in a frame, the steady range, the three readable spreads, the spread's margins, the QR hold, the size of a module and a simulated decode, the cropped screenshots, the pages of Act 6, the cues, the dust, the shot files). `npm run motion` (frames 0-3959, S00-S21): STILL 1 (the documented opening hold), FAST, DEEP, EDGE, POP and LATE 0, peak sideways speed 36.7 cm/s (S01), peak change of M 1.477 x per second (S04), `shot registry: VALID`. `npm run motion -- --from=3000 --to=3959`: no findings, peak sideways speed 9.5 cm/s (R3 limit 10), peak change of M 1.446 x per second, largest jump 0.96 percent, largest M 6.520.
Measured through the film's camera (in the tests, without the operator): the QR hold is 102 frames (3726 to 3827; the page is 0.4 to 0.5 degrees off square, the pose identical from 3732 to 3815, roll exactly 0); the codes are 33 modules at 4.6 cm on paper and 3.25 to 3.38 px a module on 3732-3830; the touch is at 7.84 cm/s (limit 8), the cover is done 16 frames before it; the stacks never change by 8 sheets in a frame during the riffle.

**To run on your machine**
`npm run plate:verify`, `npm test`, `npm run motion`. Copy the five MiniLocker captures into `public/screens/minilocker/`, `npm run screens`, look at the four crops. Then `npm run stills -- --frames 3200,3600,3780` (the spec's three: the hero, the gallery, the film spread), plus `3240` (the foil flare), `3410` (the title spread), `3530` (the riffle), `3860` (the page-back and the board), `3900` (the touch) with `--scale 1`; `npm run qr:check -- --book=minilocker --frames=3730-3830 --every=20` (the book defaults to mini-me, so `--book=minilocker` is needed; add `--clean` if it fails, to tell grain from size); then play 3000-3960 in the Studio and step 3816-3912 a frame at a time.

---

## Patch 19 - Shots S22-S23: truck right, chair wipe, riser reveal, labels  (2026-11-16; not rendered, see "Not done")

Owner: reel team.

**What it adds**
- **The camera of S22-S23** (D-89, D-91; `src/config/camera.ts`, `VIEW_TURN`, `VIEW_RISER_IN`, `VIEW_RISER`, `SHOT_KEYFRAMES.S22` and `.S23`, `HERO_STATES.turn`, `.riserIn`, `.riser`). S22 pulls back and trucks right from the pile view on 3960 (M 4.63, window at plate px 423) to M 2.46 and plate px 700 on 4170, a glide of 60 frames in, a straight run and 60 out, focus 40 to 90. The camera comes to rest there, inside the wipe's full cover, then a second glide (60 in, 90 straight, 60 out) settles it beside the riser on 4380 (M 3.76, plate px 948, focus 50). S23 is one straight push of 5.9 percent to M 3.98 and f/4 on 4800 (window 958); the closing key is `linear` so S24's push can carry on. Keys: S22 4020, 4110, 4170, 4230, 4320; S23 4380, 4800. S21's closing key on 3960 now starts S22 (an ease in, "R2/4").
- **The chair wipe** (D-90; `src/config/chairWipe.ts`, `src/fx/ChairWipe.tsx`, the overlay of `S22.tsx`). A band of dark leather as tall as the frame, soft-edged (330 px each side), travelling right to left, on the picture from 4050 to 4290 and covering every column of the frame from 4134 to 4206: the ledger's swap is 4140-4199 and the three books arrive on 4200, so each has 6 frames of margin. The ledger is not changed.
- **The labels** (D-92, D-93; `src/config/labels.ts`, `src/fx/labelLayout.ts`, `src/fx/Labels.tsx`, the overlay of `S23.tsx`). A hairline leader (0.75 px), a 5 px dot, `Vol. I` and the name in CMU Serif Italic 26 px, `2026 - coming soon` in CMU Typewriter 18 px, ink on a `#F5F0E6` chip at 88 percent. One per book in the site's order on 4380, 4440, 4500 and 4560, each with a soft highlight sweep over its book (54 frames, alpha 0.2 at most), fading out over 4740-4800. All words come from `getRiserLabel`.
- **Cues**: `chair-pass` on 4140 (S22), `label-tick` on each label's frame (S23), as guide 08's sheet.
- `tests/acts7.test.ts` (17 tests). Older assertions changed on purpose: `tests/acts4.test.ts`, `acts5.test.ts`, `acts6.test.ts` (the audit's range is now 0-4799; S21's key on 3960 may be "R2/4"; the film's camera no longer ends on 3960), `tests/camera.test.ts` x2 (the regime after the last key is S24's R4; the audit's range and name), `tests/film.test.ts` (a title). Decisions D-89 to D-93, one paragraph in guide 05, the progress line of `docs/patches/INDEX.md`, this entry.

**PUBLIC API**
```
VIEW_TURN { M 2.46, panX 700, panY 535, focusCm 90, aperture 2.8 }              // frame 4170, under the wipe
VIEW_RISER_IN { M 3.76, panX 948, panY 520, focusCm 50, aperture 2.8 }          // frame 4380
VIEW_RISER { M 3.98, panX 958, panY 520, focusCm 50, aperture 4 }               // frame 4800, the state S24 starts from
HERO_STATES.turn / .riserIn / .riser; SHOT_KEYFRAMES.S22 / .S23                 // src/config/camera.ts
CHAIR_WIPE { enter 4050, exit 4290, centre 4170, coverFrom 4134, coverTo 4206, feather 330, ... }
chairBandAt(frame), chairAlpha(frame, x), chairCover(frame, step), chairColour(frame, x), chairSeams(frame)   // src/config/chairWipe.ts
LABELS { first 4380, gap 60, leaderPx 0.75, dotPx 5, titlePx 26, subPx 18, ... }; labelFrame(id); labelText(id); LABEL_PLACE   // src/config/labels.ts
labelsAt(frame): LabelFrame[]; bookPlateRects()                                 // src/fx/labelLayout.ts
```

**Decisions and conventions later patches must follow**
- The film's camera ends on frame 4800 with `VIEW_RISER` (M 3.98, focus 50, f/4, ease `linear`, R4), a state reached at speed (the end of a straight push). Patch 20's S24 starts from it ("push 3 percent", M 3.98 to 4.09); the audit refuses a stop of over 60 frames and a move under 48. The audit's default range is now 0-4799.
- The labels fade out over 4740-4800 (`LABELS.fadeOutFrom`, `fadeOutTo`); the overlay is only drawn while S23 is active. If S24 keeps them, the shot that owns the overlay changes, not the labels.
- The riser stands at plate px 898-1048; at the end of S23 the books are on screen from y 222 to 650 and the window is 243 px short of the lit shelf. Patch 20's dimming works on this picture.
- A shot's overlay that needs the camera must not import it from `config/`: the shot files are loaded before the camera path is (the labels' numbers are in `config/labels.ts` and the layout in `fx/labelLayout.ts` for this reason).

**Not done, on purpose**
- **Nothing was rendered**: no still, no 60 fps look (no browser or GPU on the build machine; `npm run plate:verify` was not run). The spec's stills every 10 frames from 4120 to 4220 are yours; what is proved by number is that every column of the frame has alpha 1 on every frame 4134-4206 and that the places the pile and the two books leave are covered or off the frame on every frame after.
- No S24 (the ending, the dimming, the wordmark): Patch 20.
- The sweep is a 2D lift over each cover, not light on the 3D book; `ObjectDefocus` is still not mounted (the books are sharp at f/4 as the table asks).

**Known issues**
- **The look of the wipe is a guess** (D-90): the leather's colour (`CHAIR_WIPE.body`, `.rim`), the width of the soft edge (330 px), the speed (5 px a frame in the middle, about 55 at the ends) and the seams are tuned by number only. If it reads as a black dip, raise `sheen` or `seamOpacity`; if it is too fast, widen `enter`/`exit` (the cover must stay 4134-4206).
- While the wipe enters, the plate's own chair (plate x 740-872, on the right of the frame) is still visible under the band: two chairs for about 40 frames. The band is much larger and softer, so it should read as the same chair coming to the lens; look at 4070-4130.
- The chair is not out of the frame at the end: in S23 it is the dark mass on the left (the window shows plate x from about 730), as D-26 says. The labels of Vol. I and III stand on it.
- D-92 (30 or 60 frames between labels) and the "three labels at f4580" of guide 01 are for you.
- The first frame of S22 is S21's last key: the camera comes to rest on 3960 for one frame (S21's ease-out meets S22's ease-in), as at every earlier shot boundary.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 461 of 461 (444 before; 17 added in `tests/acts7.test.ts`: the keys and their owners, the views and M's single dip, the audit, the margin, the chair passed, the wipe's cover on 4134-4206 and the swap's two frames, the soft edge and the slow middle, the vanished places, the leather's colour, the words of the labels, their frames and their order, no chip over a book and 40 px inside the frame on every frame, the measured text widths, the sweeps, the cues, the overlays and the determinism rules, the ledger). `npm run motion` (frames 0-4799, S00-S23): STILL 1 (the documented opening hold), FAST, DEEP, EDGE, POP and LATE 0, peak sideways speed 36.7 cm/s (S01), peak change of M 1.477 x per second (S04), `shot registry: VALID`. `npm run motion -- --from=3960 --to=4799`: no findings at all, peak sideways speed 35.9 cm/s (R2/4 limit 40), peak change of M 1.422 x per second, largest jump 1.08 percent, largest M 4.630.
Measured through the film's camera (in the tests): the nearest a chip comes to the frame's edge from its own frame is over 90 px, no chip meets any cover and no leader crosses another book on any of the 480 frames of S23; the window never leaves the 40 px margin on any frame of S22-S23.

**To run on your machine**
`npm run plate:verify`, `npm test`, `npm run motion`. Then `npm run stills -- --frames 4050,4080,4110,4120,4130,4140,4150,4160,4170,4180,4190,4200,4210,4220,4250,4290` (the wipe: nothing but leather on 4134-4206, no riser and no pile on any frame before it), `npm run stills -- --frames 4320,4380,4440,4500,4580,4790 --scale 1` (the labels: read the text at 100 percent, look at the sweeps on 4395, 4455, 4515, 4575), then play 3960-4800 in the Studio and step 4120-4220 a frame at a time.

---

## Patch 20 - Shots S24-S25: dim, wordmark, tagline, fade; gate G3  (2026-11-17; not rendered, see "Not done")

Owner: reel team.

**What it adds**
- **The dim** (D-94; `src/config/dim.ts`, `src/fx/Dim.tsx`, `src/light/Rig.tsx`, `ReelFilm`'s new `dim` switch). From 4800, over 120 frames (a smoothstep), the room goes down 1.5 stops. The photograph is unlit, so its exposure is one warm-black layer over the canvas (alpha 0.377 at the end), drawn above the canvas and below the shots' overlays, so the wordmark is not dimmed. The lamp falls to 0.2 of its light and warms to `#E8A05A`; the LED strip and the kicker rise to 2x, which is what keeps the books softly lit. Before 4800 every gain is exactly 1 and the alpha exactly 0 (a test holds it), so nothing earlier changes by a pixel; `plate:verify` is untouched.
- **The wordmark** (D-95; `src/config/wordmark.ts`, `src/fx/Wordmark.tsx`). The name from `getCompany()` split at its x ("Ne", x, "t Inc."): the letters in CMU Serif Bold placed by their measured advances (`ADVANCE_BOLD`, read from `public/fonts/cmu-serif-700-roman.woff2`; no kerning exists between this name's letters), the x the path of `public/site/brand/glyph-x.json`, untouched, its contour stroked on from 4860 (the x is an outline, so "stroked on" is the contour drawn, then filled from 4920, the stroke going as the fill arrives), the letters rising left to right 4950-5012, the tagline on 5040 and the address (`wearenext.tech`) on 5100, both from the data. The x is the site's dark-scheme crimson `#FF4660`. The card stands under the books on a soft warm-black scrim.
- **The end** (D-97; `src/fx/FadeOut.tsx`, `src/shots/S25.tsx`). S25 draws the finished card for the 90-frame hold (5280-5369), then black over everything the shot draws, 5370-5399, the last frame black.
- **The camera of S24-S25** (D-96; `src/config/camera.ts`, `VIEW_MARK`, `VIEW_END`, `HERO_STATES.mark`, `.end`, `SHOT_KEYFRAMES.S24`, `.S25`). One straight move from the riser view on 4800: the table's push of 3 percent to M 4.09 and f/2.8 on 5280, the same line on to M 4.12 on 5400 with the lens still, the window sliding 22 plate px right and down. Keys: S24 5280, S25 5400 (the frame after the film, so `npm run motion` covers frames 0-5399).
- **Cues** from guide 08: `lamp-swell` 4800, `wordmark-tone` 4860 (S24), `room-tone-fade` 5340, the last second (S25).
- `tests/acts8.test.ts` (16 tests). Older assertions changed on purpose: the range `0-4799` became `0-5399` in `tests/acts4.test.ts`, `acts5`, `acts6`, `acts7` and `camera.test.ts`; `acts7.test.ts` (the film's camera no longer ends on 4800; S24 now has an overlay); `film.test.ts` (the camera runs to the last frame). Decisions D-94 to D-97, one paragraph in guide 05, the progress line of `docs/patches/INDEX.md`, this entry.

**PUBLIC API**
```
DIM { from 4800, frames 120, stops -1.5, key { endGain 0.2, warmColour }, strips { endGain 2 }, bookKeyShare 0.5 }
dimAt(frame): { progress, stops, exposure, overlayAlpha, keyGain, keyWarmth, stripGain }; dimProgress(frame); keyColourAt(frame, base); dimRgb(); bookStops(frame)   // src/config/dim.ts
WORDMARK { stroke 4860/60, fill 4920/30, letters 4950 gap 4 x30, tagline 5040/45, address 5100/45, sizePx 168, baselineY 820, ... }; END { fadeFrom 5370, fadeTo 5399 }
wordmarkParts(name), wordmarkLayout(name), wordmarkAt(frame), xInkBox(), fadeAlpha(frame), cardText(), advanceOf(ch), CARD_COMPLETE 5145   // src/config/wordmark.ts
VIEW_MARK { M 4.09, panX 975.6, panY 537.6, focusCm 50, aperture 2.8 }   // frame 5280;  VIEW_END (frame 5400: M 4.1185, panX 980, panY 542)
ReelFilm props: dim (default true)
```

**Decisions and conventions later patches must follow**
- The film's camera ends on frame 5400 and the audit's default range is 0-5399. The only documented exception is still the opening STILL.
- The grain and the vignette are above the fade (D-97): the last frame is black with grain on it. Patch 22 decides whether the grain fades with the picture.
- Patch 21 (audio): the three new cues are on beats; the swell runs 4800-5000 and the room tone fades over 5340-5399 (guide 08).
- Patch 22 (finishing): the dim is the room's exposure and must stay a layer of its own below the overlay; bloom, halation and the colour grade go above it. The soft clip on the lamp is moot in S24 (the lamp is out of frame).
- Every word on the card is the data's. If the site's name changes, the wordmark follows it (it needs an x; the test says so).

**Not done, on purpose**
- **Nothing was rendered**, so **gate G3 is open**: playing the whole film start to finish and deciding whether the ending feels earned is yours. No still, no 60 fps look (no browser or GPU on the build machine; `npm run plate:verify` was not run). The one picture made was a static mock of the card on the dimmed plate (the real plate window of frame 5280, the font outlines at the config's positions, the books not drawn): the x sits in line between the e and the t and the card is readable.
- No audio and no finishing (the spec's "Do not").
- The riser's books are lit by the lights in 3D but nothing measured how bright a book ends: `bookStops` says -1.4 stops by an assumed half of its light from the lamp.

**Known issues**
- **The look of the dim is by number only** (D-94): the lamp's fall (0.2), its warm colour, the strips' rise (2x) and the 0.377 layer are to be tuned by looking at 4800, 4860, 4920 and 5280. If the books read too dark, raise `DIM.strips.endGain`; if the lamp's warmth is not seen, `DIM.key.warmColour`. A book dips about 0.1 stop under the room mid-dim before the strips win it back.
- **The books' reflections still show the lamp's spot at full strength** (`LIGHTS.probe.lampSpotNits` is not faded): it is small and under the dim, but the foil's sparkle of the lamp does not fall with the lamp.
- **The speed of the zoom drops at 4800** (S23's push is 0.8 percent a second, S24's 0.34): the table's two numbers, with the dim starting on the same frame. If it shows, S23's closing key is the lever, not this patch.
- **The card sits over a changing picture** at the start (the plate moves under it for 600 frames) and is a 2D layer, so it does not defocus with the lens. The books' bottom edge is at y 650 on 4800 and 570 on 5399; the capitals start at y 706.
- **The x's colour** (`#FF4660`) is a choice (D-95): `#C0102C` is the covers' crimson and is under 3:1 here.

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 477 of 477 (461 before; 16 added in `tests/acts8.test.ts`: the keys and their owners, the views, no corner in the speed at 5280, the audit for 4800-5399 with no exception, the dim's exact nothing before 4800 and its -1.5 stops after, its smoothness, the lamp and the strips and the books' exposure, the words being the data's and none typed in a file, the x being the site's path and the letters' measured advances, the timing of the card, the card clear of every book on every frame, the contrast of the letters (7:1), the x (3:1), the tagline and the address against the brightest 5 percent of the real plate under each, the fade and the hold, the overlays and the determinism rules, the cues, the layer order). `npm run motion` (frames 0-5399, S00-S25, the whole film, 0:00.00-1:30.00): STILL 1 (the documented opening hold), FAST, DEEP, EDGE, POP and LATE 0, peak sideways speed 36.7 cm/s (S01), peak change of M 1.477 x per second (S04), largest M 6.520, `shot registry: VALID`, `MOTION AUDIT: PASSED (1 documented exception)`. `npm run motion -- --from=4800 --to=5399 --all` is clean (the test runs it with `exceptions: []`).

**To run on your machine**
`npm run plate:verify`, `npm test`, `npm run motion`. Then `npm run stills -- --frames 4800,4830,4860,4890,4920,4950,4980,5010,5040,5100,5160,5280,5340,5370,5385,5399 --scale 1` (the dim, the x being stroked on, the letters rising, the card, the fade: read the tagline and the address at 100 percent, look for a book that is too dark or an x that touches the t), `npm run sheets -- --every=60 --render` for the full-film contact sheet the spec asks for, then **gate G3: play the whole film in the Studio, start to finish**, and step 4800-5000 a frame at a time. Answer D-94 (the dim's look), D-95 (the x's colour) and D-97 (grain on the last frame).


## Patch 20a - Camera lock-off for the book scenes  (2026-11-17; not rendered, see "Not done")

**What changed**
- `src/camera/operator.ts`: a lock on top of the operator model. `LOCKED_RANGES` (MiniMe: frames 1140-2879, fading out over the 120 frames before 1140 and back in over the 60 frames after 2879; MiniLocker: 3120-3839, 60 frames each way) and `lockGain(frame)`, a smoothstep from 1 to 0 and back. `operatorAt` is now `operatorFreeAt` (the old function, unchanged: breathing, walk, tremor, lean-in, reach) times that gain. Nothing else in the camera changed: the keyframes of `config/camera.ts` are as they were.
- Why: at M 6 and above one cm of camera is about 130 screen px. Breathing swung the picture 30 px up and down through every reading shot (the two QR holds were already steady), and the reach of S04 was still ringing out and the lean easing back for the first 40 frames of the cover hero (up to 106 px, with a drop of 5 px a frame at about 1110), which read as the camera angle wandering. Measured with the operator on and off over each shot, screen px at 1920 wide: S05 106 -> 52 (the tail of the fade, falling smoothly) with its largest frame-to-frame step 6.1 -> 2.0 px; S06-S14 and S17-S20 30 -> 0.
- `OPERATOR_EVENT_FRAMES` has the new blend frames (1020, 1140, 2880, 2940, 3060, 3120, 3840, 3900), all on beats.
- `tests/camera.test.ts`: the tremor and reach tests read `operatorFreeAt` (they test the layers, not the lock); one new test for the lock (gain 1 outside and 0 inside, blends monotonic, nothing added inside in any regime, the walk and the S02 lean untouched, the hero hand-over step under 0.035 cm a frame).

**Not done, on purpose**
- **Nothing was rendered.** The change was measured with `cameraAt` and the audit, not looked at.
- The authored moves in the book shots are as they were: the 48 px slide down the photo in S05 (the re-centring on the held book), the 20 px slide left in S06 (to the open book's middle), the pull back of S10 (M 6.52 to 5.8) and the 4 percent pushes of S11-S13. The book's own motion is as it was too: the +-8 degree yaw orbit of S05, the reading pitch (-10 degrees from 1560, +7 from 2040) and the hand's sway (0.4 degrees at most, `MOTION.sway`).

**Checks run**
`npx tsc --noEmit` 0 errors. `npm test` 478 of 478 (477 before, one added). `npm run motion`: `MOTION AUDIT: PASSED (1 documented exception)`, the numbers the same as before (peak sideways speed 36.7 cm/s, peak change of M 1.477 x per second).


## Patch 20b - The render no longer hangs on the pages and the covers  (2026-11-17)

**What was wrong.** `useActPages` and `useArtwork` (the cover painting) took their `delayRender` while rendering and kept the handle in a `useRef`. The 3D canvas goes through a Suspense wait first, so React throws the first render of the set away before it commits, and the retry starts with a fresh ref and takes a second `delayRender`. The effect only ever let go of one of them. The other was held until its timeout, with the log showing both "Painting the pages of act 4 ... cleared after 2330ms" and, 238 seconds later, "Painting the pages of act 4 ... not cleared after 238000ms". Every frame of Acts 3 to 6 (the book frames) could hit it; `npm run stills`, `npx remotion still` and the Studio's render all did, and Acts 0 to 2 never did because nothing there waits.

**What changed**
- `src/lib/renderHold.ts` (new): the holds as named slots outside React. `hold(key, label, timeout?)` does nothing when the key is already held, `release(key)` does nothing when it is not. `createHolds(delay, resume)` is the pure part, `holds` is the one on Remotion's `delayRender` and `continueRender`.
- `src/scene/useActPages.ts` and `src/book/CoverSlots.tsx`: use `holds` (slots `act-pages` and `cover:<id>`). "Painted" is also kept outside React (`paintedKey`, `PAINTED`) and set before the release, so a render between the release and the state update cannot take a new hold.
- Tests: `tests/renderHold.test.ts` (4 new: one delayRender however often it is asked, a thrown-away render leaves nothing held, release of a free key is a no-op, independent keys), and the Patch 15 source test now looks for `holds.hold` and `holds.release` and for no ref holding a handle.

**Checked**
`npx tsc --noEmit` 0 errors. `npm test` 482 of 482. `npm run motion` PASSED, same numbers. Frame 2069 of `ReelFilm` rendered end to end here in software GL in 22 seconds (it hung for minutes before this patch), with every wait cleared in about 3 seconds.

**Not done.** The soft, noisy look of the book pages in the Studio frame of S11 is not fixed by this and has not been found yet. The pages painted flat (DevPages) are clean, so it comes from the 3D stage; my software-GL render showed the pages as plain grey, which is not what the Studio showed, so it says nothing about the noise. Needs the stills from a real GPU.


## Library patch 10 - The books, written in full  (2026-12-27)

**What changed**
- The five books are written as books: title page, contents, numbered chapters with figures and tables, running feet and a closing page. The text is in `library/assets/data/content/<slug>.js`; `library/assets/js/books/flow.js` measures it and sets it into pages. ToolForge now has a full book.
- The reader has a **Contents** button, and the lines on the contents page jump to their chapter.
- The product name is written `MiniMe` everywhere.
- The team data lists two people. Their names, the founders count and the contact address are updated in the library and in `src/data/site-snapshot.json`. Covers and PDFs are rebuilt.
- `scripts/library/pdf.mjs` prints every book on the shelf, including the ones defined only in `assets/data/content/`.
- The MiniMe book leaves out pricing, revenue targets and funding.

**Before you sync.** `npm run sync` and `npm run lib:sync` copy the website's data over these files. Update the website first, or the old names come back.

**Checked**
`npm run typecheck` 0 errors. `npm test` 482 of 482. Every page of the five books was laid out and printed; the reader was tried at desktop and phone width.

**Not checked.** Safari, Firefox, a real phone and a graphics card. The film was not re-rendered with two authors.


## Library patch 11 - A row of books, a pile, and two films  (2026-12-28)

**What changed**
- The library page is now a row of closed books that moves along by itself. Pointing at a book brings it out a little. Picking one flies it to the middle and opens it, and the other books go to a pile at the side, where any of them can be picked in turn. The cross at the top right shuts the book and sends them all back to the row. The shelf is gone.
- The reader has no button bar. Pages turn on a click, a swipe or the arrow keys, the contents lines still jump to their chapters, and the round button at the bottom right downloads the PDF. Pages no longer turn by themselves.
- Pages that face the reader are drawn without 3D layers, to stop them looking soft for a moment after a turn.
- The ToolForge and SPHEREx books have their films. They are listed in those books' own files, so a sync does not remove them.
- New files of note: `library/assets/js/books/library.js` (rewritten).

**Run after applying:** `npm run lib:pdf`, so the two PDFs get their film pages.

**Checked**
The row, hover, opening, swapping, closing, keyboard, direct links, resizing and a 390 px phone screen, in Chromium.

**Not checked.** The softness after a turn did not show in the test browser, so that fix needs a look on a real screen. Safari, Firefox, a real phone, and playing either film (the player loads; the video itself could not be opened here).

## Library patch 12 - A bigger row, and books that are drawn out of it  (2026-12-28)

**What changed**
- The row uses the width of the page. The five books stand side by side with a gap between them, where before they overlapped. They are larger on a wide screen; on one about 1400 pixels wide they are slightly smaller, as they no longer share space.
- Pointing at a book draws it forward and turns it towards you, and its neighbours move aside to make room. Nothing jumps in front of anything else.
- A spine seen almost edge on no longer shows its title, which came out as a line of broken marks.
- Only `library/assets/js/books/library.js` changes. The open book is as it was.

**Run after applying:** nothing. Refresh the page.

**Checked**
Spacing and hover at 1856 x 983, 1400 x 900 and 1366 x 650, the row over several turns, a 390 px screen, and opening, swapping and closing, in Chromium.

**Not checked.** Safari, Firefox and a real phone.


## Library patch 13 - A solid row, a larger open book, no lost clicks

**What changed**
- A book going from one end of the row to the other no longer fades. It slides off one edge while it comes in from the other, so its spine and page edges stay on.
- The open book fills the height of the screen, and its bookmark is shorter.
- Clicks during a page turn are kept: the turn speeds up and the next one follows. A single turn is 0.7 s, was 0.9 s.

**Run after applying:** nothing. Refresh the page.

**Not checked.** Safari, Firefox and a real phone.
