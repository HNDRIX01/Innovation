import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from '../server/app.mjs'
import { channelsFrom } from '../server/channels.mjs'
import { smsText } from '../server/text.mjs'
import { maskRecipient, parseMail, parsePhone } from '../src/recipient.js'
import { fakePhone, fakeMail } from './fakes.mjs'

const listen = (server) => new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)))
let folder, phone, mail
const open = []

async function start({ env, limit = 5 }) {
  const lines = []
  const server = createApp({ dist: join(folder, 'dist'), channels: channelsFrom(env), limit, log: (l) => lines.push(l) })
  open.push(server)
  const port = await listen(server)
  const url = `http://127.0.0.1:${port}`
  const post = (path, body, headers = {}) => fetch(url + path, {
    method: 'POST', headers: { 'content-type': 'application/json', origin: url, ...headers }, body: JSON.stringify(body),
  })
  return { url, port, lines, post, say: async (path, body) => (await post(path, body)).json() }
}
const sms = () => ({ SMS_GATEWAY_URL: `127.0.0.1:${phone.port}/`, SMS_GATEWAY_USER: 'sms', SMS_GATEWAY_PASSWORD: 'secret-1' })
const post = () => ({ MAIL_HOST: '127.0.0.1', MAIL_PORT: String(mail.port), MAIL_USER: 'equipe@demo.example', MAIL_APP_PASSWORD: 'abcd efgh ijkl mnop' })

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'wasla-'))
  await mkdir(join(folder, 'dist'))
  await writeFile(join(folder, 'dist', 'index.html'), '<p>page</p>')
  await writeFile(join(folder, '.env'), 'SMS_GATEWAY_PASSWORD=secret-1')
  phone = await fakePhone({ user: 'sms', password: 'secret-1' })
  mail = await fakeMail()
})
after(async () => {
  for (const server of [...open, phone.server, mail.server]) { server.closeAllConnections?.(); server.close() }
  await rm(folder, { recursive: true, force: true })
})

test('phone numbers and addresses are checked, then masked', () => {
  assert.equal(parsePhone('20 123 456'), '+21620123456')
  assert.equal(parsePhone('0033 6 12 34 56 78'), '+33612345678')
  for (const bad of ['', '2012345', '09644821a', '+0123', '20123456;21123456']) assert.equal(parsePhone(bad), null, bad)
  assert.equal(parseMail(' a.b@demo.example '), 'a.b@demo.example')
  for (const bad of ['a@b', 'a@b.tn, c@d.tn', 'a b@c.tn', 'a@b.tn\nBcc: x@y.tn']) assert.equal(parseMail(bad), null, bad)
  assert.equal(maskRecipient('sms', '+21620123456'), '+216 •• ••• 456')
  assert.equal(maskRecipient('mail', 'prof@demo.example'), 'p•••@demo.example')
})

test('the SMS fits in one message of the basic alphabet', () => {
  const text = smsText('123456')
  assert.ok(text.length <= 160, `${text.length} characters`)
  assert.match(text, /^[A-Za-z0-9 .,:?'()éèàùò\-]+$/)
})

test('a code goes out by SMS with the documented request, and its progress is read back', async () => {
  const app = await start({ env: sms() })
  assert.deepEqual(await app.say('/api/delivery/check', { channel: 'sms' }), { message: 'Téléphone joignable\u00a0: Pixel test.' })
  const sent = await app.say('/api/delivery/send', { channel: 'sms', to: '20 123 456', code: '654321' })
  assert.equal(sent.status, 'sending')
  assert.equal(sent.left, 4)
  assert.deepEqual(phone.received.at(-1).phoneNumbers, ['+21620123456'])
  assert.match(phone.received.at(-1).textMessage.text, /654321/)
  assert.equal((await app.say('/api/delivery/status', { channel: 'sms', id: sent.id })).status, 'delivered')
  assert.doesNotMatch(app.lines.join('\n'), /654321|20123456|secret/)
})

test('a code goes out by mail', async () => {
  const app = await start({ env: post() })
  assert.deepEqual(await app.say('/api/delivery/check', { channel: 'mail' }), { message: 'Messagerie connectée.' })
  assert.equal((await app.say('/api/delivery/send', { channel: 'mail', to: 'prof@demo.example', code: '112233' })).status, 'sent')
  assert.deepEqual(mail.logins.at(-1), ['equipe@demo.example', 'abcdefghijklmnop'])
  assert.equal(mail.received.at(-1).to, 'prof@demo.example')
  assert.match(mail.received.at(-1).data, /112233/)
})

test('the limit stops real messages; a message that never left is not counted', async () => {
  const app = await start({ env: sms(), limit: 2 })
  const send = () => app.say('/api/delivery/send', { channel: 'sms', to: '20123456', code: '111111' })
  await send()
  assert.equal((await send()).left, 0)
  const before = phone.received.length
  assert.match((await send()).error, /limite de 2 envois/)
  assert.equal(phone.received.length, before)

  const gone = await start({ env: { ...sms(), SMS_GATEWAY_URL: '127.0.0.1:9' } })
  const failed = await gone.say('/api/delivery/send', { channel: 'sms', to: '20123456', code: '111111' })
  assert.match(failed.error, /ne répond pas/)
  assert.equal(failed.left, 5)
  const wrong = await start({ env: { ...sms(), SMS_GATEWAY_PASSWORD: 'autre' } })
  assert.match((await wrong.say('/api/delivery/check', { channel: 'sms' })).error, /mot de passe/)
})

test('nothing is sent without configuration, or with a wrong recipient or code', async () => {
  const none = await start({ env: {} })
  assert.deepEqual(await (await fetch(`${none.url}/api/delivery`)).json(), { channels: [], limit: 5, left: 5 })
  assert.match((await none.say('/api/delivery/send', { channel: 'sms', to: '20123456', code: '111111' })).error, /pas configuré/)
  const app = await start({ env: sms() })
  const before = phone.received.length
  for (const body of [{ to: '123', code: '111111' }, { to: '20123456', code: 'appelez-moi' }, { to: '20123456', code: 111111.5 }]) {
    assert.ok((await app.say('/api/delivery/send', { channel: 'sms', ...body })).error)
  }
  assert.equal(phone.received.length, before)
})

test('other sites, other names and files outside the page are refused', async () => {
  const app = await start({ env: sms() })
  const body = { channel: 'sms', to: '20123456', code: '111111' }
  assert.equal((await app.post('/api/delivery/send', body, { origin: 'http://ailleurs.example' })).status, 403)
  assert.equal((await app.post('/api/delivery/send', body, { 'content-type': 'text/plain' })).status, 403)
  const raw = (options) => new Promise((done) => http.get({ host: '127.0.0.1', port: app.port, ...options }, (res) => { res.resume(); done(res.statusCode) }))
  assert.equal(await raw({ path: '/', headers: { host: 'ailleurs.example' } }), 403)
  for (const path of ['/../.env', '/..%2f.env', '/%2e%2e/.env', '/..%5c.env', '/%']) assert.equal(await raw({ path }), 404, path)
  assert.equal((await fetch(app.url)).status, 200)
})
