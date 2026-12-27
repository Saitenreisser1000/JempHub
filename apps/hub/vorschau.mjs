// Kleiner Vorschau-Server mit denselben Regeln wie deploy/nginx/jemphub.conf.
//   node vorschau.mjs dist --port 4173 [--alt]   --alt: Verhalten der bisherigen nginx-Seite (alles Unbekannte → Startseite)
import { readFile, stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, resolve, sep } from 'node:path'
const wurzel = resolve(process.argv[2] ?? 'dist'), alt = process.argv.includes('--alt')
const port = Number(process.argv[process.argv.indexOf('--port') + 1]) || 4173
const TYP = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' }
createServer(async (q, a) => {
  let p, status = 200
  try { p = decodeURIComponent(new URL(q.url, 'http://x').pathname) } catch { a.writeHead(400).end(); return }
  let f = resolve(wurzel, `.${p}`)
  if (f !== wurzel && !f.startsWith(wurzel + sep)) { a.writeHead(403).end(); return }
  const art = async (x) => { try { const s = await stat(x); return s.isDirectory() ? 'ordner' : 'datei' } catch { return null } }
  if (await art(f) === 'ordner') {
    if (!p.endsWith('/')) { a.writeHead(301, { Location: `${p}/` }).end(); return }
    f = resolve(f, 'index.html')
  }
  if (await art(f) !== 'datei') {
    if (alt) f = resolve(wurzel, 'index.html')
    else if (/^\/blog\/[^/]+\/?$/.test(p)) f = resolve(wurzel, 'blog/artikel/index.html')
    else { f = resolve(wurzel, '404.html'); status = 404 }
  }
  a.writeHead(status, { 'Content-Type': TYP[extname(f)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' }).end(await readFile(f))
}).listen(port, '127.0.0.1', () => console.log(`JempHub-Vorschau: http://127.0.0.1:${port}`))
