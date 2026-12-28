import {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  SkipBack,
  SkipForward,
  StepForward,
  StepBack,
  Play,
  Pause,
  Plus,
  Undo2,
  Redo2,
  Check,
  X,
  Link2,
  Unlink2,
  CircleCheck,
  CircleX,
  LockKeyhole,
  Pencil,
  Download,
  Upload,
  Keyboard,
  GripVertical,
  ArrowLeftRight,
  Columns2,
  Scissors,
  Trash2,
  Ellipsis,
  SlidersHorizontal,
  GitFork,
  GitCompareArrows,
  Rows3,
  ListVideo,
  Clapperboard,
  Clock3,
  TriangleAlert,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Copy,
  CircleHelp,
  CodeXml,
  FileText,
  Film,
  MessageSquareText,
  Box,
  FolderOpen,
  Save,
  Maximize2,
  SquarePen,
  NotebookPen,
  Info,
  CircleSlash,
  HardDrive,
  FileJson,
  PanelRight,
  Settings2,
} from 'lucide'
import { draw } from './art.mjs'
import { dependency, reference, MAX } from './project.mjs'
const icons = {
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  SkipBack,
  SkipForward,
  StepForward,
  StepBack,
  Play,
  Pause,
  Plus,
  Undo2,
  Redo2,
  Check,
  X,
  Link2,
  Unlink2,
  CircleCheck,
  CircleX,
  LockKeyhole,
  Pencil,
  Download,
  Upload,
  Keyboard,
  GripVertical,
  ArrowLeftRight,
  Columns2,
  Scissors,
  Trash2,
  Ellipsis,
  SlidersHorizontal,
  GitFork,
  GitCompareArrows,
  Rows3,
  ListVideo,
  Clapperboard,
  Clock3,
  TriangleAlert,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Copy,
  CircleHelp,
  CodeXml,
  FileText,
  Film,
  MessageSquareText,
  Box,
  FolderOpen,
  Save,
  Maximize2,
  SquarePen,
  NotebookPen,
  Info,
  CircleSlash,
  HardDrive,
  FileJson,
  PanelRight,
  Settings2,
}
export const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (v) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[v],
  )
export const num = (n) => BigInt(n).toLocaleString('en-US')
export const pad = (i) => String(i).padStart(2, '0')
export function icon(key, size = 17, cls = '') {
  if (!key) return ''
  const children = icons[key][2]
    .map(
      ([tag, attrs]) =>
        `<${tag} ${Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ')}/>`,
    )
    .join('')
  return `<svg class="icon ${cls}" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${children}</svg>`
}
export const btn = (key, label, content, cls = '', disabled = false) =>
  `<button type="button" data-do="${key}" aria-label="${esc(label)}" ${key.startsWith('tab-') ? 'aria-pressed="' + (cls === 'current') + '"' : key === 'link' ? 'aria-pressed="' + cls.includes('on') + '"' : ''} title="${esc(label)}" class="${cls}" ${disabled ? 'disabled' : ''}>${content}</button>`
export const ib = (key, label, i, disabled = false, cls = '') =>
  btn(key, label, icon(i, 18), 'ib ' + cls, disabled)
