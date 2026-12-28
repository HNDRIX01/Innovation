import nodemailer from 'nodemailer'
import { mailContent, smsText } from './text.mjs'

// An error whose message can be shown to the presenter. notSent means that
// nothing left the computer, so the message is not counted.
export class ChannelError extends Error {
  constructor(message, { notSent = false } = {}) { super(message); this.notSent = notSent }
}

const isLocal = (host) => ['127.0.0.1', 'localhost'].includes(host)

// SMS leave from an Android phone running « SMS Gateway for Android », in
// local mode: https://docs.sms-gate.app/getting-started/local-server/
function smsChannel(env) {
  const { SMS_GATEWAY_URL: address, SMS_GATEWAY_USER: user, SMS_GATEWAY_PASSWORD: password } = env
  if (!address || !user || !password) return null
  const base = (/^https?:\/\//.test(address) ? address : `http://${address}`).replace(/\/+$/, '')
  const authorization = `Basic ${Buffer.from(`${user}:${password}`).toString('base64')}`

  async function call(path, body) {
    let response
    try {
      response = await fetch(base + path, {
        method: body ? 'POST' : 'GET',
        headers: { authorization, ...(body && { 'content-type': 'application/json' }) },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(6000),
      })
    } catch (error) {
      // A timeout after sending is ambiguous: the SMS may be on its way.
      const late = error.name === 'TimeoutError'
      throw new ChannelError('Le téléphone ne répond pas. Vérifiez qu’il est sur le même réseau et que le service est démarré.', { notSent: !late })
    }
    if (response.status === 401) throw new ChannelError('Le téléphone refuse l’identifiant ou le mot de passe du fichier .env.', { notSent: true })
    if (!response.ok) throw new ChannelError(`Le téléphone a refusé l’envoi (erreur ${response.status}).`, { notSent: response.status < 500 })
    return response.json()
  }
  const STATES = { Pending: 'sending', Processed: 'sending', Sent: 'sent', Delivered: 'delivered' }
  const outcome = ({ id, state }) => ({ id, status: STATES[state] ?? 'failed' })

  return {
    id: 'sms',
    async check() {
      const { model } = await call('/')
      return model ? `Téléphone joignable : ${model}.` : 'Téléphone joignable.'
    },
    async send(to, code) {
      return outcome(await call('/message', {
        textMessage: { text: smsText(code) }, phoneNumbers: [to], ttl: 300, priority: 100, withDeliveryReport: true,
      }))
    },
    async status(id) { return outcome(await call(`/message/${encodeURIComponent(id)}`)) },
  }
}

function mailChannel(env) {
  const { MAIL_USER: user, MAIL_APP_PASSWORD: password } = env
  if (!user || !password) return null
  const host = env.MAIL_HOST || 'smtp.gmail.com'
  const port = Number(env.MAIL_PORT || 465)
  const transport = nodemailer.createTransport({
    host, port, secure: port === 465, requireTLS: port !== 465 && !isLocal(host), ignoreTLS: isLocal(host),
    // Google shows app passwords in groups of four separated by spaces.
    auth: { user, pass: password.replace(/\s+/g, '') },
    connectionTimeout: 8000, greetingTimeout: 8000, socketTimeout: 12000,
  })
  const explain = (error) => new ChannelError(
    error.code === 'EAUTH'
      ? 'La messagerie refuse la connexion. Vérifiez l’adresse et le mot de passe d’application du fichier .env.'
      : 'Le serveur de messagerie ne répond pas. Vérifiez la connexion Internet.',
    { notSent: ['EAUTH', 'EDNS', 'ECONNECTION', 'ESOCKET'].includes(error.code) },
  )
  return {
    id: 'mail',
    async check() {
      try { await transport.verify() } catch (error) { throw explain(error) }
      return 'Messagerie connectée.'
    },
    async send(to, code) {
      try {
        const info = await transport.sendMail({ from: { name: 'Wasla (démo)', address: user }, to, ...mailContent(code) })
        return { id: info.messageId, status: 'sent' }
      } catch (error) { throw explain(error) }
    },
    // SMTP says nothing more once the message is accepted.
    async status(id) { return { id, status: 'sent' } },
  }
}

export const channelsFrom = (env) => [smsChannel(env), mailChannel(env)].filter(Boolean)
