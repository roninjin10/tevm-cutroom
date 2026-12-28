import './guide.mjs'
import { record } from './record.mjs'
import {
  sample,
  reference,
  parse,
  move,
  dependency,
  repaired,
  locationCode,
  openReplay,
  KEY,
  MAX,
  LIMIT,
  addresses,
  FUND,
  PRICE,
} from './project.mjs'
import { view, paint, icon, btn, ib, pad, num, esc } from './view.mjs'
const $ = (q) => document.querySelector(q),
  app = $('#app'),
  dlg = $('#dialog')
let restoredView,
  project = sample(),
  saved = '',
  problem = '',
  preview = false,
  migrated = false,
  damaged = ''
const undo = [],
  redo = []
const s = {
  sel: 'b',
  at: { a: 2, b: 2 },
  linked: true,
  tab: 'Receipt',
  play: false,
  busy: false,
  error: null,
  result: null,
  get cut() {
    return project.cuts[project.active]
  },
  get count() {
    return Math.max(2, s.cut.rows.length)
  },
  get undo() {
    return undo.length
  },
  get redo() {
    return redo.length
  },
}
let worker,
  timeout,
  interval,
  toaster,
  drag,
  uses = 0
const copy = (o) => structuredClone(o)
function toast(msg) {
  clearTimeout(toaster)
  $('#toast').textContent = msg
  toaster = setTimeout(() => ($('#toast').textContent = ''), 3200)
}
function restore() {
  try {
    saved = localStorage.getItem(KEY) || ''
    if (saved) {
      project = parse(saved)
      if (JSON.parse(saved).version === 1) {
        localStorage.setItem(KEY + '.v1', saved)
        migrated = true
      }
    }
  } catch (e) {
    problem = 'Local project unavailable. ' + e.message
    damaged = saved
    preview = true
  }
  if (location.hash) {
    try {
      if (!location.hash.startsWith('#replay=')) throw Error('Unknown link format.')
      const replay = openReplay(location.hash)
      project = replay.project
      restoredView = replay.view
      preview = true
    } catch (e) {
      problem = 'Replay could not be loaded. ' + e.message
      history.replaceState(null, '', location.pathname)
    }
  }
  if (migrated && !preview) save()
}
function save() {
  if (preview) return
  try {
    if ((localStorage.getItem(KEY) || '') !== saved) throw Error('Another tab changed the project.')
    const raw = JSON.stringify(project)
    parse(raw)
    localStorage.setItem(KEY, raw)
    saved = raw
  } catch (e) {
    problem = 'Not saved. ' + e.message
    preview = true
  }
}
function render(reveal = false) {
  const focus = document.activeElement?.dataset?.do,
    slider = document.activeElement?.matches('.ruler')
  const scroll = $('.scroll')?.scrollLeft || 0
  app.innerHTML = view(s)
  paint(app)
  const notice =
    problem ||
    (preview
      ? 'Replay preview · Your saved project is unchanged.'
      : migrated
        ? 'Project upgraded. A v1 backup is saved on this device.'
        : '')
  if (notice)
    $('#notice').innerHTML =
      `<div class="noticeBar"><span>${esc(notice)}</span><div class="flex"></div>${damaged ? btn('backup', 'Download original', 'Download original', 'outline') : ''}${preview ? btn('adopt', 'Save this project', 'Save this project', 'outline') + btn('return', 'Close preview', 'Close preview', 'outline') : ib('dismiss', 'Dismiss', 'X')}</div>`
  $('.scroll').scrollLeft = scroll
  if (focus) app.querySelector('[data-do="' + CSS.escape(focus) + '"]')?.focus({ preventScroll: true })
  if (slider) $('.ruler')?.focus({ preventScroll: true })
  if (reveal) {
    const el = $('.selected') || $('.needle')
    if (el) {
      const box = el.getBoundingClientRect(),
        container = $('.scroll').getBoundingClientRect()
      if (box.left < container.left || box.right > container.right)
        $('.scroll').scrollLeft += box.x - container.x - (container.width - box.width) / 2
    }
  }
  app.dataset.state = s.busy ? 'running' : s.error ? 'error' : 'ready'
}
function resetHead() {
  s.at.a = s.at.b = s.count
  s.sel = 'b'
  s.linked = true
  s.tab = 'Receipt'
}
function stop() {
  clearInterval(interval)
  s.play = false
}
function terminate() {
  clearTimeout(timeout)
  worker?.terminate()
  worker = null
}
// Reuse the loaded VM module for responsive edits. Every message still
// creates two fresh clients. Superseding in-flight work discards the worker.
function simulate() {
  stop()
  if (s.busy || uses >= 12) terminate()
  s.busy = true
  s.result = null
  s.error = null
  render(true)
  const finish = (result) => {
    if (worker !== run) return
    clearTimeout(timeout)
    if (result.error) terminate()
    s.error = result.error || null
    s.busy = false
    if (result.a) s.result = result
    render(true)
    $('#live').textContent =
      s.error || 'Comparison ready. ' + (s.result.b.frames.at(-1)?.owner || 'No buyer') + ' in cut B.'
  }
  let run = null
  try {
    if (!worker) {
      worker = new Worker('./worker.js')
      uses = 0
    }
    run = worker
    uses++
    worker.onmessage = (e) => finish(e.data)
    worker.onerror = (e) => {
      e.preventDefault()
      finish({ error: 'Tevm worker failed. Reload the page or retry.' })
    }
    timeout = setTimeout(() => finish({ error: 'Simulation exceeded 15 seconds. Try a shorter cut.' }), 15000)
    worker.postMessage({ left: reference(), right: s.cut.rows })
  } catch (e) {
    finish({ error: 'Cannot start Tevm. ' + e.message })
  }
}
function change(next, position) {
  const valid = parse(JSON.stringify(next))
  undo.push(copy(project))
  if (undo.length > 50) undo.shift()
  redo.length = 0
  project = valid
  save()
  if (position === undefined) resetHead()
  else {
    s.sel = 'b'
    s.at.b = position
    if (s.linked) s.at.a = position
  }
  simulate()
}
function update(fn, position) {
  const next = copy(project)
  fn(next.cuts[next.active], next)
  change(next, position)
}
function historyStep(back) {
  const [source, dest] = back ? [undo, redo] : [redo, undo]
  if (!source.length) return
  dest.push(project)
  project = source.pop()
  save()
  resetHead()
  simulate()
}
function reorder(from, to) {
  const rows = s.cut.rows
  if (!rows[from] || !rows[to] || from === to) return
  update((c) => (c.rows = move(rows, from, to)), to + 1)
}
function seek(pos, k = s.sel, playback = false) {
  if (!playback) stop()
  s.sel = k
  const n = Math.max(0, Math.min(pos, s.linked ? s.count : k === 'a' ? 2 : s.cut.rows.length))
  s.at[k] = n
  if (s.linked) s.at.a = s.at.b = n
  render(true)
  $('#live').textContent = 'Frame ' + n + ', cut ' + k.toUpperCase()
}
function play() {
  if (s.play) {
    stop()
    render()
    return
  }
  if (!s.result || s.error) return
  const end = s.linked ? s.count : s.sel === 'a' ? 2 : s.cut.rows.length
  if (!end) return
  s.play = true
  if (s.at[s.sel] >= end) seek(0, s.sel, true)
  else render()
  interval = setInterval(() => {
    const n = s.at[s.sel] + 1
    if (n >= end) stop()
    seek(n, s.sel, true)
  }, 850)
}
function split() {
  if (s.cut.rows.length < 2) return
  const i = Math.min(s.cut.rows.length - 1, Math.max(1, s.at.b - 1))
  update((c) => (c.rows[i].split = !c.rows[i].split), i + 1)
}
function removeRow() {
  const i = s.at.b - 1
  if (!s.cut.rows[i]) return
  update(
    (c) => {
      c.rows.splice(i, 1)
      if (c.rows.length) c.rows[0].split = false
    },
    Math.min(i + 1, s.cut.rows.length - 1),
  )
}
// All editor commands use the same mutation path, whether invoked by
// pointer, shortcuts or touch. The reference is never part of the project.
function action(key) {
  const [op, a, b] = key.split('-'),
    n = s.at[s.sel]
  if (op === 'select') return seek(Number(b) + 1, a)
  if (op === 'tab') {
    s.tab = a
    s.hot = false
    return render()
  }
  if (op === 'hot') {
    s.hot = !s.hot
    return render()
  }
  if (op === 'undo' || op === 'redo') return historyStep(op === 'undo')
  if (op === 'start') return seek(0)
  if (op === 'end') return seek(s.count)
  if (op === 'prev' || op === 'next') return seek(n + (op === 'prev' ? -1 : 1))
  if (op === 'play') return play()
  if (op === 'link') {
    s.linked = !s.linked
    if (!s.linked) {
      s.at.a = Math.min(2, s.at.a)
      s.at.b = Math.min(s.cut.rows.length, s.at.b)
    }
    return seek(n)
  }
  if (op === 'earlier' || op === 'later') return reorder(s.at.b - 1, s.at.b - (op === 'earlier' ? 2 : 0))
  if (op === 'remove') return removeRow()
  if (op === 'swap')
    return reorder(
      Math.max(1, Math.min(s.at.b - 1, s.cut.rows.length - 1)),
      Math.max(0, Math.min(s.at.b - 2, s.cut.rows.length - 2)),
    )
  if (op === 'split') return split()
  if (op === 'repair') return update((c) => (c.rows = repaired(c.rows)))
  if (op === 'retry') return simulate()
  if (op === 'cancel') {
    terminate()
    s.busy = false
    s.error = 'Simulation cancelled. Your edits are intact.'
    return render()
  }
  if (op === 'dismiss') {
    problem = ''
    migrated = false
    return render()
  }
  if (op === 'return') {
    history.replaceState(null, '', location.pathname)
    location.reload()
    return
  }
  if (op === 'close') return dlg.close()
  if (s.play) {
    stop()
    render()
  }
  return menus(op, a)
}
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-do]')
  if (target && !target.disabled) action(target.dataset.do)
})
function keydown(e) {
  if (dlg.open || ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return
  const meta = e.ctrlKey || e.metaKey,
    key = e.key.toLowerCase()
  if (key === 'escape') {
    drag = null
    stop()
    render()
    return
  }
  if (meta && !['z', 'y'].includes(key)) return
  const sel = e.target.closest('[data-clip]')?.dataset.clip.split('-')
  if (e.altKey && ['arrowleft', 'arrowright'].includes(key)) {
    e.preventDefault()
    if ((sel?.[0] || s.sel) === 'a') return toast('Reference is locked. Edit cut B.')
    const from = sel ? Number(sel[1]) : s.at.b - 1
    reorder(from, from + (key === 'arrowleft' ? -1 : 1))
    $('.selected')?.focus({ preventScroll: true })
    return
  }
  if (key === ' ' && e.target.closest('button:not(.clip):not(.play)')) return
  const op = meta
    ? key === 'z' && !e.shiftKey
      ? 'undo'
      : 'redo'
    : {
        ' ': 'play',
        arrowleft: 'prev',
        arrowright: 'next',
        home: 'start',
        end: 'end',
        '?': 'help',
        delete: 'remove',
        e: 'edit',
        b: 'split',
        n: 'add',
        l: 'link',
      }[key]
  if (!op) return
  e.preventDefault()
  if (['remove', 'edit'].includes(op)) {
    if ((sel?.[0] || s.sel) === 'a') return toast('Reference is locked. Edit cut B.')
    if (sel) seek(Number(sel[1]) + 1, 'b')
    if (!s.cut.rows[s.at.b - 1]) return
  }
  if (op === 'add' && s.cut.rows.length >= MAX) return toast('Maximum 16 transactions per cut.')
  action(op)
  if (sel && ['prev', 'next', 'start', 'end'].includes(op))
    ($('.selected') || $('.ruler')).focus({ preventScroll: true })
}
document.addEventListener('keydown', keydown)
function hit(x) {
  const rect = $('.trackBody').getBoundingClientRect()
  return Math.max(0, Math.min(s.count - 1, Math.floor(((x - rect.left) * s.count) / rect.width)))
}
function scrub(x, k) {
  const rect = $('.trackBody').getBoundingClientRect()
  seek(x < rect.left + 12 ? 0 : hit(x) + 1, k)
}
app.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return
  if (s.play && (e.target.closest('[data-clip]') || e.target.closest('.ruler,.cell'))) stop()
  const clip = e.target.closest('[data-clip]'),
    cell = e.target.closest('.cell')
  if (clip) {
    const [k, i] = clip.dataset.clip.split('-')
    if (k === 'b') drag = { id: e.pointerId, start: e.clientX, i: +i }
  } else if (e.target.closest('.ruler') || cell) {
    drag = { id: e.pointerId, scrub: true, k: cell?.dataset.side || s.sel }
    scrub(e.clientX, drag.k)
  }
})
document.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  if (drag.scrub) {
    const target = hit(e.clientX) + 1
    if (target !== s.at[drag.k] || e.clientX < $('.trackBody').getBoundingClientRect().left + 12)
      scrub(e.clientX, drag.k)
    return
  }
  if (!drag.active && Math.abs(e.clientX - drag.start) < 5) return
  drag.active = true
  const scroll = $('.scroll'),
    r = scroll.getBoundingClientRect()
  if (e.clientX > r.right - 22) scroll.scrollLeft += 20
  if (e.clientX < r.left + 22) scroll.scrollLeft -= 20
  const to = Math.min(hit(e.clientX), s.cut.rows.length - 1)
  document.querySelectorAll('.b .cell').forEach((c) => c.classList.toggle('drop', +c.dataset.index === to))
  $('[data-clip="b-' + drag.i + '"]')?.classList.add('dragging')
})
document.addEventListener('pointerup', (e) => {
  if (!drag || drag.id !== e.pointerId) return
  const d = drag
  drag = null
  if (!d.active) return
  const to = Math.min(hit(e.clientX), s.cut.rows.length - 1)
  if (to !== d.i) reorder(d.i, to)
  else render()
})
document.addEventListener('pointercancel', () => {
  if (drag) {
    drag = null
    render()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && s.play) {
    stop()
    render()
  }
})
window.addEventListener('hashchange', () => location.reload())
restore()
resetHead()
if (restoredView) Object.assign(s, restoredView)
simulate()

