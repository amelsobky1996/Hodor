// Cartoon icons drawn in the style of the ibnsina attend logo:
// thick dark outlines, pajamas + bunny slippers at home, suit-with-shorts at the office.

const INK = '#1a1230'
const SKINS = ['#f6c9a0', '#eab48a', '#d79b6f', '#c08458', '#f3d2b3']
const HAIRS = ['#7a4a2a', '#3b2416', '#a0622d', '#1d1d1d', '#5c3a21']
const PJ = ['#7fb3ea', '#f59ab9', '#9bd8a9', '#c3a6f5', '#f7c46c']
const TIES = ['#9b5de5', '#f15bb5', '#f28c4b', '#2ec4b6', '#e63946']

// Team members who work from Tanta: their "home" card shows El-Sayed El-Badawi mosque behind the bed.
export const isTanta = (p) => /elaraby|el araby|العربي/i.test(`${p?.full_name || ''} ${p?.username || ''}`)

/** El-Sayed El-Badawi mosque, Tanta: big dome between two tall minarets. */
function BadawiMosque() {
  return (
    <g>
      {/* minarets */}
      {[143, 193].map(x => (
        <g key={x}>
          <rect x={x - 4} y="14" width="8" height="52" fill="#f3e3c3" stroke={INK} strokeWidth="2.5" />
          <rect x={x - 6} y="30" width="12" height="4" rx="1" fill="#e2c995" stroke={INK} strokeWidth="2" />
          <rect x={x - 6} y="46" width="12" height="4" rx="1" fill="#e2c995" stroke={INK} strokeWidth="2" />
          <path d={`M${x - 4} 14 L${x} 3 L${x + 4} 14 Z`} fill="#3e9b6a" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
        </g>
      ))}
      {/* body */}
      <rect x="148" y="40" width="40" height="26" fill="#f3e3c3" stroke={INK} strokeWidth="2.5" />
      {/* dome */}
      <path d="M152 41 Q152 18 168 16 Q184 18 184 41 Z" fill="#3e9b6a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M168 16 L168 9" stroke={INK} strokeWidth="2" />
      <path d="M171 6 a4 4 0 1 1 -2 7 a3 3 0 1 0 2 -7 Z" fill="#f7c46c" stroke={INK} strokeWidth="1.2" />
      {/* arched windows */}
      {[156, 168, 180].map(x => (
        <path key={x} d={`M${x - 3} 60 L${x - 3} 51 Q${x} 46 ${x + 3} 51 L${x + 3} 60 Z`} fill="#6b4a2a" stroke={INK} strokeWidth="1.6" />
      ))}
    </g>
  )
}

export function looksFor(seed = '') {
  let h = 0
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const pick = (arr, s) => arr[(h >>> s) % arr.length]
  return { skin: pick(SKINS, 0), hair: pick(HAIRS, 3), pj: pick(PJ, 6), tie: pick(TIES, 9), female: false }
}

function HairBack({ cx, cy, r, color, female }) {
  if (!female) return null
  return (
    <path d={`M${cx - r - 3} ${cy - 4} Q${cx - r - 8} ${cy + r + 12} ${cx - r + 2} ${cy + r + 8} L${cx + r - 2} ${cy + r + 8} Q${cx + r + 8} ${cy + r + 12} ${cx + r + 3} ${cy - 4} Z`}
      fill={color} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
  )
}

function Hair({ cx, cy, r, color }) {
  return (
    <path
      d={`M${cx - r - 1} ${cy + 2} Q${cx - r} ${cy - r - 6} ${cx - 2} ${cy - r - 4} Q${cx + 4} ${cy - r - 12} ${cx + 9} ${cy - r - 3} Q${cx + r + 4} ${cy - r} ${cx + r + 1} ${cy + 2} Q${cx + 4} ${cy - r + 6} ${cx - r - 1} ${cy + 2} Z`}
      fill={color} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
  )
}

