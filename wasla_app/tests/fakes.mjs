// Stand-ins for the Android phone and the mail server. No test sends
// anything outside this computer.
import { createServer } from 'node:http'
import net from 'node:net'

const listen = (server) => new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)))

export async function fakePhone({ user, password }) {
  const received = []
  const expected = `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`
  const server = createServer(async (req, res) => {
    const reply = (code, value) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(value)) }
    if (req.headers.authorization !== expected) return res.writeHead(401).end()
    if (req.method === 'GET' && req.url === '/') return reply(200, { status: 'ok', model: 'Pixel test' })
    if (req.method === 'POST' && req.url === '/message') {
      let text = ''
      for await (const chunk of req) text += chunk
      received.push(JSON.parse(text))
      return reply(202, { id: `sms-${received.length}`, state: 'Pending', recipients: [] })
    }
    if (req.method === 'GET' && /^\/message\/sms-\d+$/.test(req.url)) return reply(200, { id: req.url.slice(9), state: 'Delivered' })
    res.writeHead(404).end()
  })
  return { server, received, port: await listen(server) }
}

export async function fakeMail() {
  const received = []
  const logins = []
  const server = net.createServer((socket) => {
    const say = (line) => socket.write(`${line}\r\n`)
    let buffer = ''
    let data = null
    let to = ''
    say('220 fake')
    socket.on('error', () => {})
    socket.on('data', (chunk) => {
      buffer += chunk
      let end
      while ((end = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, end)
        buffer = buffer.slice(end + 2)
        if (data !== null) {
          if (line === '.') { received.push({ to, data }); data = null; say('250 ok') } else data += `${line}\n`
        } else if (/^EHLO/i.test(line)) { say('250-fake'); say('250 AUTH PLAIN') } else if (/^AUTH PLAIN/i.test(line)) {
          logins.push(Buffer.from(line.slice(11), 'base64').toString().split('\0').slice(1))
          say('235 ok')
        } else if (/^RCPT TO/i.test(line)) { to = line.match(/<(.+)>/)[1]; say('250 ok') } else if (/^DATA/i.test(line)) { data = ''; say('354 go') } else if (/^QUIT/i.test(line)) { say('221 bye'); socket.end() } else say('250 ok')
      }
    })
  })
  return { server, received, logins, port: await listen(server) }
}
