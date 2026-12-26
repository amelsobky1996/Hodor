// Game-ish stats computed from check-in rows: weekly titles, streaks, badges, first one in.
import { addDays, weekStart, toDate } from './dates'

export const isWorkday = d => toDate(d).getUTCDay() <= 4 // Sun..Thu

/** Next working day after `day` (skips Friday/Saturday). */
export function nextWorkday(day) {
  let d = addDays(day, 1)
  while (!isWorkday(d)) d = addDays(d, 1)
  return d
}

/** Which week the titles should cover: this week so far, or last week on Sunday morning. */
export function titlesRange(today) {
  const start = weekStart(today)
  if (today === start) return { from: addDays(start, -7), to: addDays(start, -3), label: 'الأسبوع اللي فات' }
  return { from: start, to: addDays(start, 4), label: 'الأسبوع ده لحد دلوقتي' }
}

export const TITLES = [
  { key: 'home', name: 'ملك البيجامة', emoji: '👑', unit: 'يوم من البيت' },
  { key: 'office', name: 'بطل الكرسي الدوّار', emoji: '🪑', unit: 'يوم في المكتب' },
  { key: 'outside', name: 'الرحّالة', emoji: '🧭', unit: 'يوم من برة' },
  { key: 'none', name: 'صاحب المنبه', emoji: '⏰', unit: 'يوم ماسجلش' },
]

/** rows: [{user_id, day, location}] within the range. Returns { key: {person, count} }. */
export function weekTitles(people, rows, range, today) {
  const days = []
  for (let d = range.from; d <= range.to && d < today; d = addDays(d, 1)) if (isWorkday(d)) days.push(d)
  const byUser = {}
  for (const r of rows) (byUser[r.user_id] ||= {})[r.day] = r.location
  const out = {}
  for (const t of TITLES) {
    let best = null
    for (const p of people) {
      const mine = byUser[p.id] || {}
      const n = t.key === 'none' ? days.filter(d => !mine[d]).length : days.filter(d => mine[d] === t.key).length
      if (n > 0 && (!best || n > best.count)) best = { person: p, count: n }
    }
    if (best) out[t.key] = best
  }
  return out
}

/** Consecutive workdays with a check-in. `rows` are one person's rows, any order. */
export function streaks(rows, today) {
  const has = new Set(rows.map(r => r.day))
  let d = has.has(today) ? today : addDays(today, -1)
  while (!isWorkday(d)) d = addDays(d, -1)
  let current = 0
  while (has.has(d)) {
    current++
    d = addDays(d, -1)
    while (!isWorkday(d)) d = addDays(d, -1)
  }
  // Best ever.
  const sorted = [...has].filter(isWorkday).sort()
  let best = 0, run = 0, prev = null
  for (const day of sorted) {
    let expect = prev ? addDays(prev, 1) : null
    while (expect && !isWorkday(expect)) expect = addDays(expect, 1)
    run = prev && day === expect ? run + 1 : 1
    best = Math.max(best, run)
    prev = day
  }
  // Broken = missed the last workday before today.
  let last = addDays(today, -1)
  while (!isWorkday(last)) last = addDays(last, -1)
  return { current, best: Math.max(best, current), broken: current === 0 && sorted.length > 0 && !has.has(last) }
}

const cairoHour = iso => Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Cairo' }).format(new Date(iso)))

/** Badges for one person. mine: their rows; firstCount: days they checked in first. */
export function badges(mine, firstCount, userId, bestStreak) {
  const count = k => mine.filter(r => r.location === k).length
  const fleas = mine.filter(r => (r.note || '').includes('عِرَس') || (r.note || '').includes('عرس')).length
  const early = mine.some(r => r.created_at && r.updated_by === userId && cairoHour(r.created_at) < 8)
  return [
    { emoji: '🧦', name: 'أول يوم بيت', got: count('home') >= 1, progress: [Math.min(count('home'), 1), 1] },
    { emoji: '🛏️', name: 'عاشق السرير', hint: '10 أيام من البيت', got: count('home') >= 10, progress: [Math.min(count('home'), 10), 10] },
    { emoji: '💼', name: 'ابن المكتب', hint: '10 أيام في المكتب', got: count('office') >= 10, progress: [Math.min(count('office'), 10), 10] },
    { emoji: '🧳', name: 'الرحّالة', hint: '5 أيام من برة', got: count('outside') >= 5, progress: [Math.min(count('outside'), 5), 5] },
    { emoji: '🏖️', name: 'مستحق إجازة', hint: 'أول إجازة', got: count('leave') >= 1, progress: [Math.min(count('leave'), 1), 1] },
    { emoji: '🐭', name: 'مفلّي العِرَس', hint: 'فلّى العِرَس 10 مرات', got: fleas >= 10, progress: [Math.min(fleas, 10), 10] },
    { emoji: '☕', name: 'صاحي بدري', hint: 'سجّل قبل 8 الصبح', got: early, progress: [early ? 1 : 0, 1] },
    { emoji: '🐓', name: 'الديك', hint: 'أول واحد سجّل 3 مرات', got: firstCount >= 3, progress: [Math.min(firstCount, 3), 3] },
    { emoji: '🔥', name: 'نار', hint: '10 أيام ورا بعض', got: bestStreak >= 10, progress: [Math.min(bestStreak, 10), 10] },
  ]
}
