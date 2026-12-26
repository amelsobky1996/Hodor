import { useMemo, useState } from 'react'
import { SleepIcon, LeaveIcon, looksFor } from './icons'
import { stableLine } from './moods'
import { toDate } from './dates'

export const isWeekend = day => {
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('weekend')) return true
  return toDate(day).getUTCDay() >= 5 // Fri, Sat
}

const LINES = [
  'الويك إند ده ملكك… الإيميل يستنى للأحد 📭',
  'لو حد كلمك في الشغل قوله الأبلكيشن مقفول 🙅‍♂️',
  'المخدة بتسأل عليك من الصبح 🛌',
  'اليوم ده مخصص للمحشي والنوم والماتش ⚽',
  'ممنوع فتح اللابتوب… ده أمر إداري 📜',
  'جروب الشغل على الصامت؟ برافو عليك 🔕',
  'الأنتخة مش كسل… الأنتخة فن 🎨',
  'خد نفس… الشغل مش هيهرب 🧘',
  'الكنبة دلوقتي هي المكتب الرسمي 🛋️',
  'اللي هيرد على إيميل النهاردة عليه شاي للتيم ☕',
]
const RULES = [
  ['✅', 'النوم للضهر'], ['✅', 'المحشي والممبار'], ['✅', 'ماتش وفشار'],
  ['❌', 'فتح الإيميل'], ['❌', 'جروب الشغل'], ['❌', 'مكالمات المدير'],
]

function hoursToSunday(day) {
  const d = toDate(day).getUTCDay() // 5 Fri, 6 Sat
  const daysLeft = d === 5 ? 2 : d === 6 ? 1 : 0
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  return Math.max(1, daysLeft * 24 - h)
}

export default function Weekend({ me, userId, day }) {
  const look = { ...looksFor(userId), female: me?.gender === 'female' }
  const [n, setN] = useState(0)
  const line = useMemo(() => n === 0 ? stableLine(LINES, day + userId) : LINES[(LINES.indexOf(stableLine(LINES, day + userId)) + n) % LINES.length], [n, day, userId])
  const hrs = hoursToSunday(day)
  const isFri = toDate(day).getUTCDay() === 5
  const name = (me?.full_name || '').split(' ')[0]

  return (
    <main className="page weekend">
      <section className="greet">
        <div>
          <h1>{isFri ? 'جمعة مباركة' : 'سبت سعيد'}، {name || '…'} <span className="wave">🎉</span></h1>
          <p>النهاردة ويك إند… مفيش حضور ولا غياب</p>
        </div>
      </section>

      <section className="card closed-card">
        <div className="closed-sign"><span>🔒</span> مقفول للأنتخة</div>
        <div className="closed-art">
          <SleepIcon {...look} className="closed-main" />
          <LeaveIcon {...look} className="closed-side" />
        </div>
        <h2>الأبلكيشن مقفول للأنتخة 🛋️</h2>
        <p className="closed-line" key={n}>{line}</p>
        <button className="btn soft closed-dice" onClick={() => setN(x => x + 1)}>🎲 قول حاجة تانية</button>
        <div className="closed-count">
          <b>{hrs}</b>
          <span>{hrs >= 3 && hrs <= 10 ? 'ساعات' : 'ساعة'} ويرجع الشغل يوم الأحد 😩</span>
        </div>
      </section>

      <section className="card rules-card">
        <div className="card-head"><h2>قوانين الويك إند 📜</h2></div>
        <div className="rules">
          {RULES.map(([ic, t]) => <div key={t} className={`rule ${ic === '✅' ? 'yes' : 'no'}`}><span>{ic}</span>{t}</div>)}
        </div>
      </section>
    </main>
  )
}
