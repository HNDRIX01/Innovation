import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { parseRecipient } from '../src/recipient.js'
import { ChannelError } from './channels.mjs'

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon',
}
const LOCAL = /^(127\.0\.0\.1|localhost):\d+$/

async function readJson(req) {
  let text = ''
  for await (const chunk of req) {
    text += chunk
    if (text.length > 2000) throw new ChannelError('Demande trop longue.')
  }
  try { return JSON.parse(text) ?? {} } catch { throw new ChannelError('Demande illisible.') }
}

// Serves the built page and, if the team filled .env, sends real codes. It
// only answers this computer, and only sends the two fixed messages of
// text.mjs, up to a small limit per run. Codes and recipients are never logged.
export function createApp({ dist, channels = [], limit = 5, log = () => {} }) {
  let used = 0
  const summary = () => ({ channels: channels.map((c) => c.id), limit, left: Math.max(0, limit - used) })

  async function api(req, path) {
    if (req.method === 'GET' && path === '/api/delivery') return summary()
    if (req.method !== 'POST') return null
    const body = await readJson(req)
    const channel = channels.find((c) => c.id === body.channel)
    if (!channel) throw new ChannelError('Ce mode d’envoi n’est pas configuré.')
    if (path === '/api/delivery/check') return { message: await channel.check() }
    if (path === '/api/delivery/status') return channel.status(String(body.id ?? ''))
    if (path !== '/api/delivery/send') return null

    const to = parseRecipient(channel.id, body.to)
    if (!to || !/^\d{6}$/.test(body.code)) throw new ChannelError('Destinataire ou code incorrect.')
    if (used >= limit) throw new ChannelError(`La limite de ${limit} envois est atteinte. Relancez npm start pour continuer.`)
    used += 1
    try {
      const result = await channel.send(to, body.code)
      log(`Code envoyé par ${channel.id === 'sms' ? 'SMS' : 'e-mail'} (${used} sur ${limit}).`)
      return { ...result, ...summary() }
    } catch (error) {
      if (error.notSent) used -= 1
      throw error
    }
  }

  return createServer(async (req, res) => {
    const json = (code, value) => {
      res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
      res.end(JSON.stringify(value))
    }
    // Refuses other sites and other machines, even through a borrowed name.
    if (!LOCAL.test(req.headers.host ?? '')) { res.writeHead(403).end(); return }
    const { pathname } = new URL(req.url, 'http://local')

    if (pathname.startsWith('/api/')) {
      const foreign = req.method === 'POST' &&
        (req.headers.origin !== `http://${req.headers.host}` || !/^application\/json/.test(req.headers['content-type'] ?? ''))
      if (foreign) return json(403, { error: 'Demande refusée.' })
      try {
        const answer = await api(req, pathname)
        return answer ? json(200, answer) : json(404, { error: 'Adresse inconnue.' })
      } catch (error) {
        if (!(error instanceof ChannelError)) log(`Erreur : ${error.message}`)
        // 200: a refused message is an expected answer, shown by the page.
        return json(200, { error: error instanceof ChannelError ? error.message : 'L’envoi a échoué.', ...summary() })
      }
    }

    if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return }
    let file
    try { file = normalize(join(dist, pathname === '/' ? 'index.html' : decodeURIComponent(pathname))) } catch { file = '' }
    if (!file.startsWith(normalize(dist) + sep)) { res.writeHead(404).end(); return }
    try {
      const content = await readFile(file)
      res.writeHead(200, {
        'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-ancestors 'none'",
      })
      res.end(req.method === 'HEAD' ? undefined : content)
    } catch { res.writeHead(404).end() }
  })
}
