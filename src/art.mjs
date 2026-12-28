// Original low-resolution scenery. The palette follows the observed occupant.
// Each stamped pixel is intentional, including the shadows in the hood and satchel.
const sprite = [
  '                #######             ',
  '            ####5555444###          ',
  '          ##56666666555443##        ',
  '         #566555555555444433#       ',
  '        #56555544555544444333#      ',
  '       #655544444455544444333#      ',
  '      #65554444444444444443332#     ',
  '     #655554444444444444433332#     ',
  '    #6555555555554444444333332#     ',
  '    #6555666666555544443333332#     ',
  '   #66654433334565554443333322#     ',
  '   #65332111112345655433333222#     ',
  '  #65321.......123455543332222#     ',
  '  #5521..........1245543332221#     ',
  '  #541...ww....ww..24443332221#     ',
  '  #531...ww....ww..2433332221#      ',
  '  #431...yy....yy..2333222221#      ',
  '   #32.............232221111#       ',
  '   #221...........12211####    #### ',
  '    #123322111112233345543#####665# ',
  '     #655554444455555444335555554#  ',
  '     #4566666665555544332214433332# ',
  '    #763445555444433332211#2222111# ',
  '    #64yya33333333bsa22221######### ',
  '   #65ayay5444444bsb3333221#        ',
  '   #54#ra#544443bsb333433221#       ',
  '  #54#453334443bsb3334433221#       ',
  '  #53#55333333bsb333#55333221#      ',
  '  #32#5443333bsb3332#44433321#      ',
  '  #1#4444333bsb3322#bab#333321#     ',
  '  ##3444443bsb3322#asaa#333221#     ',
  '   #233334bbbbbbbb#raa#3322221#     ',
  '  #333322#asssssab#rr#33322211#     ',
  '  #43222#brryayrrb###332222111#     ',
  ' #432221#brrryrrrb#3332221111#      ',
  ' #322111#brrrrrrrb#32211111##       ',
  ' #11#####bbbbbbbbb#####1###         ',
  '  ## #aaarr#   #raaar# #            ',
  '    #abbbbr#  #abbbbr#              ',
  '   #rrrbbb#   #rrrbbb#              ',
  '   ########   ########              ',
]
const crown = [
  '      w      ',
  '     wyh     ',
  'w    yya    w',
  'yy  wyyya  wy',
  'yya yyyya wya',
  'ayyyyyyyyyyya',
  ' eaaaaaaaaae ',
  ' wyyyyyyyyya ',
  ' aaaaaaaaaae ',
]
const colors = {
  Ada: ['#281d53', '#5b428d', '#9666c1', '#e899ef', '#ffd5fa', '#fff7fc'],
  Ben: ['#0c2e40', '#125565', '#148486', '#2bc7ad', '#81f5c0', '#dcffe1'],
  empty: ['#212032', '#363953', '#4a4c69', '#747a94', '#a1a3be', '#eeeeff'],
}
function stamp(ctx, pattern, x, y, who) {
  const p = colors[who]
  const palette = {
    '#': '#100f26',
    '.': '#100d20',
    1: '#1e1932',
    2: p[0],
    3: p[1],
    4: p[2],
    5: p[3],
    6: p[4],
    7: p[5],
    w: '#fffcbb',
    y: '#ffdc64',
    a: '#f59539',
    e: '#b55426',
    h: '#ffb335',
    b: '#391d34',
    r: '#8c402e',
    s: '#e48d4a',
  }
  pattern.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v !== ' ') {
        ctx.fillStyle = palette[v]
        ctx.fillRect(i + x, j + y, 1, 1)
      }
    }),
  )
}
const palettes = {
  Ada: {
    sky: ['#191439', '#472675', '#8950b9', '#e380b6', '#ffbd8f', '#fff1b7'],
    glow: '#ff9b61',
    sun: '#fff6be',
    water: ['#feae93', '#b36fc3', '#744ca6', '#372c68'],
    clouds: ['#a069cf', '#cf7fd3', '#ec94cd', '#ffbeae'],
    peaks: [
      ['#bf70ad', '#ee97ba'],
      ['#9955ad', '#c374c7'],
      ['#6a3c94', '#9053aa'],
      ['#432673', '#623588'],
    ],
    trees: ['#3b2267', '#28194d', '#170f34', '#0c0a1e'],
    rock: ['#120e23', '#261636', '#4b295b', '#764287', '#ba71c3', '#fec597'],
  },
  Ben: {
    sky: ['#071d37', '#10395b', '#116985', '#39aaac', '#96e5c5', '#fff1ab'],
    glow: '#9dffbd',
    sun: '#fffdda',
    water: ['#9ce5b9', '#3fa9aa', '#1e788e', '#14416a'],
    clouds: ['#227798', '#31a5b5', '#5ac8b6', '#a4ead2'],
    peaks: [
      ['#41a6a1', '#81ccb1'],
      ['#25828b', '#51acaa'],
      ['#195975', '#257e86'],
      ['#153956', '#1f5b6b'],
    ],
    trees: ['#0c424e', '#0b303e', '#091d2a', '#060f1b'],
    rock: ['#080f1e', '#10283a', '#174752', '#23766c', '#57bc85', '#fff49d'],
  },
}
const scenes = new Map()
export function draw(canvas, who, side, small = false) {
  if (small) {
    canvas.width = 30
    canvas.height = 24
    stamp(
      canvas.getContext('2d'),
      sprite.slice(0, 23).map((s) => s.slice(0, 31)),
      -1,
      1,
      who,
    )
    return
  }
  const variant = who || side
  const key = variant + !!who
  if (!scenes.has(key)) scenes.set(key, landscape(variant, who))
  const scene = scenes.get(key)
  canvas.width = scene.width
  canvas.height = scene.height
  canvas.getContext('2d').drawImage(scene, 0, 0)
}
function landscape(variant, who) {
  const canvas = document.createElement('canvas')
  const w = 288,
    h = 114
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d'),
    p = palettes[variant]
  let seed = variant === 'Ada' ? 10297 : 115,
    moon = variant === 'Ben'
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const int = (n) => Math.floor(rand() * n)
  const rect = (x, y, dx, dy, fill) => {
    c.fillStyle = fill
    c.fillRect(Math.floor(x), Math.floor(y), Math.floor(dx), Math.floor(dy))
  }
  function gradient(y, bottom, list) {
    const gr = c.createLinearGradient(0, y, 0, bottom)
    list.forEach((v, i) => gr.addColorStop(i / (list.length - 1), v))
    rect(0, y, w, bottom - y, gr)
  }
  const sx = 139,
    sy = 53
  gradient(0, 77, p.sky)
  function glow(x, y, size, color, alpha) {
    const gr = c.createRadialGradient(x, y, 0, x, y, size)
    gr.addColorStop(0, color)
    gr.addColorStop(1, color + '00')
    c.globalAlpha = alpha
    rect(x - size, y - size, size * 2, size * 2, gr)
    c.globalAlpha = 1
  }
  glow(sx, sy, 79, p.glow, 0.53)
  glow(sx, sy, 32, p.glow, 0.66)
  function star(x, y, col) {
    rect(x - 1, y, 3, 1, col)
    rect(x, y - 2, 1, 5, col)
  }
  for (let i = 0; i < 144; i++) {
    const x = int(w),
      y = int(48)
    c.globalAlpha = 0.25 + rand() * 0.75
    if (i % 26 === 3) star(x, y, p.sun)
    else rect(x, y, 1, 1, i % 2 ? p.sun : '#ffffff')
  }
  c.globalAlpha = 1
  for (let i = 0; i < 32; i++) {
    const x = moon ? 142 : 100
    c.globalAlpha = (32 - i) / 40
    rect(x + i, 24 - i * 0.46, 2, 1, '#fffeef')
  }
  c.globalAlpha = 1
  // Bands of high broken cloud with a lit lower edge.
  for (let i = 0; i < 32; i++) {
    const x = int(329) - 39,
      y = 17 + int(43)
    if (x > 75 && x < 210 && y < 46) continue
    const col = Math.min(2, Math.floor((y - 17) / 13))
    c.globalAlpha = 0.32 + rand() * 0.4
    const width = 10 + int(44)
    rect(x, y, width, 1, p.clouds[col + 1])
    for (let j = 0; j < 8; j++) {
      const size = int(width / 2),
        rise = 1 + int(4)
      rect(x + int(width - size), y - rise, size, rise, p.clouds[col])
    }
    rect(x + width - 10, y + 2, 8 + int(10), 1, p.clouds[col + 1])
  }
  c.globalAlpha = 1
  for (let y = -13; y <= 13; y++) {
    const d = Math.round(Math.sqrt(13.1 ** 2 - y * y))
    rect(sx - d, sy + y, d * 2 + 1, 1, p.sun)
  }
  for (let i = 0; i < 8; i++) rect(sx - 31 + int(46), 56 + int(9), 9 + int(25), 1, p.sky[4])
  // Layered ridges, with stepped facets on their sunward sides.
  for (let layer = 0; layer < 4; layer++) {
    let y = 0,
      noise = 0,
      prev = 0
    const peaks = p.peaks[layer],
      line = []
    for (let x = 0; x < w; x++) {
      const d = Math.abs(x - sx)
      noise = noise * 0.87 + rand() * 1.8 - 0.9
      const phase = layer * 17 + (moon ? 12 : 0)
      const ridge = Math.abs(Math.sin((x + phase * 3) * 0.065) * 7 + Math.sin((x + phase) * 0.092) * 5)
      prev = y
      y = Math.min(
        75,
        Math.round(66 + layer * 4.7 - (0.22 + layer * 0.016) * d - ridge * Math.min(1, d / 42) + noise),
      )
      line.push(y)
      rect(x, y, 1, 77 - y, peaks[0])
      if ((prev - y) * (sx - x) < 0) rect(x, y, 1, 1 + int(5 - layer), peaks[1])
    }
    for (let x = 1; x < w - 1; x++)
      if (line[x] < line[x - 1] && line[x] <= line[x + 1]) {
        const dir = Math.sign(sx - x)
        for (let i = 0; i < int(9); i++) rect(x + dir * i, line[x] + i * 1.3, 1, 1 + int(3), peaks[1])
      }
  }
  gradient(76, h, p.water)
  for (let i = 0; i < 430; i++) {
    const x = int(w),
      y = 76 + int(37)
    c.globalAlpha = rand() * 0.48
    rect(x, y, 1 + int(16), 1, p.water[int(4)])
  }
  for (let i = 0; i < 110; i++) {
    const y = int(36)
    c.globalAlpha = rand() * 0.83
    rect(sx - 4 + (rand() - 0.5) * (12 + y * 1.3), y + 76, 1 + int(10), 1, p.sun)
  }
  c.globalAlpha = 1
  function pine(x, y, height, col) {
    rect(x, y - height, 1, height, col)
    for (let j = 2; j < height - 2; j++) {
      const span = Math.floor((0.125 + 0.1 * rand()) * j)
      rect(x - span, y - height + j, span * 2 + 1, 1, col)
      if (j % 4 === 0) rect(x - span - 1, y - height + j + 1, span * 2 + 3, 1, col)
    }
  }
  for (let j = 0; j < 3; j++) {
    for (let x = 0; x < w; x++) {
      let d = Math.abs(x - sx)
      if (d < 36 + j * 21) continue
      const y = 78 + 5 * j - Math.floor((d - 35 - j * 20) * 0.23 + Math.sin(x * 0.11) * 3)
      rect(x, y, 1, 80 + j * 7 - y, p.trees[j])
      if (rand() < 0.52) pine(x, y + 1, (4 + int(11)) * (j + 1) * 0.7, p.trees[j])
    }
  }
  for (const [x, y, size] of [
    [2, 103, 80],
    [21, 104, 61],
    [31, 108, 45],
    [56, 117, 46],
    [78, 115, 31],
    [102, 117, 26],
    [110, 119, 29],
    [263, 96, 50],
    [282, 95, 82],
    [244, 100, 35],
  ])
    pine(x, y, size, p.trees[3])
  const rock = p.rock
  for (let x = 0; x < w; x++) {
    const base =
      x < 150
        ? 99 + 0.21 * (x - 45)
        : 95 + Math.max(0, 170 - x) * 0.77 + Math.sin(x * 0.12) * 1.5 - Math.max(0, x - 234) * 0.155
    const y = Math.round(base + rand() * 1.6)
    rect(x, y, 1, 30, rock[0])
    rect(x, y, 1, 3 + int(6), rock[1])
    if (x % 4 === 0) rect(x - 3, y + 2, 4, 1 + int(5), rock[2])
    rect(x, y - 1, 1, 2 + int(3), rock[3])
    rect(x, y - 2, 1, 1 + int(3), rock[4])
    if (rand() < 0.52) rect(x, y - 2 - int(4), 1, 5, rock[3])
    if (rand() < 0.18) rect(x, y - 3 - int(5), 2, 1, rock[5])
  }
  for (let i = 0; i < 40; i++) {
    const x = 146 + int(142),
      y = 42 + int(59)
    if (i % 7 === 0) {
      glow(x, y, 5, '#ffd269', 0.44)
      star(x, y, '#ffe89a')
    } else rect(x, y, 1, 1, i % 2 ? rock[5] : '#fffbc2')
  }
  if (who) {
    rect(180, 94, 38, 2, rock[0])
    stamp(c, sprite, 184, 54, variant)
    stamp(c, crown, 194, 40, variant)
    glow(200, 44, 11, '#ffdf68', 0.17)
  }
  return canvas
}