/** Someone asleep in bed, tucked under the blanket, phone peeking out. */
export function SleepIcon({ skin = SKINS[0], hair = HAIRS[0], pj = PJ[0], female = false, tanta = false, className, title }) {
  return (
    <svg viewBox="0 0 200 150" className={className} role="img" aria-label={title || (tanta ? 'شغال من طنطا' : 'شغال من البيت')}>
      {tanta && <BadawiMosque />}
      <ellipse cx="104" cy="142" rx="92" ry="6" fill="#000" opacity=".18" />
      {/* headboard */}
      <rect x="10" y="38" width="20" height="98" rx="8" fill="#c9874a" stroke={INK} strokeWidth="3.5" />
      <circle cx="20" cy="52" r="4" fill="#f3b66b" stroke={INK} strokeWidth="2" />
      {/* bed base */}
      <rect x="22" y="96" width="170" height="30" rx="10" fill="#e09c58" stroke={INK} strokeWidth="3.5" />
      <rect x="30" y="124" width="10" height="14" rx="3" fill="#8a5428" stroke={INK} strokeWidth="3" />
      <rect x="174" y="124" width="10" height="14" rx="3" fill="#8a5428" stroke={INK} strokeWidth="3" />
      {/* pillow */}
      <ellipse cx="56" cy="86" rx="28" ry="14" fill="#fff" stroke={INK} strokeWidth="3.5" />
      {/* head */}
      <HairBack cx={58} cy={70} r={17} color={hair} female={female} />
      <circle cx="58" cy="72" r="17" fill={skin} stroke={INK} strokeWidth="3.5" />
      <Hair cx={58} cy={70} r={17} color={hair} />
      <path d="M48 74 q4 3 8 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M62 74 q4 3 8 0" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <ellipse cx="60" cy="82" rx="3" ry="2.4" fill={INK} />
      <circle cx="47" cy="79" r="2.6" fill="#f49ab0" opacity=".7" />
      {/* blanket */}
      <path d="M66 86 Q70 64 104 62 Q150 56 176 72 Q190 80 190 98 L190 112 Q130 118 66 108 Z"
        fill={pj} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M66 86 Q100 76 120 80" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".9" />
      <g fill="#fff" opacity=".75">
        <circle cx="132" cy="80" r="3" /><circle cx="156" cy="88" r="3" /><circle cx="110" cy="96" r="3" />
        <circle cx="146" cy="102" r="3" /><circle cx="176" cy="96" r="3" /><circle cx="90" cy="100" r="2.5" />
      </g>
      {/* phone peeking out */}
      <g transform="rotate(-18 120 56)">
        <rect x="112" y="40" width="16" height="26" rx="4" fill="#2a2f45" stroke={INK} strokeWidth="3" />
        <rect x="115" y="44" width="10" height="16" rx="2" fill="#bfe6ff" />
      </g>
      <circle cx="116" cy="66" r="6" fill={skin} stroke={INK} strokeWidth="3" />
      {/* Zzz */}
      <g className="zzz" fill="#b794f6" stroke={INK} strokeWidth="1.2" fontFamily="'Readex Pro', sans-serif" fontWeight="800">
        <text x="74" y="44" fontSize="16">z</text>
        <text x="86" y="32" fontSize="20">z</text>
        <text x="100" y="18" fontSize="24">Z</text>
      </g>
      {/* bunny slipper */}
      <ellipse cx="170" cy="140" rx="14" ry="6" fill="#a9c7ee" stroke={INK} strokeWidth="2.5" />
      <ellipse cx="160" cy="132" rx="3" ry="7" fill="#a9c7ee" stroke={INK} strokeWidth="2" transform="rotate(-20 160 132)" />
      <ellipse cx="166" cy="131" rx="3" ry="7" fill="#a9c7ee" stroke={INK} strokeWidth="2" transform="rotate(10 166 131)" />
    </svg>
  )
}