export const avatar = (who) => `<canvas class="avatar" data-who="${who}" aria-hidden="true"></canvas>`
export function paint(root) {
  for (const cv of root.querySelectorAll('canvas'))
    draw(cv, cv.dataset.who, cv.dataset.side, cv.classList.contains('avatar'))
}
const tag = (s) => `<b class="tag">${s.toUpperCase()}</b>`
function monitor(s, k) {
  const isA = k === 'a',
    n = s.at[k],
    reel = s.result?.[k],
    seen = reel?.frames.slice(0, n),
    name = seen?.at(-1)?.owner
  const success = seen?.filter((f) => f.status).length,
    fail = seen?.length - success
  const top = isA
    ? `<div class="badge">${tag(k)} Reference ${icon('LockKeyhole', 14)}</div>`
    : btn(
        'cuts',
        'Manage cuts',
        tag(k) + '<span>' + esc(s.cut.name) + '</span>' + icon('ChevronDown', 15),
        'badge',
      )
  const heading = name ? name + ' wins' : !reel ? (s.busy ? 'Running…' : 'No result') : 'Open seat'
  return `<section class="screen" aria-label="${isA ? 'Reference' : esc(s.cut.name)} monitor" id="screen-${k}">
   <canvas aria-hidden="true" data-side="${isA ? 'Ada' : 'Ben'}" data-who="${name || ''}"></canvas>
   <div class="screenTop">${top}${ib('expand-' + k, 'Expand ' + k.toUpperCase(), 'Maximize2', false, 'expand')}</div>
   <div class="winner"><h2>${heading}</h2><div class="score">${seen ? `${icon('CircleCheck', 16, 'good')}${success} success${success === 1 ? '' : 'es'}<i></i>${icon('CircleX', 16, 'bad')}${fail} revert${fail === 1 ? '' : 's'}` : 'Local simulation'}</div></div>
  </section>`
}
function wave(f) {
  // Each bar is a real opcode. Compress the range for display and apply a
  // decorative envelope. The Gas tab has the exact unscaled measurements.
  const span = f.steps.length * 4
  const peaks = f.steps.map(({ cost, pc }, i) => {
    const level = BigInt(cost).toString(2).length
    const rhythm = 0.38 + 0.24 * Math.sin(pc * 2.35) + 0.12 * Math.sin(i * 0.57)
    const value = level >= 8 ? 14 : Math.min(13, level * 1.5 + rhythm * 10)
    const y = Math.max(1, Math.round((value * Number((BigInt(f.gas) * 100n) / 45000n)) / 100))
    return `M${i * 4 + 1},${15 - y}v${2 * y}`
  })
  return `<svg class="wave" viewBox="0 0 ${span} 30" preserveAspectRatio="none" aria-hidden="true"><path d="${peaks.join('')}" stroke="currentColor" stroke-width="2.3"/></svg>`
}
function clip(s, k, r, i) {
  const f = s.result?.[k]?.frames[i],
    sel = s.sel === k && s.at[k] === i + 1
  const label = `${k.toUpperCase()} frame ${i + 1}, ${r.sender}, buy, nonce ${r.nonce}${f ? ', ' + (f.status ? 'success' : 'reverted') + ', ' + f.gas + ' gas' : ''}`
  return `<button type="button" class="clip ${r.sender} ${sel ? 'selected' : ''}" data-clip="${k}-${i}" data-do="select-${k}-${i}" title="${label}" aria-label="${label}" aria-pressed="${sel}">
   <span class="clipTop">${k === 'b' ? icon('GripVertical', 15, 'grip') : ''}<b>buy()</b><small>n${r.nonce}</small>${f ? `<span class="gas">${num(f.gas)} gas</span><span class="dot ${f.status ? 'ok' : 'no'}">${icon(f.status ? 'Check' : 'X', 11)}</span>` : ''}</span>${f ? wave(f) : ''}
   </button>`
}
function tracks(s, k) {
  const rows = k === 'a' ? reference() : s.cut.rows
  return `<div class="lanes ${k}" data-lanes="${k}">
   ${['Ada', 'Ben']
     .map(
       (who) =>
         `<div class="lane">${Array.from({ length: s.count }, (_, i) => {
           const r = rows[i]
           return `<div class="cell ${r?.split ? 'boundary' : ''}" data-index="${i}" data-side="${k}">${r?.sender === who ? clip(s, k, r, i) : ''}${r?.split && who === 'Ada' ? '<b class="boundaryTag">#' + (1 + rows.slice(0, i + 1).filter((t) => t.split).length) + '</b>' : ''}</div>`
         }).join('')}</div>`,
     )
     .join('')}
   ${!rows.length ? btn('add', 'Add the first transaction', icon('Plus') + 'Add a transaction', 'empty outline') : ''}
   </div>`
}
function heads(s) {
  return ['a', 'b']
    .map(
      (k) =>
        `<div class="senders"><div class="cutLabel">${tag(k)}${icon(k === 'a' ? 'LockKeyhole' : 'Pencil', 14)}</div><div>${['Ada', 'Ben'].map((w) => `<div class="sender">${avatar(w)}${w}</div>`).join('')}</div></div>`,
    )
    .join('')
}
export function transport(s) {
  const pos = s.at[s.sel],
    end = s.linked ? s.count : s.sel === 'a' ? 2 : s.cut.rows.length
  return `<div class="transport">
 ${ib('start', 'Go to genesis', 'SkipBack', !pos)}${ib('prev', 'Previous frame', 'StepBack', !pos)}
 ${btn('play', s.play ? 'Pause' : 'Play', icon(s.play ? 'Pause' : 'Play', 18, 'filled'), 'play', !s.result?.b || !end)}
 ${ib('next', 'Next frame', 'StepForward', pos >= end)}${ib('end', 'Go to end', 'SkipForward', pos >= end)}
 </div>`
}
function timeline(s) {
  const { rows } = s.cut,
    n = s.at.b,
    index = n - 1,
    mark = (n) => (n === 0 ? '0%' : 'calc(' + ((n - 0.5) / s.count) * 100 + '%)')
  const line = (pos, part = '') => `<div class="needle ${part}" style="left:${mark(pos)}"><i></i></div>`
  return `<section class="panel timeline" aria-label="Timeline">
 <div class="bar"><h2>${icon('ListVideo', 20)} Timeline</h2>
 ${transport(s)}
 <div class="counter"><span>Frame</span> <b>${pad(s.at[s.sel])}</b> / ${pad(s.linked ? s.count : s.sel === 'a' ? 2 : rows.length)}</div></div>
 <div class="editor">
 <div class="labels">${btn('link', s.linked ? 'Unlink playheads' : 'Link playheads', icon(s.linked ? 'Link2' : 'Unlink2', 15) + (s.linked ? 'Linked' : 'Unlinked'), 'link ' + (s.linked ? 'on' : ''))}${heads(s)}</div>
 <div class="scroll"><div class="trackBody" style="--n:${s.count}">
   <div class="ruler" role="slider" tabindex="0" aria-label="Timeline position" aria-valuemin="0" aria-valuemax="${s.linked ? s.count : s.sel === 'a' ? 2 : rows.length}" aria-valuenow="${s.at[s.sel]}">
   ${Array.from({ length: s.count }, (_, i) => `<span><b>${pad(i + 1)}</b></span>`).join('')}</div>
   ${tracks(s, 'a')}${tracks(s, 'b')}
   ${s.linked ? line(s.at.b) : line(s.at.a, 'upper') + line(s.at.b, 'lower')}
 </div></div></div>
 <div class="toolrow">
 ${btn('add', 'Add transaction', icon('Plus', 16) + 'Add transaction', 'outline', rows.length >= MAX)}
 ${btn('swap', 'Swap order', icon('ArrowLeftRight', 16) + 'Swap order', 'textbtn', rows.length < 2)}
 ${btn('split', rows[Math.max(1, index)]?.split ? 'Join block' : 'Split block', icon('Scissors', 16) + (rows[Math.max(1, index)]?.split ? 'Join block' : 'Split block'), 'textbtn', rows.length < 2)}
 <div class="flex"></div>${ib('earlier', 'Move B earlier', 'ArrowLeft', index <= 0 || !rows[index])}${ib('later', 'Move B later', 'ArrowRight', index < 0 || index >= rows.length - 1)}
 <i></i>${ib('edit', 'Edit B transaction', 'SquarePen', s.sel === 'a' || !rows[index])}${ib('remove', 'Remove B transaction', 'Trash2', s.sel === 'a' || !rows[index])}
 </div></section>`
}
const row = (name, val) => `<div class="pair"><dt>${name}</dt><dd>${val}</dd></div>`
const code = (v) => `<code>${esc(v)}</code>`
function details(s, f) {
  const r = s.result[s.sel],
    prev = r.frames[s.at[s.sel] - 2] || r.start
  if (s.tab === 'Receipt')
    return `<dl>
  ${row('Status', `<span class="pill ${f.status ? 'success' : 'fail'}">${icon(f.status ? 'CircleCheck' : 'CircleX', 14)}${f.status ? 'Success' : 'Reverted'}</span>`)}
  ${row('Sender', avatar(f.sender) + f.sender)}
  ${row('Function', code('buy()'))}
  ${row('Nonce', code(f.nonce))}
  ${row('Block', code('#' + f.block))}
  ${row('Gas used', code(num(f.gas)))}
 </dl><div class="reason ${f.error ? 'fail' : 'success'}">${icon(f.error ? 'CircleX' : 'CircleCheck', 17)}
 <div><b>${f.error ? 'Seat already taken' : 'Seat purchased'}</b><p>${f.error ? f.owner + ' claimed the last seat in frame 01.' : f.sender + ' paid ' + num(f.value) + ' wei for the last seat.'}</p></div></div>`
  if (s.tab === 'Gas') {
    const steps = s.hot ? f.steps.filter((t) => BigInt(t.cost) >= 100n) : f.steps
    return `<div class="values"><b>${num(f.gas)} gas · ${f.steps.length} instructions</b><dl>${row('Intrinsic', code(num(f.intrinsic)))}${row('Execution', code(num(f.executionGas)))}</dl>
   ${btn('hot', s.hot ? 'Show all instructions' : 'Show costs ≥ 100 gas', s.hot ? 'Show all instructions' : 'Show costs ≥ 100 gas', 'outline')}
   <table><thead><tr><th scope="col">PC</th><th scope="col">Opcode</th><th scope="col">Cost</th><th scope="col">Before</th></tr></thead>
   <tbody>${steps.map((t) => `<tr class="${BigInt(t.cost) >= 100n ? 'hot' : ''}"><td>${t.pc}</td><td>${t.op}</td><td>${num(t.cost)}</td><td>${num(t.left)}</td></tr>`).join('')}</tbody></table></div>`
  }
  if (s.tab === 'Call')
    return `<div class="values"><b>LastSeat.buy()</b>
 <dl>${row('Value', code(num(f.value) + ' wei'))}${row('Gas price', code(f.gasPrice + ' wei'))}${row('Cumulative gas', code(num(f.cumulative)))}</dl>
 From ${code(f.from)} To ${code(f.to)} Calldata ${code(f.data)}
 ${f.error ? 'Revert · ' + f.error.name + '(address) ' + code(f.error.argument) : 'Return data'} ${code(f.output)}</div>`
  if (s.tab === 'Logs')
    return f.logs.length
      ? f.logs
          .map(
            (l) =>
              `<div class="values"><b>Sold(address, uint256)</b>Buyer ${code(l.buyer)} Price ${code(num(l.price) + ' wei')} Emitter ${code(l.address)} Topics ${l.topics.map(code).join('')} Data ${code(l.data)}</div>`,
          )
          .join('')
      : `<div class="placeholder">${icon('Rows3', 28)}<b>No event logs</b>The transaction reverted. No logs survived.</div>`
  return `<div class="values"><b>Balances after frame ${pad(s.at[s.sel])} · wei</b>${Object.entries(
    f.balances,
  )
    .map(
      ([account, v]) =>
        `<div>${account} <span class="muted">Δ ${num(BigInt(v) - BigInt(prev.balances[account]))}</span>${code(v)}</div>`,
    )
    .join('')}
 Storage · slot 0 ${code(f.storage)}${btn('diff', 'Inspect first divergence', icon('GitCompareArrows', 16) + 'First divergence', 'outline')}</div>`
}
function inspector(s) {
  const f = s.result?.[s.sel]?.frames[s.at[s.sel] - 1]
  const warning = dependency(s.cut.rows)
  const blank = s.at[s.sel] === 0 ? 'Funded genesis' : s.at[s.sel] > 0 ? 'End of cut' : ''
  return `<aside class="panel inspector" aria-label="Inspector">
 <div class="bar"><h2>${icon('SlidersHorizontal', 18)} Inspector</h2><div class="inspectTag">${tag(s.sel)} <span>${s.at[s.sel] ? 'TX ' + pad(s.at[s.sel]) : 'START'}</span></div></div>
 <div class="tabs">${['Receipt', 'Call', 'Logs', 'Gas', 'State'].map((t) => btn('tab-' + t, t, t, t === s.tab ? 'current' : '')).join('')}</div>
 <div class="inspectBody" tabindex="0" aria-label="${s.tab} details">
 ${
   s.busy
     ? `<div class="placeholder">Running both cuts…${btn('cancel', 'Cancel run', 'Cancel', 'outline')}</div>`
     : s.error && !f
       ? `<div class="placeholder">${icon('TriangleAlert', 24, 'bad')}<b>Run stopped</b>${esc(s.error)}${warning ? btn('repair', 'Repair nonces', 'Repair nonces', 'outline') : btn('retry', 'Retry', 'Retry', 'outline')}</div>`
       : f
         ? details(s, f)
         : `<div class="placeholder">${icon('Box', 24)}<b>${blank}</b>${!s.at[s.sel] ? 'No purchases yet. Each buyer starts with 10¹⁸ wei.' : 'There is no transaction at this frame.'}${btn('setup', 'Simulation details', 'Simulation details', 'outline')}</div>`
 }
 </div></aside>`
}
export function view(s) {
  return `<header><div class="nav">
 <h1><img alt="" src="./mark.svg" width="32" height="31"> <span>Cutroom</span></h1><span class="slash">/</span>
 ${btn('project', 'The Last Seat project menu', 'The Last Seat ' + icon('ChevronDown', 16), 'project')}
 <div class="flex"></div>
 ${btn('setup', 'Local Tevm simulation details', '<span class="light"></span>Local Tevm', 'local')}
 <i></i>${ib('undo', 'Undo', 'Undo2', !s.undo)}${ib('redo', 'Redo', 'Redo2', !s.redo)}<i></i>
 ${btn('export', 'Export', icon('Download', 16) + '<span>Export</span>', 'outline export')}
 ${btn('share', 'Share replay', icon('Link2', 17) + '<span>Share replay</span>', 'primary share')}</div></header>
 <main><div id="notice"></div>
 <div class="monitors">${monitor(s, 'a')}${monitor(s, 'b')}</div>
 <div class="desk">${timeline(s)}${inspector(s)}</div>
 <footer>
 ${btn('diff', 'Inspect storage divergence', icon('GitCompareArrows', 17) + (s.result?.diff ? 'First divergence <b>Frame ' + pad(s.result.diff.frame) + '</b>' : 'Compare storage') + icon('ChevronRight', 14), 'diff', !s.result?.b)}
 <div class="flex"></div><span class="hint">Drag a clip in B to reorder</span>
 ${btn('reset', 'Reset sample', icon('RotateCcw', 15) + 'Reset sample', 'help reset')}
 ${btn('help', 'Keyboard shortcuts', icon('Keyboard', 17) + 'Shortcuts', 'help')}
 </footer>
 </main>`
}
