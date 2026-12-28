import { TIME_ZONE } from './fixtures.js'

const fmt = (options) => new Intl.DateTimeFormat('fr-FR', { timeZone: TIME_ZONE, ...options })
const clock = fmt({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const day = fmt({ day: 'numeric', month: 'long' })
const dayYear = fmt({ day: 'numeric', month: 'long', year: 'numeric' })
const weekday = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
const weekdayShort = fmt({ weekday: 'short', day: 'numeric', month: 'short' })
const key = fmt({ year: 'numeric', month: '2-digit', day: '2-digit' })

export const NB = '\u00a0'

export const time = (t) => clock.format(t).replace(/^0/, '').replace(':', `${NB}h${NB}`)
// The first of the month is « 1er » in French, which Intl does not write.
const first = (text) => text.replace(/(^| )1 (?=\p{L})/u, '$11er ')
export const date = (t) => first(day.format(t))
export const longDate = (t) => first(dayYear.format(t))
export const weekDate = (t) => first(weekday.format(t))
export const shortWeekDate = (t) => first(weekdayShort.format(t))

// « aujourd’hui », « hier » or the date, always derived from the clock.
export function relativeDay(t, now) {
  if (key.format(t) === key.format(now)) return 'aujourd’hui'
  if (key.format(t) === key.format(now - 86_400_000)) return 'hier'
  return date(t)
}

export const stamp = (t, now) => `${relativeDay(t, now)}, ${time(t)}`

export function remaining(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return minutes ? `${minutes}${NB}min${NB}${seconds}${NB}s` : `${total}${NB}s`
}

export const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1)
