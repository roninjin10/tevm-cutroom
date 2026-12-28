import { build } from 'esbuild'
import { mkdirSync, copyFileSync, rmSync } from 'node:fs'
rmSync('dist', { recursive: true, force: true })
mkdirSync('dist')
const settings = {
  bundle: true,
  platform: 'browser',
  target: 'es2022',
  minify: true,
  legalComments: 'external',
  logLevel: 'info',
}
await Promise.all([
  build({
    ...settings,
    entryPoints: ['src/worker.mjs'],
    inject: ['src/globals.mjs'],
    outfile: 'dist/worker.js',
  }),
  build({ ...settings, entryPoints: ['src/main.mjs'], outfile: 'dist/main.js' }),
])
for (const f of ['index.html', 'style.css', 'mark.svg']) copyFileSync('src/' + f, 'dist/' + f)
copyFileSync(
  'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2',
  'dist/inter.woff2',
)
copyFileSync(
  'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
  'dist/mono.woff2',
)
for (const [pkg, file] of [
  ['@fontsource-variable/inter', 'inter'],
  ['@fontsource/ibm-plex-mono', 'mono'],
  ['lucide', 'icons'],
])
  copyFileSync('node_modules/' + pkg + '/LICENSE', 'dist/' + file + '-license.txt')
