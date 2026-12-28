// Real recipient of a code, only used when real sending is switched on.
// Shared by the page and by the local server, which checks everything again.

export function parsePhone(raw) {
  const text = String(raw ?? '').replace(/[\s.\-()]/g, '').replace(/^00/, '+')
  if (/^\d{8}$/.test(text)) return `+216${text}`
  return /^\+[1-9]\d{7,14}$/.test(text) ? text : null
}

export function parseMail(raw) {
  const text = String(raw ?? '').trim()
  return text.length <= 254 && /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(text) ? text : null
}

export const parseRecipient = (channel, raw) => (channel === 'sms' ? parsePhone(raw) : parseMail(raw))

export function maskRecipient(channel, to) {
  if (channel === 'sms') return `${to.slice(0, -8) || '+'} •• ••• ${to.slice(-3)}`
  const [name, host] = to.split('@')
  return `${name[0]}•••@${host}`
}
