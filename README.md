# Cutroom

Re-edit a block like film. The Last Seat puts two buyers in competition for one seat. Move a purchase, replay both histories, then use the receipts to explain who got it.

**Development build 0.1.0.** Uses local synthetic accounts and a single fixed contract. No wallet, keys, RPC, account setup or runtime services. Never supply personal data, secrets or real funds. See [verification and release status](PROGRESS.md).

![Cutroom’s two monitors above a four-lane timeline. Ada wins the locked reference, Ben wins the alternate, and the inspector shows Ada’s revert.](docs/desk.png)

## Who wins the last seat?

1. Open The Last Seat and compare Ada and Ben’s purchase order.
2. Swap the two purchases in the alternate block.
3. Compare the call, logs and final owner on both sides. A failed purchase still costs gas.

Choose **Find** or press **Ctrl+K** or **⌘K** for the field guide. Search for a control on the current screen and use the arrow keys and Enter to focus it. Focusing a control leaves the decision to activate it with you. Escape closes the guide.

## Run locally

Use Node 24 and npm 11. Dependency installation needs registry access. All runtime assets, including the worker and fonts, are built from local files.

```sh
npm ci --ignore-scripts --no-fund --no-audit
npm run build
npm start
```

Open [127.0.0.1:4173](http://127.0.0.1:4173/). Set `PORT` to change the port. The server binds to loopback. Leave it running during use. The static entry point is `dist/index.html`. Opening it through `file://` can block workers.

## The first minute

1. **Watch the original sale.** Click the first lavender clip in A, then step forward. Ada pays 1,000 wei. Ben’s later purchase reverts. A is always the reference.
2. **Make the edit.** The sample opens with the alternate already reversed. Use **Swap order** once to match A. Drag Ben’s green clip in B to the left into frame 01, or tap **Swap order** again. Ben now owns the seat. The frame counter follows the selected clip.
3. **Explain the failure.** Select Ada’s clip in B at frame 02. **Receipt** gives the outcome. **Call** shows the input and decoded `Taken(address)` with raw revert data. **Logs** is empty. **Gas** lists the opcodes. **State** shows the fee paid and the owner word.
4. **Find the decision.** Choose **First divergence** at the bottom of the desk. Slot 0 first differs at frame 01, before the losing call. **Go to frame 01** selects the successful purchase. In **Gas**, show costs ≥ 100 gas to see the storage write.
5. **Share the evidence.** Choose **Share replay** to copy the current view and project, or **Export → Decision record** for annotated Markdown. Copying a link is local. Deliver the link yourself to someone with access to the same build. A loopback URL requires a matching local server. For a different origin, use **Export → Project file** and **The Last Seat → Import project**.

![The storage comparison displays the two different owner words captured after frame one.](docs/divergence.png)

### Editing and playback

- Choose **B · Alternate → New cut** to start from the reference or an empty timeline. Duplicate and name comparisons to keep variants together. The reference is regenerated from the fixture.
- Use **Add transaction**, or select a B clip and use the edit icon. Each sender’s nonce must start at zero and increase by one, even after a revert. Try adding Ben again with nonce 2 instead of 1. **Repair nonces** renumbers in visible order. Undo restores the previous input, including an invalid one.
- **Split block** starts a block before the selected B clip. At the beginning it uses the first available boundary after frame 01. **Join block** removes that boundary. Dragging changes order while boundaries stay at their frame positions. **Swap order** exchanges the selected purchase with its predecessor, or the first two if the first is selected.
- Click the ruler, a clip or an empty lane to scrub. **Linked** toggles synchronization. Expand either monitor for a frame slider. When one cut ends earlier, the last observed state holds. There is no additional receipt. Playback steps through computed frames at 850 ms per frame.
- On a phone the inspector follows the tracks. Swipe an empty lane to scroll longer cuts. The screenshot below shows the full page. **Reset sample** restores both sample outcomes. Undo can recover the previous project during this visit.

<img src="docs/phone.png" width="300" alt="Phone layout with both monitors, transport, tracks, edit controls and failed purchase inspector.">

### Keyboard

| Action | Keys |
| --- | --- |
| Focus and activate controls | Tab, Shift+Tab, Enter |
| Play or pause from the timeline | Space |
| Step, jump to genesis or end | ← / →, Home / End |
| Move selected B clip | Alt+← / Alt+→ |
| Add, edit, delete | N, E, Delete |
| Split or join, link or unlink | B, L |
| Undo / redo | Ctrl or ⌘ + Z, add Shift to redo |
| Close a dialog, show shortcuts | Esc, ? |

## Inspect and verify

```sh
npm test
npm run compile
npm run verify
npm audit
```

- `npm test` checks the deployed runtime and ABI against a fresh compilation, then runs the original [smoke test](test/baseline.test.mjs) and [scenario suite](test/scenario.test.mjs). `npm run compile` explicitly regenerates `src/contract.json` from [LastSeat.sol](contracts/LastSeat.sol) with the pinned Solidity compiler.
- `npm run verify` is the CI entry point after clean installation. It runs the tests, builds the static product and starts a temporary server for the [Chromium journey](test/browser.mjs). It needs a matching Playwright 1.64.1 Chromium installation. The supplied Cloudflare environment includes it. Elsewhere, if needed, provision that browser with `npx playwright install chromium` before verification. The test launcher uses `--no-sandbox` inside the isolated build environment.
- `node scripts/preview.mjs` after a build refreshes the illustrated walkthrough and checks desktop and phone layout dimensions.
- `npm audit` is a separate registry advisory check. See [the evidence log](PROGRESS.md) for its result and limitations.

## Saving, recovery and cleanup

Cutroom autosaves one project per browser origin. Export a project before changing browsers, ports or builds. A project file includes all editable cuts, names, order, block boundaries, nonces and notes. Opening it in this build regenerates the reference and re-executes the active comparison. A replay URL also carries both playheads, the selected cut, inspector tab and link mode. Its fragment is readable by anyone holding the link. Keep notes synthetic. Long URLs may be truncated by other tools.

| Symptom | Recovery |
| --- | --- |
| Nonce gap or conflict | Inspect the indicated sender and frame. Reorder, edit the nonce, choose Repair nonces or undo. No B receipts are issued for an invalid sequence. |
| Cancelled run, timeout or worker error | Use Retry. Check that the complete build is served over HTTP, including `worker.js`. Refresh, then shorten the cut if necessary. |
| A replay, old browser or stale tab opens in preview | Export the visible draft first. Save this project explicitly to replace local data. Closing the preview reloads the local project. |
| Invalid file or broken saved data | Import leaves the current project untouched on rejection. Download the original when offered. Edit a copy offline, or import a previously exported project. Save the recovered preview explicitly. |
| Need an older copy | The Last Seat → Local data offers retained v1 and previous-project downloads when available. Import the JSON in a compatible build. A malformed original needs repair before import. |
| Dependency or compiler mismatch | Restore the manifests and lockfile together. Clean-install the pinned versions. Avoid regenerating the artifact merely to silence a mismatch. |

To remove browser data, choose **The Last Seat → Local data → Clear local data** and confirm. This removes Cutroom’s three local storage keys and reloads the sample. Other tabs may still hold an in-memory draft. Close them too. Downloaded files, browser history and copied URLs are separate. Stop the server with Ctrl+C. Removing `dist` and `node_modules` clears local build output and installed dependencies.

Read [architecture and data contracts](docs/architecture.md), [the changelog](CHANGELOG.md) and [the original brief](BUILD.md).
