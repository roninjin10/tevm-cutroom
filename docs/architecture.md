# Cutroom architecture

## Boundaries

The main thread owns the editor and the project. The Web Worker owns execution. The main bundle imports no VM implementation. A loopback HTTP server serves static files only. Browser CSP restricts the app to same-origin assets and workers and disables network connections from the page. There is no runtime analytics or remote persistence.

| Module | Responsibility |
| --- | --- |
| `src/project.mjs` | Fixed scenario, order, sender and nonce checks, project upgrade, fragment codec |
| `src/main.mjs` | Session state, bounded undo, save and recovery, input handling, worker lifecycle |
| `src/view.mjs` and `src/art.mjs` | Render monitors, original sprite scenery and heads, tracks, inspector and keyboard-accessible controls |
| `src/worker.mjs` | Validate B and execute independent cuts, return a structured clone of observations |
| `src/engine.mjs` | Tevm genesis, transaction construction, block builder, traces, receipts, logs, storage and account reads |
| `src/record.mjs` | Export a human-readable comparison with a separate analyst note and per-cut JSON evidence |
| `scripts/build.mjs` | esbuild browser bundles, local fonts, icons and license notices |
| `scripts/compile.mjs` | Solidity 0.8.30, Shanghai target, optimizer on with 200 runs, deployed code and ABI |

## Inputs and assumptions

The fixed fixture `last-seat-v1` contains no signatures, deploy transaction or external state. Each cut calls `createMemoryClient()`, waits for readiness, then uses `tevmSetAccount` for the buyers and preinstalled deployed code. The contract has no constructor state. All input integers that reach the EVM are BigInt. Small bounded editor indices and nonces are represented by exact integers. Balances, gas counts, block numbers and other large quantities are serialized as decimal strings.

| Account | Address | Initial state |
| --- | --- | --- |
| Ada | `0xada0000000000000000000000000000000000ada` | 10¹⁸ wei, nonce 0 |
| Ben | `0xbee0000000000000000000000000000000000be0` | 10¹⁸ wei, nonce 0 |
| LastSeat | `0xcafe000000000000000000000000000000000001` | 0 wei, nonce 1, owner zero |

The modeled purchase is `buy()` with calldata `0xa6f2ae3a` and 1,000 wei. Gas limit is 100,000. A transaction uses an impersonated sender, the requested nonce, parent-calculated next base fee as its cap and zero priority fee. Headers advance by 12 seconds per block. Sender order and boundaries come from the editor. There is no public mempool or live chain consensus. The only payable path accepts the first correct purchase and emits `Sold`. The fixture holds the synthetic proceeds. No withdrawal or arbitrary contract import exists.

## Execution and evidence

The worker asks `client.transport.tevm.getVm()` for the VM and uses `vm.buildBlock` plus `builder.addTransaction` in order. It enables no skip-balance or skip-nonce option. Every split finalizes the previous block, inserts it in the isolated blockchain, then builds from that parent. Direct access to the builder preserves ordering within a block and permits capturing state between transactions. The original smoke test and the read-only purchase test exercise `eth_call` separately. An `eth_call` result cannot supply a committed sale, consume a nonce or replace a receipt.

For each stateful transaction, the receipt supplies status, cumulative gas and logs. The execution result supplies revert bytes and execution gas. viem decodes events and errors. The VM supplies the post-transaction balances, nonces and 32-byte storage word at slot zero. Each frame is keyed by cut and ordinal. This editor makes no claims about chain transaction hashes or inclusion outside this fixture.

The step listener reads each opcode’s program counter and gas remaining before execution. Adjacent readings and the final execution gas yield per-op costs for this single-level, no-refund contract. The Gas tab exposes the exact values. Wave bars are ordered by opcode. The display compresses costs, adds a rhythmic envelope and scales by total gas. Scenery, score text, playhead positions and wave styling are derived visuals. They are not EVM output. The single-level accounting would need redesign for nested calls or refunds.

In the sample the sale uses 44,938 gas, including a 20,000-gas SSTORE. The rejection uses 23,558 gas. Both include 21,064 intrinsic gas. At the observed 7 wei per gas the winner pays 314,566 wei in fees and 1,000 wei for the seat. The loser pays 164,906 wei and no purchase value. Each nonce becomes 1. The contract retains 1,000 wei. Reversing order exchanges the buyer roles. The first unequal owner words occur after frame 01. Only aligned frames and this contract’s sole mutable slot are compared. No comparison is invented for unmatched frames.

## Editing and recovery model

The reference is factory-created for each run from Ada then Ben. Project mutations clone editable data, validate, push the previous project onto a 50-entry in-memory undo stack and clear redo. Reload drops history, retains the locally saved project and opens its final frame. Note and project changes trigger a fresh comparison. An invalid dependency is a recoverable draft. Preflight withholds B results, runs A and reports the first mismatch. A correct sender nonce is consumed on revert.

A worker handles at most 12 completed requests before recycling. Reusing the loaded JavaScript module avoids reparsing Tevm on every edit. Each execution constructs new memory clients. A superseding edit terminates pending work. Cancel, execution failure and a 15-second deadline discard the worker. Only the active comparison runs. The maximum is two reference transactions plus 16 editable transactions in up to 17 blocks overall. Worker results stay in memory.

### Project schema

```json
{"version":2,"fixture":"last-seat-v1","active":0,"cuts":[{"name":"Alternate","rows":[{"sender":"Ben","nonce":0,"split":false},{"sender":"Ada","nonce":0,"split":false}],"note":""}]}
```

The parser rejects unknown keys, unsupported versions or fixtures and structurally invalid inputs. Limit is 24 KiB of UTF-8 JSON, one to eight cuts, 0–16 transactions per cut, nonces 0–15, unique trimmed case-insensitive cut names up to 32 UTF-16 code units and notes up to 600. The first row cannot start an extra block. Empty rows are valid. Replay fragments use URL-safe Base64 of UTF-8 JSON followed by a bounded optional view suffix. Only fixed senders are accepted. File size is checked before reading, the fragment before decoding. Text is escaped in the interface and analyst content is encoded in Markdown. Links are neither encrypted nor authenticated.

`cutroom.project` holds the current saved project. The [v1 fixture](../test/fixtures/old.json) specifies a name and a sender order. Import assigns contiguous per-sender nonces, no extra boundaries and a blank note. During a successful local upgrade the original bytes remain under `cutroom.project.v1`. A failed migration keeps the original intact. Preview adoption stores the preceding raw project in `cutroom.project.previous` when present. Each backup key holds at most one version. A stale tab compares its last saved text before saving and falls back to preview if the value has changed. This check cannot guarantee atomic multi-tab writes. Different browser profiles have separate storage. Users sharing a browser profile and origin share one project.

## Verification boundaries

The standalone test suite checks bytecode reproduction, memory isolation, read-only behavior, exact independent balances, fees, storage, emitted data, nonce order, malformed data, project migration, repeated execution and the largest comparison. Chromium tests exercise the built app through actual controls and downloads. Shared-origin and fresh-context tests have different purposes. A Playwright touch viewport does not establish real-device accessibility. The scoped advisory audit and controlled fixture tests do not establish general security. See [PROGRESS.md](../PROGRESS.md) for the run evidence and outstanding checks.
