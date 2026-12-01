// Dates are YYYY-MM-DD strings; arithmetic runs in UTC so time zones never shift a day.
export const toDate = s => new Date(`${s}T00:00:00Z`)
export const toStr = d => d.toISOString().slice(0, 10)
export const addDays = (s, n) => { const d = toDate(s); d.setUTCDate(d.getUTCDate() + n); return toStr(d) }
export const weekStart = s => addDays(s, -toDate(s).getUTCDay()) // Sunday
export const fmt = (s, opts) => new Intl.DateTimeFormat('ar-EG-u-nu-latn', { timeZone: 'UTC', ...opts }).format(toDate(s))
