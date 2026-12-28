import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { pathToFileURL } from 'node:url'
export function serve(port = 0) {
  const server = createServer(async (req, res) => {
    try {
      const name = req.url.split('?')[0].slice(1) || 'index.html'
      if (!/^[\w-]+\.[\w.-]+$/.test(name) || name.includes('..')) throw Error()
      const data = await readFile(new URL('../dist/' + name, import.meta.url))
      res.writeHead(200, {
        'content-type':
          {
            '.html': 'text/html; charset=utf-8',
            '.js': 'application/javascript',
            '.css': 'text/css',
            '.woff2': 'font/woff2',
            '.svg': 'image/svg+xml',
          }[extname(name)] || 'text/plain',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      })
      res.end(data)
    } catch {
      res.writeHead(404).end('Not found')
    }
  })
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)))
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = await serve(Number(process.env.PORT || 4173))
  console.log('Cutroom at http://127.0.0.1:' + s.address().port)
}