/** Someone at the office: suit, tie… and shorts under the desk. */
export function DeskIcon({ skin = SKINS[0], hair = HAIRS[0], tie = TIES[0], female = false, className, title }) {
  return (
    <svg viewBox="0 0 200 150" className={className} role="img" aria-label={title || 'شغال من المكتب'}>
      <ellipse cx="104" cy="143" rx="90" ry="6" fill="#000" opacity=".18" />
      {/* chair */}
      <rect x="28" y="52" width="14" height="58" rx="6" fill="#7b5cc4" stroke={INK} strokeWidth="3.5" />
      <rect x="30" y="100" width="62" height="12" rx="6" fill="#7b5cc4" stroke={INK} strokeWidth="3.5" />
      <path d="M60 112 L60 130 M44 138 L76 138 M60 130 L46 138 M60 130 L74 138" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {/* desk */}
      <rect x="112" y="86" width="84" height="10" rx="3" fill="#c9874a" stroke={INK} strokeWidth="3.5" />
      <rect x="160" y="96" width="30" height="44" rx="3" fill="#b77a40" stroke={INK} strokeWidth="3.5" />
      <path d="M168 112 h14" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {/* monitor */}
      <rect x="140" y="38" width="52" height="36" rx="5" fill="#2a2f45" stroke={INK} strokeWidth="3.5" />
      <rect x="145" y="43" width="42" height="26" rx="2" fill="#8fd3ff" />
      <path d="M150 50 h20 M150 56 h28 M150 62 h14" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="161" y="74" width="10" height="12" fill="#2a2f45" stroke={INK} strokeWidth="3" />
      <rect x="120" y="80" width="30" height="6" rx="2" fill="#e8e8f0" stroke={INK} strokeWidth="2.5" />
      {/* legs: suit trousers + shoes */}
      <path d="M68 108 L104 111 L105 134" fill="none" stroke={INK} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M68 108 L104 111 L105 134" fill="none" stroke="#2f3b6e" strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M96 136 h20 q4 0 4 5 h-24 z" fill={INK} />
      {/* trousers seat */}
      <path d="M50 92 L94 94 Q100 104 96 114 L60 114 Q48 106 50 92 Z" fill="#2f3b6e" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M84 104 L100 106" stroke="#46548f" strokeWidth="2" strokeLinecap="round" />
      {/* torso: suit jacket */}
      <path d="M52 62 Q64 56 80 58 Q94 60 98 72 L96 96 L50 96 Q46 78 52 62 Z" fill="#26325f" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M66 60 L74 76 L82 60 Z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M74 64 L71 70 L74 86 L77 70 Z" fill={tie} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      {/* arm to keyboard, pointing */}
      <path d="M88 70 Q104 78 126 80" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <path d="M88 70 Q104 78 126 80" fill="none" stroke="#26325f" strokeWidth="7" strokeLinecap="round" />
      <circle cx="128" cy="80" r="6" fill={skin} stroke={INK} strokeWidth="3" />
      {/* head */}
      <HairBack cx={74} cy={38} r={17} color={hair} female={female} />
      <circle cx="74" cy="40" r="17" fill={skin} stroke={INK} strokeWidth="3.5" />
      <Hair cx={74} cy={38} r={17} color={hair} />
      <circle cx="67" cy="40" r="4.4" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="81" cy="40" r="4.4" fill="#fff" stroke={INK} strokeWidth="2" />
      <circle cx="68.5" cy="41" r="2" fill={INK} /><circle cx="82.5" cy="41" r="2" fill={INK} />
      <path d="M66 48 Q74 57 83 48 Z" fill="#c2334d" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      {/* sparkle */}
      <g className="spark" stroke="#f28c4b" strokeWidth="3" strokeLinecap="round">
        <path d="M112 22 l6 -6" /><path d="M118 30 h8" /><path d="M106 16 l0 -8" />
      </g>
    </svg>
  )
}

