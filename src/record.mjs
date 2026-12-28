import { addresses, FUND, PRICE, reference } from './project.mjs'
const safe = (s) => s.replace(/[^\p{Letter}\p{Number} .,\n-]/gu, (c) => '&#' + c.codePointAt(0) + ';')
export function record(cut, { a, b, diff }) {
  if (!a || !b) throw Error('Run both cuts before exporting a decision.')
  const end = (reel) => reel.frames.at(-1)?.owner || 'No buyer'
  const sections = [
    '# The Last Seat — decision record',
    'Reference winner — ' + end(a) + '  \n' + safe(cut.name) + ' winner — ' + end(b),
    '## Analyst note',
    cut.note ? safe(cut.note) : 'No note supplied.',
    '## Model inputs',
    'Synthetic LastSeat v1 on Tevm memory-client 1.0.0-next.148. Each buyer starts at nonce 0 with ' +
      FUND +
      ' wei in each fresh client. Each buy() sends ' +
      PRICE +
      ' wei with a 100000 gas limit and zero tip. Only the first valid purchase can claim the seat.',
    Object.entries(addresses)
      .map(([name, addr]) => '- ' + name + ' — ' + addr)
      .join('\n'),
    '## First storage divergence',
    diff
      ? 'Frame ' + diff.frame + ', LastSeat slot 0  \nA — ' + diff.left + '  \nB — ' + diff.right
      : 'No different owner word in shared frames. Unmatched frames are excluded.',
  ]
  for (const [name, reel, rows] of [
    ['Reference', a, reference()],
    [cut.name, b, cut.rows],
  ]) {
    sections.push(
      '## ' + safe(name),
      'Order — ' +
        (rows.map((r) => (r.split ? '[new block] ' : '') + r.sender + ' n' + r.nonce).join(' → ') || 'empty'),
      '### Tevm observations',
      [
        '| Frame | Block | Sender | Nonce | Status | Event or error | Gas | Owner |',
        '|---|---|---|---|---|---|---|---|',
        ...reel.frames.map(
          (f, i) =>
            '| ' +
            [
              i + 1,
              f.block,
              f.sender,
              f.nonce,
              f.status ? 'Success' : 'Reverted',
              f.error
                ? 'Taken(' + f.error.argument + ')'
                : 'Sold(' + f.logs[0].buyer + ', ' + f.logs[0].price + ')',
              f.gas,
              f.owner,
            ].join(' | ') +
            ' |',
        ),
      ].join('\n'),
      'Genesis and frame details, including raw calldata, output, logs, balances in wei, nonces and storage',
      '```json\n' + JSON.stringify(reel, null, 2) + '\n```',
    )
  }
  return sections.join('\n\n') + '\n'
}
