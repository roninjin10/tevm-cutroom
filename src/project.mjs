export const addresses = {
  Ada: '0xada0000000000000000000000000000000000ada',
  Ben: '0xbee0000000000000000000000000000000000be0',
  LastSeat: '0xcafe000000000000000000000000000000000001',
}
export const FUND = 1000000000000000000n,
  PRICE = 1000n
export const MAX = 16
export function validateRows(rows) {
  if (!Array.isArray(rows) || rows.length > MAX) throw Error('Expected up to 16 purchases per cut.')
  for (const [i, r] of rows.entries()) {
    if (
      !r ||
      !['Ada', 'Ben'].includes(r.sender) ||
      !Number.isInteger(r.nonce) ||
      r.nonce < 0 ||
      r.nonce >= MAX ||
      typeof r.split !== 'boolean' ||
      (i === 0 && r.split)
    )
      throw Error('Invalid transaction at frame ' + (i + 1) + '.')
  }
}
export function dependency(rows) {
  const next = { Ada: 0, Ben: 0 }
  for (const [i, { sender, nonce }] of rows.entries()) {
    if (next[sender] !== nonce)
      return (
        'Nonce ' +
        (nonce > next[sender] ? 'gap' : 'conflict') +
        ' at frame ' +
        (i + 1) +
        ' · ' +
        sender +
        ' needs ' +
        next[sender] +
        ', got ' +
        nonce +
        '.'
      )
    next[sender]++
  }
}
export function sequence(senders) {
  const next = { Ada: 0, Ben: 0 }
  return senders.map((sender) => ({ sender, nonce: next[sender]++, split: false }))
}
export const KEY = 'cutroom.project',
  VERSION = 2,
  LIMIT = 24576
export const sample = () => ({
  version: VERSION,
  fixture: 'last-seat-v1',
  active: 0,
  cuts: [{ name: 'Alternate', rows: sequence(['Ben', 'Ada']), note: '' }],
})
export const reference = () => sequence(['Ada', 'Ben'])
export function move(rows, from, to) {
  if (from === to || !rows[from] || !rows[to]) return rows
  const copy = rows.slice()
  copy.splice(to, 0, ...copy.splice(from, 1))
  return copy.map((row, i) => ({ ...row, split: rows[i].split }))
}
export function repaired(rows) {
  const next = { Ada: 0, Ben: 0 }
  return rows.map((row) => ({ ...row, nonce: next[row.sender]++ }))
}
const validText = (v, max) => typeof v === 'string' && v.length <= max && !/[\x00-\x08\x0b-\x1f\x7f]/.test(v)
function exact(obj, keys) {
  if (
    !obj ||
    typeof obj !== 'object' ||
    Array.isArray(obj) ||
    Object.keys(obj).length !== keys.split(' ').length ||
    !keys.split(' ').every((key) => Object.hasOwn(obj, key))
  )
    throw Error('Unrecognized project fields.')
}
export function parse(raw) {
  if (typeof raw !== 'string' || new TextEncoder().encode(raw).length > LIMIT)
    throw Error('Projects must be 24 KiB or smaller.')
  let p
  try {
    p = JSON.parse(raw)
  } catch {
    throw Error('Invalid JSON. Choose a Cutroom project file.')
  }
  if (p?.version === 1) {
    exact(p, 'version name order')
    if (!Array.isArray(p.order) || p.order.length > MAX || !p.order.every((n) => ['Ada', 'Ben'].includes(n)))
      throw Error('Invalid v1 order.')
    p = { ...sample(), cuts: [{ name: p.name, rows: sequence(p.order), note: '' }] }
  }
  if (p?.version !== VERSION || p.fixture !== 'last-seat-v1')
    throw Error('Unsupported project version or fixture.')
  exact(p, 'version active fixture cuts')
  if (
    !Array.isArray(p.cuts) ||
    !p.cuts.length ||
    p.cuts.length > 8 ||
    !Number.isInteger(p.active) ||
    !p.cuts[p.active]
  )
    throw Error('Choose a project with 1–8 cuts and a valid selection.')
  const names = new Set(['reference'])
  for (const cut of p.cuts) {
    exact(cut, 'name rows note')
    if (
      !validText(cut.name, 32) ||
      !cut.name.trim() ||
      cut.name.includes('\n') ||
      names.has(cut.name.trim().toLowerCase())
    )
      throw Error('Use a unique cut name of 1–32 characters.')
    names.add(cut.name.trim().toLowerCase())
    if (!validText(cut.note, 600)) throw Error('Notes are limited to 600 characters.')
    validateRows(cut.rows)
    cut.rows.forEach((row) => exact(row, 'sender nonce split'))
  }
  return p
}
export function encodeProject(p) {
  const bytes = new TextEncoder().encode(JSON.stringify(p))
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
export function fromLink(code) {
  if (!code || code.length > (LIMIT * 4) / 3 || !/^[A-Za-z0-9_-]+$/.test(code))
    throw Error('Invalid or oversized replay.')
  try {
    const raw = atob(code.replaceAll('-', '+').replaceAll('_', '/'))
    return parse(
      new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))),
    )
  } catch (e) {
    throw Error('Cannot open replay. ' + e.message)
  }
}
export function locationCode(project, { at, linked, sel, tab }) {
  const mark = [at.a, at.b, Number(linked), sel, tab].join('.')
  return '#replay=' + encodeProject(project) + '~' + mark
}
export function openReplay(hash) {
  if (!hash.startsWith('#replay=') || hash.length > (LIMIT * 4) / 3 + 60)
    throw Error('Invalid or oversized replay link.')
  const [body, mark, ...rest] = hash.slice(8).split('~')
  const project = fromLink(body)
  if (mark === undefined) return { project }
  if (rest.length || !/^(\d{1,2})\.(\d{1,2})\.[01]\.[ab]\.(Receipt|Call|Gas|State|Logs)$/.test(mark))
    throw Error('Invalid playhead in replay.')
  const [left, right, sync, sel, tab] = mark.split('.'),
    a = +left,
    b = +right,
    linked = sync === '1'
  const total = project.cuts[project.active].rows.length
  if (linked ? a !== b || b > Math.max(total, 2) : a > 2 || b > total) throw Error('Frame outside this cut.')
  return { project, view: { at: { a, b }, linked, sel, tab } }
}