/** On leave: beach chair, umbrella, sunglasses and a cold drink. */
export function LeaveIcon({ skin = SKINS[0], hair = HAIRS[0], pj = PJ[0], female = false, className, title }) {
  return (
    <svg viewBox="0 0 200 150" className={className} role="img" aria-label={title || 'إجازة'}>
      <ellipse cx="100" cy="140" rx="96" ry="10" fill="#f3d08a" stroke={INK} strokeWidth="3" />
      {/* sun */}
      <g className="spark">
        <circle cx="28" cy="26" r="13" fill="#f9c650" stroke={INK} strokeWidth="3" />
        <path d="M28 9 v-6 M11 26 h-6 M28 43 v6 M45 26 h6 M16 14 l-4 -4 M40 14 l4 -4 M16 38 l-4 4" stroke="#f9c650" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* umbrella */}
      <path d="M152 136 L146 40" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M100 52 Q146 -4 196 46 Q184 38 172 46 Q160 36 148 44 Q136 36 124 46 Q112 40 100 52 Z" fill="#ec6a7e" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M124 46 Q132 16 146 10 Q160 18 172 46" fill="none" stroke="#fff" strokeWidth="6" opacity=".85" />
      {/* deck chair */}
      <path d="M36 132 L62 74 M62 74 L74 80 M44 132 L110 132 M98 132 L118 104" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M58 80 L74 86 L60 120 L118 120 L124 108 L66 108" fill="#5bbcec" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* body lying back */}
      <path d="M70 102 Q84 92 112 100 L118 108 L72 112 Z" fill={pj} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M114 104 L146 110 L150 118" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M114 104 L146 110 L150 118" fill="none" stroke={skin} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="154" cy="121" rx="7" ry="4" fill="#ec6a7e" stroke={INK} strokeWidth="2.5" />
      {/* arm behind head */}
      <path d="M86 96 Q70 70 60 78" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d="M86 96 Q70 70 60 78" fill="none" stroke={skin} strokeWidth="5" strokeLinecap="round" />
      {/* head + sunglasses */}
      <HairBack cx={72} cy={84} r={15} color={hair} female={female} />
      <circle cx="72" cy="86" r="15" fill={skin} stroke={INK} strokeWidth="3.5" />
      <Hair cx={72} cy={84} r={15} color={hair} />
      <path d="M60 85 h26" stroke={INK} strokeWidth="2.5" />
      <rect x="61" y="83" width="10" height="7" rx="3" fill={INK} />
      <rect x="74" y="83" width="10" height="7" rx="3" fill={INK} />
      <path d="M66 95 Q73 100 80 95" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      {/* drink */}
      <path d="M170 104 L188 104 L184 130 L174 130 Z" fill="#f9a65a" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M182 104 L190 86" stroke="#ec6a7e" strokeWidth="3" strokeLinecap="round" />
      <circle cx="172" cy="104" r="5" fill="#b8e06a" stroke={INK} strokeWidth="2" />
    </svg>
  )
}

/** Alarm clock for people who haven't checked in yet. */
export function AlarmIcon({ className }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="لسه ما سجلش">
      <path d="M34 98 l-10 14 M86 98 l10 14" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="28" cy="28" r="14" fill="#b794f6" stroke={INK} strokeWidth="4" />
      <circle cx="92" cy="28" r="14" fill="#b794f6" stroke={INK} strokeWidth="4" />
      <circle cx="60" cy="64" r="40" fill="#8b6ee0" stroke={INK} strokeWidth="4.5" />
      <circle cx="60" cy="64" r="31" fill="#fff" stroke={INK} strokeWidth="3" />
      <path d="M60 64 V44 M60 64 L74 72" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="64" r="4" fill={INK} />
      <rect x="54" y="14" width="12" height="10" rx="3" fill="#6b54b8" stroke={INK} strokeWidth="3" />
    </svg>
  )
}
