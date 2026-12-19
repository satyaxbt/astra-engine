// Rebuild on refresh. Serve only the known HTML exports on loopback.
import http from 'node:http'
import { buildPage, pages } from './build.js'

const port = Number(process.env.PORT ?? 4173)
const server = http.createServer(async (req, res) => {
  const name = req.url.split('?')[0].replace(/^\/$/, '/index.html')
  const page = pages.find((id) => name === '/' + id + '.html')
  if (!page || req.method !== 'GET') return res.writeHead(404).end()
  try {
    const html = await buildPage(page)
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    res.end(html)
  } catch (error) {
    console.error(error.message)
    res
      .writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      .end('Build failed. Check your terminal.')
  }
})
server.on('error', (error) => {
  console.error(
    error.code === 'EADDRINUSE' ? 'Port in use. Set PORT and try again.' : error.message,
  )
  process.exitCode = 1
})
server.listen(port, '127.0.0.1', () =>
  console.log('ASTRA • http://127.0.0.1:' + server.address().port + ' • Refresh after edits'),
)
