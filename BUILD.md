# Building Cutroom

Own the entire product from first interaction to repeat use. Treat this as a multi-week flagship project. The first working example is the beginning. Deliver a polished tool someone would choose to use again.

## Milestone 1 · Prove the core behavior

A protocol team needs to show why the last seat went to Ada. In a split-screen timeline, put Ben first and let the Tevm receipts switch the winner. Scrub either cut, inspect the failed purchase and send a replay link.

Implement this as an executable integration scenario first. Use real local Tevm execution for the decisive state changes, receipts and failures. Include readable contract sources and reproducible compilation for any bytecode. A simulation must expose its inputs, assumptions and exact observed outcomes. Keep modeled data separate from EVM results.

## Milestone 2 · Make the whole workflow usable

Build a multi-track editor for senders, nonce dependencies and block boundaries. Run each cut from the same funded genesis in a separate client. Link a transaction to its call, logs, balances and the first divergent storage word. Add keyboard editing, undo, named cuts, synchronized playback and a self-contained project file.

A cinema editing desk with waveform-like gas tracks, a frame counter and linked playheads. Export an annotated decision record.

Support first run, meaningful edits, a repeat visit, reset, cancellation, empty data and recovery. Keep a useful sample one click away. Give the project a distinct visual identity. Include keyboard navigation, readable focus, touch layouts, screen-reader labels, clear failure messages and reduced motion. Test the principal interaction at phone and desktop widths. Remove dead controls.

## Milestone 3 · Make it trustworthy

Two buyers and one seat produce exactly one sale. A reversed legal order changes the winner, a same-sender nonce gap is identified, and importing a cut into a clean session reproduces the receipt sequence. Editing never changes the reference cut.

Write independent expected results, negative cases, integration tests and a real browser journey. Check isolation between users and runs. Set size and execution limits on imports and background work. Use local synthetic fixtures and integer units. Never handle live funds or require secrets. Measure cold start and the largest sample. Report the environment, workload, timing and specific limitations.

## Milestone 4 · Ship responsibly

Provide pinned dependencies, reproducible builds, a CI-ready command, architecture notes, an illustrated walkthrough, troubleshooting, cleanup and a changelog. Audit dependencies before release, document remaining issues, and avoid unsupported safety claims. Maintain versioned data, an upgrade fixture and a recovery procedure as soon as state persists. Test clean installation and state migration against the exact candidate. Keep failed runs visible and correct the cause of any flaky test. Record measured evidence and remaining gaps. Keep release status accurate until independent pre-release and post-release onboarding and upgrade checks have passed.