function download(name, content, mime = 'application/json') {
  const a = document.createElement('a')
  a.download = name
  a.href = URL.createObjectURL(new Blob([content], { type: mime }))
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const menu = (key, label, symbol, hint = '', disabled = false) =>
  btn(
    key,
    label,
    icon(symbol, 18) +
      `<span>${esc(label)}${hint ? '<small>' + esc(hint) + '</small>' : ''}</span>` +
      icon('ChevronRight', 15),
    'menuItem',
    disabled,
  )
const actions = (key, title) =>
  `<div class="actions">${btn('close', 'Cancel', 'Cancel', 'outline')}${btn(key, title, title, 'primary')}</div>`
function alertForm(msg) {
  const warning = $('#warning')
  if (warning) {
    warning.textContent = msg
    warning.scrollIntoView({ block: 'nearest' })
  }
}
function modal(title, content, wide = false) {
  dlg.className = wide ? 'wide' : ''
  dlg.innerHTML = `<div class="dialogHead"><h2 id="dialogTitle">${esc(title)}</h2>${ib('close', 'Close', 'X')}</div><div class="contents">${content}<div id="warning" role="alert"></div></div>`
  if (!dlg.open) dlg.showModal()
  paint(dlg)
  dlg.scrollTop = 0
  const input = dlg.querySelector('[autofocus]')
  if (input) {
    input.focus()
    input.select?.()
  }
}
dlg.addEventListener('click', (e) => {
  if (e.target === dlg) {
    const r = dlg.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dlg.close()
  }
})
dlg.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.tagName === 'INPUT' && !e.target.readOnly) {
    e.preventDefault()
    dlg.querySelector('.actions .primary')?.click()
  }
})
function editRow(isNew) {
  const index = isNew ? s.cut.rows.length : s.at.b - 1,
    r = s.cut.rows[index]
  if (index < 0 || index >= MAX || (!isNew && !r)) return
  const nonceFor = (who) => s.cut.rows.slice(0, index).filter((x) => x.sender === who).length
  modal(
    isNew ? 'Add transaction' : 'Edit transaction',
    `
 <p>Cut B · Frame ${pad(index + 1)} · LastSeat.buy() · 1,000 wei</p>
 <label>Sender<select id="sender">${['Ada', 'Ben'].map((v) => `<option ${v === r?.sender ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
 <label>Sender nonce<input id="nonce" inputmode="numeric" type="number" required min="0" max="15" value="${r?.nonce ?? nonceFor('Ada')}"></label>
 <p id="expected"></p>
 ${index ? `<label class="check"><input type="checkbox" id="split" ${r?.split ? 'checked' : ''}> Start a new block here</label>` : ''}
 ${actions(isNew ? 'append' : 'apply', isNew ? 'Add transaction' : 'Save changes')}`,
  )
  const refresh = () =>
    ($('#expected').textContent =
      'Expected nonce ' + nonceFor($('#sender').value) + '. A gap will stop this run.')
  $('#sender').onchange = () => {
    $('#nonce').value = nonceFor($('#sender').value)
    refresh()
  }
  refresh()
}
function cutName(op) {
  const value = op === 'rename' ? s.cut.name : ''
  modal(
    op === 'rename' ? 'Rename cut' : op === 'clone' ? 'Duplicate cut' : 'New cut',
    `
 <label>Cut name<input autofocus id="name" maxlength="32" placeholder="Priority test" value="${esc(value)}"></label>
 ${op === 'new' ? '<label>Starting point<select id="base"><option>Reference</option><option>Empty</option></select></label>' : ''}
 ${actions('name-' + op, op === 'rename' ? 'Rename' : 'Create cut')}`,
  )
}
function replayDialog() {
  const url = location.href.split('#')[0] + locationCode(project, s)
  modal(
    'Share replay',
    `<p>Anyone with the link can rerun all ${project.cuts.length} saved cut${project.cuts.length === 1 ? '' : 's'}, including notes, and open this frame. The project stays in the URL fragment.</p>
 <label>Replay link<input id="replay" readonly value="${esc(url)}"></label>
 <p>Recipients need access to this build. For a different device or a long link, export a project file.</p>
 <div class="actions">${btn('download', 'Project file', icon('FileJson') + 'Project file', 'outline')}${btn('copy', 'Copy link', icon('Copy') + 'Copy link', 'primary')}</div>`,
  )
  $('#replay').onclick = (e) => e.target.select()
}
function divergenceDialog() {
  const d = s.result.diff
  modal(
    'First storage divergence',
    `<p>LastSeat.owner · slot 0 · after each shared frame</p>${
      d
        ? `
 <h3>Frame ${pad(d.frame)}</h3><p>The first successful purchase writes the buyer’s address to the owner word. Reverted calls leave it unchanged.</p>
 ${['a', 'b'].map((k) => `<div class="readout"><b>${k.toUpperCase()} · ${s.result[k].frames[d.frame - 1].owner}</b><code class="hex">${k === 'a' ? d.left : d.right}</code></div>`).join('')}
 ${btn('jump', 'Go to first divergence', 'Go to frame ' + pad(d.frame) + icon('ArrowRight'), 'primary')}`
        : `<p>${s.cut.rows.length ? 'The owner word is identical in all shared frames. Extra frames are excluded.' : 'Cut B is empty. Add a transaction to compare storage.'}</p>`
    }`,
  )
}
let pending
$('#file').onchange = async (e) => {
  const file = e.target.files[0]
  e.target.value = ''
  if (!file) return
  try {
    if (file.size > LIMIT) throw Error('File exceeds the 24 KiB limit.')
    pending = parse(new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()))
    modal(
      'Open project?',
      `<p>${pending.cuts.length} cut(s) · ${esc(pending.cuts[pending.active].name)} · ${pending.cuts[pending.active].rows.length} transactions</p>
   <p>This replaces the current project. Undo restores it during this visit.</p>${actions('open', 'Open project')}`,
    )
  } catch (err) {
    modal(
      'Import failed',
      `<p>${esc(err.message)}</p><p>The current project is unchanged.</p>${menu('import', 'Choose another file', 'Upload')}`,
    )
  }
}
function expandedScreen(side) {
  const screen = app.querySelector('#screen-' + side).cloneNode(true)
  screen.removeAttribute('id')
  screen.querySelector('.screenTop').remove()
  return screen.outerHTML
}
function menus(op, a) {
  const cut = s.cut
  switch (op) {
    case 'project':
      return modal(
        'The Last Seat',
        `
 <p>One seat, two buyers. Drag a purchase in cut B or swap the order. Select any clip to inspect its Tevm receipt.</p>
 ${menu('cuts', 'Manage cuts', 'Clapperboard', project.cuts.length + ' of 8 · ' + cut.name)}
 ${menu('import', 'Import project', 'Upload', 'Cutroom JSON · up to 24 KiB')}
 ${menu('sample', 'Load sample', 'RotateCcw', 'Restore the original comparison')}
 ${menu('setup', 'Simulation details', 'Box', 'Genesis, execution and gas')}
 ${menu('help', 'Keyboard shortcuts', 'Keyboard')}
 ${menu('localData', 'Local data', 'HardDrive', 'Backups and cleanup')}
 <p>${preview ? 'Preview only · edits stay in memory.' : 'Changes save in this browser. Undo lasts until reload.'}</p>`,
      )
    case 'localData': {
      try {
        const backup = localStorage.getItem(KEY + '.previous'),
          legacy = localStorage.getItem(KEY + '.v1')
        return modal(
          'Local data',
          `<p>Export a copy before clearing this browser. Cutroom uses only this origin’s project, previous project and upgrade backup.</p>
      ${menu('download', 'Download current project', 'Download')}
      ${backup ? menu('previous', 'Download previous data', 'Save', 'Raw contents before replacement') : ''}
      ${legacy ? menu('legacy', 'Download v1 backup', 'Save', 'Original project before migration') : ''}
      ${menu('forget', 'Clear local data', 'Trash2')}`,
        )
      } catch {
        return modal(
          'Local data',
          '<p>Storage is unavailable. Export a project to keep your work.</p>' +
            menu('download', 'Download current project', 'Download'),
        )
      }
    }
    case 'previous':
    case 'legacy': {
      const original = localStorage.getItem(KEY + (op === 'legacy' ? '.v1' : '.previous'))
      if (original) download('last-seat-' + op + '.json', original)
      else alertForm('Backup unavailable. Another tab may have cleared it.')
      return
    }
    case 'forget':
      return modal(
        'Clear local data?',
        `<p>Remove this browser’s Cutroom project and backups, then open the sample. This cannot be undone.</p>${actions('confirmClear', 'Clear local data')}`,
      )
    case 'confirmClear': {
      try {
        for (const suffix of ['', '.v1', '.previous']) localStorage.removeItem(KEY + suffix)
        history.replaceState(null, '', location.pathname)
        location.reload()
      } catch {
        alertForm('Storage is unavailable in this browser.')
      }
      return
    }
    case 'reset':
    case 'sample':
      dlg.close()
      change(sample())
      toast('Sample restored · Undo to go back')
      return
    case 'import':
      return $('#file').click()
    case 'open':
      if (pending) {
        dlg.close()
        change(pending)
        pending = null
        toast('Project opened')
      }
      return
    case 'export':
      return modal(
        'Export',
        `
 ${menu('download', 'Project file', 'FileJson', 'All cuts and notes · JSON')}
 ${menu('note', 'Decision record', 'FileText', s.result?.b ? 'Annotate this comparison · Markdown' : 'Complete a run to export', !s.result?.b)}
 ${menu('import', 'Import project', 'Upload')}`,
      )
    case 'note':
      return modal(
        'Decision record',
        `<p>Reference vs. ${esc(cut.name)} · Includes inputs, receipts, logs, balances, and the first divergent storage word.</p>
 <label>Decision note<textarea maxlength="600" id="note" rows="5" placeholder="What does the change in order explain?">${esc(cut.note)}</textarea></label>
 <div class="actions">${btn('saveNote', 'Save note', 'Save note', 'outline')}${btn('record', 'Download record', icon('Download') + 'Download record', 'primary')}</div>`,
      )
    case 'record':
    case 'saveNote': {
      const note = $('#note').value
      if (op === 'record')
        download('last-seat-decision.md', record({ ...cut, note }, s.result), 'text/markdown')
      dlg.close()
      if (cut.note !== note) update((c) => (c.note = note), s.at.b)
      toast(op === 'record' ? 'Decision record exported' : 'Note saved')
      return
    }
    case 'download':
      download('last-seat.cutroom.json', JSON.stringify(project))
      dlg.close()
      return
    case 'backup':
      return download('cutroom-original.txt', damaged, 'text/plain')
    case 'adopt':
      return modal(
        'Save this project?',
        `<p>Replace the local project with this one. A copy of the previous data will be kept in this browser.</p>${actions('confirmSave', 'Save and replace')}`,
      )
    case 'confirmSave': {
      try {
        const prev = localStorage.getItem(KEY)
        if (prev) localStorage.setItem(KEY + '.previous', prev)
        localStorage.setItem(KEY, JSON.stringify(project))
        saved = JSON.stringify(project)
        history.replaceState(null, '', location.pathname)
        damaged = ''
        problem = ''
        preview = false
        migrated = false
        dlg.close()
        render()
        toast('Project saved locally')
      } catch (e) {
        alertForm('Cannot save here. Export the project instead. ' + e.message)
      }
      return
    }
    case 'share':
      return replayDialog()
    case 'copy': {
      const el = $('#replay')
      el.select()
      try {
        const attempt = navigator.clipboard.writeText(el.value)
        attempt
          .then(() => {
            if (el.isConnected) {
              dlg.close()
              toast('Replay link copied')
            }
          })
          .catch(() => {
            if (el.isConnected) alertForm('Copy the selected link manually.')
          })
      } catch {
        alertForm('Copy the selected link manually.')
      }
      return
    }
    case 'cuts':
      return modal(
        'Manage cuts',
        `<p>A is the locked reference. Switch the editable cut in B.</p>
 <div class="cutList">${project.cuts.map((c, i) => menu('switch-' + i, c.name, i === project.active ? 'CircleCheck' : 'Film', c.rows.length + ' transactions' + (dependency(c.rows) ? ' · nonce error' : ''))).join('')}</div>
 ${menu('new', 'New cut', 'Plus', 'Start from the reference or an empty timeline', project.cuts.length >= 8)}
 ${menu('clone', 'Duplicate cut', 'Copy', '', project.cuts.length >= 8)}
 ${menu('rename', 'Rename cut', 'Pencil')}
 ${menu('delete', 'Delete cut', 'Trash2', '', project.cuts.length === 1)}`,
      )
    case 'switch':
      dlg.close()
      if (+a !== project.active) update((_, p) => (p.active = +a))
      return
    case 'delete':
      return modal(
        'Delete cut?',
        `<p>Delete ${esc(cut.name)} and its note? You can undo this during this visit.</p>${actions('confirmDelete', 'Delete cut')}`,
      )
    case 'confirmDelete':
      dlg.close()
      update((_, p) => {
        p.cuts.splice(p.active, 1)
        p.active = 0
      })
      return
    case 'new':
    case 'clone':
    case 'rename':
      return cutName(op)
    case 'name': {
      const name = $('#name').value.trim()
      try {
        update((c, p) => {
          if (a === 'rename') c.name = name
          else
            p.active =
              p.cuts.push(
                a === 'clone'
                  ? { ...copy(c), name }
                  : { name, rows: $('#base').value === 'Empty' ? [] : reference(), note: '' },
              ) - 1
        })
        dlg.close()
      } catch (e) {
        alertForm(e.message)
      }
      return
    }
    case 'add':
    case 'edit':
      return editRow(op === 'add')
    case 'append':
    case 'apply': {
      if (!$('#nonce').checkValidity()) return alertForm('Use a whole nonce from 0 to 15.')
      const r = {
        sender: $('#sender').value,
        nonce: $('#nonce').valueAsNumber,
        split: !!$('#split')?.checked,
      }
      const n = op === 'append' ? cut.rows.length + 1 : s.at.b
      update((c) => (c.rows[n - 1] = r), n)
      dlg.close()
      return
    }
    case 'diff':
      return divergenceDialog()
    case 'jump':
      dlg.close()
      s.linked = true
      s.tab = 'State'
      return seek(s.result.diff.frame, 'b')
    case 'expand': {
      const total = a === 'a' ? 2 : cut.rows.length,
        n = Math.min(s.at[a], total)
      modal(
        a === 'a' ? 'A · Reference' : 'B · ' + cut.name,
        `<div id="stage">${expandedScreen(a)}</div>
   <label>Frame ${pad(n)} / ${pad(total)}<input type="range" id="scrub" value="${n}" min="0" max="${total}"></label>`,
        true,
      )
      $('#scrub').oninput = (e) => {
        seek(+e.target.value, a)
        $('#stage').innerHTML = expandedScreen(a)
        paint($('#stage'))
        e.target.parentElement.firstChild.textContent = 'Frame ' + pad(s.at[a]) + ' / ' + pad(total)
      }
      return
    }
    case 'setup':
      return modal(
        'Local Tevm simulation',
        `
 <p>Each run starts two isolated memory clients. Both have one unclaimed seat. The first successful buy() pays ${num(PRICE)} wei. A later purchase reverts with Taken(address) and still uses gas and a nonce.</p>
 <h3>Funded genesis</h3><p>${num(FUND)} synthetic wei per buyer · nonce 0 · LastSeat starts at 0 wei.</p>
 ${Object.entries(addresses)
   .map(([k, v]) => `<div>${k}<code class="hex">${v}</code></div>`)
   .join('')}
 <h3>Execution</h3><p>Tevm builds blocks in clip order. Each impersonated call has a 100,000 gas limit and zero tip. The base fee comes from the parent block. A split starts the next block before the selected purchase.</p>
 <p>Receipt status, logs, gas and state come from Tevm. Each waveform bar represents one opcode. Its height combines compressed gas cost, total gas and a decorative pattern. See Gas for exact costs. The scenery is illustrative. No wallet or external network is involved.</p>
 ${menu('help', 'Keyboard shortcuts', 'Keyboard')}`,
      )
    case 'help':
      return modal(
        'Keyboard shortcuts',
        `<p>Click a clip to select it. Drag in B to reorder, or use these keys. Cut A stays locked.</p>
 <dl>${[
   ['Play or pause', 'Space'],
   ['Step one frame', '←  →'],
   ['First or last frame', 'Home  End'],
   ['Move purchase in B', 'Alt + ← / →'],
   ['Link playheads', 'L'],
   ['Add or edit in B', 'N  E'],
   ['Split or join block', 'B'],
   ['Remove from B', 'Delete'],
   ['Undo / redo', 'Ctrl / ⌘ + Z / ⇧Z'],
   ['Cancel or close', 'Esc'],
   ['Show shortcuts', '?'],
 ]
   .map(([label, k]) => `<div class="pair"><dt>${label}</dt><dd><kbd>${k}</kbd></dd></div>`)
   .join('')}</dl>
 <p>On touchscreens, use Swap order or drag a clip. Scroll longer timelines from an empty lane.</p>`,
      )
  }
}
