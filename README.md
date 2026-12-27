# Cutroom

Re-edit a block like film. Drag one transaction and watch two histories diverge.

**In development.** This initial commit contains the product brief and an executable [Tevm](https://github.com/evmts/tevm) smoke test. The experience described below is the build target.

## The first minute

A protocol team needs to show why the last seat went to Ada. In a split-screen timeline, put Ben first and let the Tevm receipts switch the winner. Scrub either cut, inspect the failed purchase and send a replay link.

## Run the engine check

Use Node.js 24 and npm 11 in a fresh checkout. Installing dependencies requires network access. The test runs locally without a wallet, RPC endpoint, login or API key.

```sh
npm ci --ignore-scripts
npm test
```

Expect one passing test. In one Tevm client a contract returns 42. A second client has no contract at that address. Replacing the first contract with reverting bytecode must make the call reject. See [the runnable example](test/baseline.test.mjs).

Keep the lockfile and the pinned Tevm, EthereumJS and viem versions together. If an import fails after dependencies change, restore the committed manifests and run a clean `npm ci --ignore-scripts`. Removing `node_modules` cleans up the install. This initial check saves no user state.

## Product scope

Build a multi-track editor for senders, nonce dependencies and block boundaries. Run each cut from the same funded genesis in a separate client. Link a transaction to its call, logs, balances and the first divergent storage word. Add keyboard editing, undo, named cuts, synchronized playback and a self-contained project file.

## Interaction design

A cinema editing desk with waveform-like gas tracks, a frame counter and linked playheads. Export an annotated decision record.

## Acceptance scenarios

Two buyers and one seat produce exactly one sale. A reversed legal order changes the winner, a same-sender nonce gap is identified, and importing a cut into a clean session reproduces the receipt sequence. Editing never changes the reference cut.

Read the [engineering brief](BUILD.md) for milestones and release criteria. This is a simulated environment for local fixtures. Never supply keys, personal data or funds.
