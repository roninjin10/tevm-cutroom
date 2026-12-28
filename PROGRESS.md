# Cutroom progress · 0.1.0 development candidate

**Unreleased.** Implementation and builder-run verification are complete for the local Last Seat fixture. No external deployment, publication, independent onboarding, independent upgrade review, release or post-release verification took place. All development and execution used the isolated Cloudflare project. `jj status` reported no Jujutsu repository in this workspace, so no repository status, diff, commit or push is claimed. No Git CLI fallback was used.

## What is present

- The original smoke test, Solidity source and checked artifact, a two-client executable scenario and stateful same-block transaction execution.
- Original pixel-art monitors, four sender lanes, named editable cuts, nonce and block editing, linked or separate scrub controls, keyboard and touch editing, undo, cancellation and recovery.
- Receipt, call, raw logs, per-opcode gas and state inspection. Aligned storage divergence, annotated Markdown, versioned project JSON and preview-only replay URLs.
- [Illustrated walkthrough](README.md), [architecture and recovery model](docs/architecture.md), [changelog](CHANGELOG.md) and [migration input](test/fixtures/old.json).

## Executed candidate checks

Cloudflare Linux x64, 2 available CPUs reported by `nproc`, Node v24.22.2, npm 11.19.1, Playwright 1.64.1 and headless Chromium 156.0.8078.4. Browser traffic used a temporary loopback HTTP server. Timings below are single observations from the clean-install run after code formatting and documentation, with no artificial throttling. They are not latency guarantees.

```sh
npm ci --ignore-scripts --no-fund --no-audit
npm run compile
npm run verify
cp -R dist node_modules/cutroom-first-build
npm run build
diff -qr node_modules/cutroom-first-build dist
node scripts/preview.mjs
npm audit
```

`npm run verify` ran `npm test && npm run build && node test/browser.mjs`. The tests first ran `node scripts/compile.mjs --check` and then `node --test test/*.test.mjs`. The comparison used a disposable copy of generated output inside the isolated install. Two consecutive builds of that install produced identical bytes. Cross-platform reproducibility has not been measured.

| Check | Observed result |
| --- | --- |
| Install | 213 packages in 9 s. No lifecycle scripts. |
| Compiler and Node | Runtime and ABI matched. All 11 tests passed in 4.91 s, including the original smoke test. |
| Sale, both orders | One Sold event and one Taken revert per cut. Ada won A and Ben won B. Slot 0 first differed at frame 01. |
| Gas | 44,938 on sale, 23,558 on rejection. Each trace plus intrinsic cost matched its gas used. Only the sale included a 20,000-gas SSTORE. |
| Browser cold | 1,007 ms from page navigation in a fresh context until the test observed the ready desk. Includes load, worker startup, two clients, four transactions and rendering. Browser process startup excluded. |
| Browser warm | 165 ms from issuing Swap order to ready with a loaded worker and fresh clients. |
| Largest active sample | 2 reference purchases and 16 alternate purchases with every editable boundary split, 17 blocks total. 185 ms in Node and 291 ms in Chromium from import confirmation to ready. File selection and parsing preceded that interval. |
| Browser journey | Passed with no reported page errors or external page requests. Desktop 1440 × 900 and touch emulation 390 × 844 with reduced motion. |
| Visual inspection | Reviewed desk and phone PNGs and the storage comparison. Layout probe reported document dimensions 1366 × 844, 390 × 1127 and 1024 × 757 at widths 1366, 390 and 1024. The phone view scrolls vertically. |
| Build size | 2,016,135 bytes of static output, including a 1,858,559-byte VM worker. Source and walkthrough files occupied under 1 MiB excluding dependencies and output. |
| Audit | `npm audit` reported zero known vulnerabilities in the resolved tree. Install warned about deprecated `@types/minimatch` and `@effect/schema`. No independent security review. |

The desktop journey selected the failing Ada purchase, decoded Taken, inspected missing logs and the successful Sold event, filtered gas costs and followed the storage difference. It restored the original order then dragged Ben first, exercised undo, redo, keyboard movement, block splitting, nonce rejection, repair, cloning, annotation and actual downloads. It checked repeat visits and replay in a clean context, a project round trip, invalid files, empty data, reset, playback, cancellation and retry. It covered expanded scrubbing, maximum workload, v1 upgrade and retained bytes, broken saved data, scoped cleanup and a stale tab conflict. The phone journey used touch to reorder twice, inspect the failed call, open replay sharing and step both monitors. It also checked recovery from a malformed fragment. The Node suite independently compared full frame sequences after serialization.

## Earlier failures and changes

These are retained as failure evidence. The commands above exercised the corrected versions.

1. The first integration run could not resolve an owner because Tevm’s string representation used checksum case. Compare normalized addresses against the padded observed word.
2. The first browser bundle lacked `events` and `buffer`. Pinned browser shims now supply dependencies. A development esbuild peer mismatch was resolved by pinning 0.28.2.
3. An early `npm audit --omit=dev` reported three moderate findings involving glob, minimatch and the Tevm TypeScript plugin. A probe for glob 13.0.8 returned ETARGET. The final tree pins glob 15.0.17 and minimatch 11.0.28. Runtime and compilation checks pass with those overrides. The TypeScript plugin itself is outside the product workflow and has not been exercised separately.
4. The first browser test found two valid divergence controls. The journey now names the inspector control. A subsequent test clicked a disabled End button after undo had already restored the end frame. It now verifies that end state.
5. A malformed-fragment test issued a redundant reload while the application was already reloading. Chromium aborted the second navigation. The test now waits for the visible recovery message and checks preserved storage.
6. An intermediate ruler label contained a literal escape in an expression. Both the syntax check and bundler rejected it. Corrected the expression and formatted the source.
7. A two-tab check attempted to add a page to Playwright’s single-page convenience context. The harness now owns explicit browser contexts and tests two pages sharing the same origin.

## Open issues and next work

- Independent pre-release onboarding and v1 upgrade checks on this exact candidate remain outstanding. A separate reviewer should use a clean profile, reproduce both outcomes from the walkthrough, import the v1 fixture, export and reopen it, and verify the retained original. Repeat onboarding and upgrade checks against any later released build. Keep the release designation open until those checks are recorded.
- Only the fixed synthetic contract, two buyers and slot zero are supported. The trace decomposition assumes no nested calls or refunds. There are no signatures, chain inclusion guarantees or production settlement. Waveform height is stylized. Use the Gas table for exact costs.
- Chromium automation and visual review cover the principal interactions. Physical mobile devices, screen-reader navigation, Firefox, WebKit and operating-system clipboard permissions still need independent testing. Tests open generated links programmatically. They do not deliver messages.
- Browser storage is per profile and origin. The stale-write check does not provide transactional concurrency. Long replay fragments can be clipped by other applications. Export JSON before changing machines or builds. The 24 KiB import limit and 15-second worker timeout bound input and active execution. Explicit cancellation was tested. A forced 15-second timeout was not timed.
- Review worker transfer size and the two dependency deprecation warnings before release. Re-run the registry audit and clean verification after any pin change. Preserve the smoke test and keep the original Tevm, EthereumJS and viem pins together.
