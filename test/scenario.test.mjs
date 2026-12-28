import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execute, divergence, genesis, data } from '../src/engine.mjs'
import { sequence, addresses } from '../src/project.mjs'
test('Last seat • reversed order changes the single sale and the rejected buyer', async () => {
  const [a, b] = await Promise.all([execute(sequence(['Ada', 'Ben'])), execute(sequence(['Ben', 'Ada']))])
  for (const [cut, winner] of [
    [a, 'Ada'],
    [b, 'Ben'],
  ]) {
    const [first, last] = cut.frames
    assert.equal(cut.start.owner, null)
    assert.equal(first.status, 1)
    assert.equal(first.logs.length, 1)
    assert.equal(first.logs[0].buyer.toLowerCase(), addresses[winner])
    assert.equal(first.logs[0].price, '1000')
    assert.equal(last.status, 0)
    assert.equal(last.error.name, 'Taken')
    assert.equal(last.error.argument.toLowerCase(), addresses[winner])
    assert.equal(last.logs.length, 0)
    assert.equal(last.owner, winner)
    assert.equal(last.balances.LastSeat, '1000')
    assert.equal(last.storage, first.storage)
  }
  assert.equal(divergence(a, b).frame, 1)
})
test('eth_call can preview buy() without consuming the seat', async () => {
  const c = await genesis()
  const preview = () =>
    c.request({
      method: 'eth_call',
      params: [{ from: addresses.Ada, to: addresses.LastSeat, value: '0x3e8', data }, 'latest'],
    })
  assert.equal(await preview(), '0x')
  assert.equal(await preview(), '0x')
  assert.equal(await c.getBalance({ address: addresses.LastSeat }), 0n)
})
import {
  sample,
  reference,
  parse,
  repaired,
  move,
  dependency,
  locationCode,
  openReplay,
  LIMIT,
  MAX,
} from '../src/project.mjs'
import { record } from '../src/record.mjs'
import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
test('pinned fixture • independent gas, raw word, value conservation and failed nonce', async () => {
  const {
    start,
    frames: [first, last],
  } = await execute(reference())
  assert.equal(start.storage, '0x' + '0'.repeat(64))
  assert.equal(first.storage, '0x' + '0'.repeat(24) + 'ada0000000000000000000000000000000000ada')
  assert.deepEqual(start.balances, { Ada: '1000000000000000000', Ben: '1000000000000000000', LastSeat: '0' })
  assert.equal(first.data, '0xa6f2ae3a')
  assert.equal(first.gas, '44938')
  assert.equal(last.gas, '23558')
  assert.equal(last.cumulative, '68496')
  assert.equal(first.gasPrice, '7')
  assert.equal(last.balances.Ada, '999999999999684434')
  assert.equal(last.balances.Ben, '999999999999835094')
  assert.deepEqual(last.nonces, { Ada: '1', Ben: '1', LastSeat: '1' })
  assert.equal(last.output, '0xb338cc33' + first.storage.slice(2))
  assert.equal(first.logs[0].topics[1], first.storage)
  assert.equal(first.logs[0].eventName, 'Sold')
  assert.equal(last.logs.length, 0)
})
test('splits reset cumulative gas, preserve order and consume reverted nonces', async () => {
  const rows = sequence(['Ben', 'Ben', 'Ada', 'Ben'])
  rows[2].split = true
  const { frames } = await execute(rows)
  assert.deepEqual(
    frames.map((f) => f.block),
    ['1', '1', '2', '2'],
  )
  assert.deepEqual(
    frames.map((f) => f.status),
    [1, 0, 0, 0],
  )
  assert.equal(frames[2].gas, frames[2].cumulative)
  assert.equal(frames[3].nonces.Ben, '3')
  assert.equal(frames[3].balances.LastSeat, '1000')
})
test('edits leave reference and block positions intact; skip and duplicate nonces block execution', async () => {
  const base = reference()
  const rows = sequence(['Ben', 'Ada', 'Ben'])
  rows[1].split = true
  const bad = move(rows, 2, 0)
  assert.deepEqual(
    bad.map((r) => r.split),
    [false, true, false],
  )
  assert.deepEqual(
    rows.map((r) => r.sender),
    ['Ben', 'Ada', 'Ben'],
  )
  assert.match(dependency(bad), /Nonce gap at frame 1 · Ben needs 0, got 1/)
  await assert.rejects(execute(bad), /Nonce gap/)
  const valid = repaired(bad)
  assert.equal(dependency(valid), undefined)
  valid[1].nonce = 0
  await assert.rejects(execute(valid), /conflict/)
  assert.deepEqual(reference(), base)
})
test('import and replay reproduce complete observations in fresh clients', async () => {
  const p = sample()
  p.cuts[0].name = 'β • Ben'
  p.cuts[0].note = 'First & second <script>\\n👑'
  const view = { at: { a: 1, b: 2 }, linked: false, sel: 'a', tab: 'State' }
  const hash = locationCode(p, view)
  assert.deepEqual(openReplay(hash), { project: p, view })
  const file = parse(JSON.stringify(p))
  const [a, b, again] = await Promise.all([
    execute(reference()),
    execute(file.cuts[0].rows),
    execute(openReplay(hash).project.cuts[0].rows),
  ])
  assert.deepEqual(b, again)
  const md = record(p.cuts[0], { a, b, diff: divergence(a, b) })
  assert.match(md, /Frame 1, LastSeat slot 0/)
  assert.match(md, /Taken\(/)
  assert.ok(!md.includes('<script>'))
  assert.match(md, /999999999999684434/)
  assert.equal(divergence(b, again), null)
  const empty = await execute([])
  assert.deepEqual(empty.start, b.start)
  assert.equal(divergence(a, empty), null)
  assert.equal(empty.frames.length, 0)
})
test('bounded files reject unknown formats, injection, floats, overflow and bad playheads', () => {
  for (const patch of [
    { version: 3 },
    { cuts: [] },
    { active: 1 },
    { fixture: 'evil' },
    { contract: {} },
    { cuts: Array(9).fill(sample().cuts[0]) },
  ]) {
    assert.throws(() => parse(JSON.stringify({ ...sample(), ...patch })))
  }
  for (const patch of [
    { nonce: -1 },
    { sender: 'Ken' },
    { split: 'no' },
    { nonce: 0.4 },
    { nonce: 16 },
    { data: '0x00' },
    { split: true },
  ]) {
    const p = sample()
    Object.assign(p.cuts[0].rows[0], patch)
    assert.throws(() => parse(JSON.stringify(p)))
  }
  for (const raw of ['[]', 'null', '{', ' '.repeat(LIMIT + 1), '{"version":1,"name":"A","order":["Eve"]}'])
    assert.throws(() => parse(raw))
  const p = sample()
  p.cuts[0].rows = sequence(Array(MAX + 1).fill('Ben'))
  assert.throws(() => parse(JSON.stringify(p)))
  assert.throws(() => openReplay('#replay=???'))
  assert.throws(() =>
    openReplay(locationCode(sample(), { at: { a: 99, b: 2 }, linked: true, sel: 'a', tab: 'State' })),
  )
})
test('v1 upgrade retains order, assigns per-sender nonces, round trips v2', () => {
  const old = readFileSync(new URL('./fixtures/old.json', import.meta.url), 'utf8')
  const p = parse(old)
  assert.equal(p.version, 2)
  assert.equal(p.cuts[0].name, 'Ben priority')
  assert.deepEqual(
    p.cuts[0].rows.map((r) => [r.sender, r.nonce]),
    [
      ['Ben', 0],
      ['Ada', 0],
      ['Ben', 1],
    ],
  )
  assert.deepEqual(parse(JSON.stringify(p)), p)
})
test('maximum active workload, repeated sender, every boundary, fresh concurrent reference', async () => {
  const rows = sequence(Array.from({ length: 16 }, (_, i) => (i % 2 ? 'Ada' : 'Ben')))
  rows.forEach((r, i) => (r.split = i > 0))
  const t = performance.now()
  const [a, b] = await Promise.all([execute(reference()), execute(rows)])
  console.log('Tevm 2+16 in Node', Math.round(performance.now() - t), 'ms')
  assert.equal(a.frames.at(-1).owner, 'Ada')
  assert.equal(b.frames.at(-1).owner, 'Ben')
  assert.equal(b.frames.at(-1).block, '16')
  assert.equal(b.frames.filter((f) => f.status).length, 1)
  assert.equal(b.frames.at(-1).balances.LastSeat, '1000')
  for (const f of b.frames) assert.equal(f.cumulative, f.gas)
})
test('gas tracks partition observed gas and capture the successful store only', async () => {
  const {
    frames: [sale, revert],
  } = await execute(reference())
  for (const f of [sale, revert]) {
    const sum = f.steps.reduce((n, t) => n + BigInt(t.cost), 0n)
    assert.equal(sum, BigInt(f.executionGas))
    assert.equal(sum + BigInt(f.intrinsic), BigInt(f.gas))
    assert.equal(f.intrinsic, '21064')
    assert.ok(f.steps.every((t) => BigInt(t.cost) >= 0n))
  }
  assert.equal(sale.steps.find((t) => t.op === 'SSTORE').cost, '20000')
  assert.equal(sale.steps.at(-1).op, 'STOP')
  assert.equal(revert.steps.at(-1).op, 'REVERT')
  assert.equal(
    revert.steps.some((t) => t.op === 'SSTORE'),
    false,
  )
})
