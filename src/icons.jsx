// Characters for each status, in the spirit of the logo: big heads, tired eyes, little props.
// If the person has a photo, their real face goes on the character with a cartoon filter,
// plus a funny accessory (sleep mask, sunglasses, sweat drop).
import { useId } from 'react'

const INK = '#1d2b45'
const SKINS = ['#f6c9a0', '#eab48a', '#d79b6f', '#c08458', '#f3d2b3']
const HAIRS = ['#6b4226', '#3b2416', '#a0622d', '#1d1d1d', '#5c3a21']
const PJ = ['#7fb3ea', '#f59ab9', '#9bd8a9', '#c3a6f5', '#f7c46c']
const TIES = ['#e2525e', '#7b5cc4', '#ff8a4c', '#2ec4b6', '#4a7fd0']

export function looksFor(seed = '') {
  let h = 0
  for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  const pick = (arr, s) => arr[(h >>> s) % arr.length]
  return { skin: pick(SKINS, 0), hair: pick(HAIRS, 3), pj: pick(PJ, 6), tie: pick(TIES, 9) }
}

/** Shared head: drawn face, or the person's photo with a cartoon filter. */
function Head({ cx, cy, r, skin, hair, female, avatar, face, uid, tilt = 0 }) {
  const clip = `clip-${uid}`
  const toon = `toon-${uid}`
  const ex = r * 0.38
  const ey = cy + r * 0.08
  return (
    <g transform={tilt ? `rotate(${tilt} ${cx} ${cy})` : undefined}>
      {female && !avatar && (
        <path d={`M${cx - r - 4} ${cy - 2} Q${cx - r - 10} ${cy + r + 14} ${cx - r + 4} ${cy + r + 10} L${cx + r - 4} ${cy + r + 10} Q${cx + r + 10} ${cy + r + 14} ${cx + r + 4} ${cy - 2} Z`}
          fill={hair} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      )}
      {!avatar && <>
        <circle cx={cx - r + 1} cy={ey} r={r * 0.2} fill={skin} stroke={INK} strokeWidth="2.5" />
        <circle cx={cx + r - 1} cy={ey} r={r * 0.2} fill={skin} stroke={INK} strokeWidth="2.5" />
      </>}
      <circle cx={cx} cy={cy} r={r} fill={skin} stroke={INK} strokeWidth="3.5" />
      {avatar ? (
        <>
          <defs>
            <clipPath id={clip}><circle cx={cx} cy={cy} r={r - 1.5} /></clipPath>
            <filter id={toon} colorInterpolationFilters="sRGB">
              <feColorMatrix type="saturate" values="1.35" />
              <feComponentTransfer>
                <feFuncR type="discrete" tableValues="0 .3 .55 .78 1" />
                <feFuncG type="discrete" tableValues="0 .3 .55 .78 1" />
                <feFuncB type="discrete" tableValues="0 .3 .55 .78 1" />
              </feComponentTransfer>
            </filter>
          </defs>
          <image href={avatar} x={cx - r} y={cy - r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${clip})`} filter={`url(#${toon})`} />
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={INK} strokeWidth="3.5" />
        </>
      ) : (
        <>
          <path d={`M${cx - r - 1} ${cy + 1} Q${cx - r + 1} ${cy - r - 8} ${cx - 3} ${cy - r - 5} Q${cx + 4} ${cy - r - 14} ${cx + 10} ${cy - r - 3} Q${cx + r + 6} ${cy - r + 1} ${cx + r + 1} ${cy + 1} Q${cx + 6} ${cy - r + 9} ${cx - 4} ${cy - r + 10} Q${cx - r + 4} ${cy - r + 12} ${cx - r - 1} ${cy + 1} Z`}
            fill={hair} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <circle cx={cx - ex - 3} cy={ey + r * 0.32} r={r * 0.13} fill="#ff8fa3" opacity=".55" />
          <circle cx={cx + ex + 3} cy={ey + r * 0.32} r={r * 0.13} fill="#ff8fa3" opacity=".55" />
          <Face cx={cx} ey={ey} ex={ex} r={r} face={face} skin={skin} />
        </>
      )}
      <Accessory cx={cx} cy={cy} ey={ey} ex={ex} r={r} face={face} avatar={avatar} />
    </g>
  )
}

function Face({ cx, ey, ex, r, face, skin }) {
  const s = r / 22
  if (face === 'sleep') return (
    <g fill="none" stroke={INK} strokeWidth={2.8} strokeLinecap="round">
      <path d={`M${cx - ex - 5 * s} ${ey} q${5 * s} ${4 * s} ${10 * s} 0`} />
      <path d={`M${cx + ex - 5 * s} ${ey} q${5 * s} ${4 * s} ${10 * s} 0`} />
      <ellipse cx={cx} cy={ey + 10 * s} rx={3 * s} ry={3.6 * s} fill={INK} stroke="none" />
    </g>
  )
  if (face === 'tired') return (
    <g strokeLinecap="round">
      {[-1, 1].map(d => {
        const x = cx + d * ex
        return (
          <g key={d}>
            <ellipse cx={x} cy={ey} rx={5.5 * s} ry={5 * s} fill="#fff" stroke={INK} strokeWidth="2.2" />
            <circle cx={x} cy={ey + 1.8 * s} r={2.3 * s} fill={INK} />
            {/* heavy eyelid */}
            <path d={`M${x - 5.6 * s} ${ey} A${5.6 * s} ${5 * s} 0 0 1 ${x + 5.6 * s} ${ey} Z`} fill={skin} stroke={INK} strokeWidth="2.2" />
            {/* bags under the eyes */}
            <path d={`M${x - 5 * s} ${ey + 7 * s} q${5 * s} ${3 * s} ${10 * s} 0`} fill="none" stroke="#8a6aa8" strokeWidth="1.8" opacity=".75" />
            {/* worried brow: inner end higher */}
            <path d={`M${x + d * 6 * s} ${ey - 8 * s} L${x - d * 5 * s} ${ey - 11 * s}`} stroke={INK} strokeWidth="2.4" />
          </g>
        )
      })}
      <path d={`M${cx - 7 * s} ${ey + 13 * s} q${3.5 * s} ${-3 * s} ${7 * s} 0 q${3.5 * s} ${3 * s} ${7 * s} 0`} fill="none" stroke={INK} strokeWidth="2.6" />
    </g>
  )
  if (face === 'happy') return (
    <path d={`M${cx - 8 * s} ${ey + 9 * s} Q${cx} ${ey + 18 * s} ${cx + 8 * s} ${ey + 9 * s} Z`} fill="#c2334d" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
  )
  // smile (office)
  return (
    <g>
      {[-1, 1].map(d => (
        <g key={d}>
          <ellipse cx={cx + d * ex} cy={ey} rx={4.8 * s} ry={5.6 * s} fill="#fff" stroke={INK} strokeWidth="2.2" />
          <circle cx={cx + d * ex + 1 * s} cy={ey + 1 * s} r={2.5 * s} fill={INK} />
          <circle cx={cx + d * ex + 2 * s} cy={ey - 1 * s} r={0.9 * s} fill="#fff" />
        </g>
      ))}
      <path d={`M${cx - 8 * s} ${ey + 9 * s} Q${cx} ${ey + 19 * s} ${cx + 9 * s} ${ey + 8 * s} Z`} fill="#c2334d" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
      <path d={`M${cx - 4 * s} ${ey + 13 * s} q${4 * s} ${3 * s} ${8 * s} 0`} fill="#ff8fa3" />
    </g>
  )
}

function Accessory({ cx, cy, ey, ex, r, face, avatar }) {
  const s = r / 22
  if (face === 'sleep' && avatar) return (
    // pink sleep mask across the real face
    <g>
      <path d={`M${cx - r + 1} ${ey - 5 * s} Q${cx} ${ey - 9 * s} ${cx + r - 1} ${ey - 5 * s} L${cx + r - 2} ${ey + 5 * s} Q${cx} ${ey + 1 * s} ${cx - r + 2} ${ey + 5 * s} Z`} fill="#ff8fb1" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M${cx - ex - 5 * s} ${ey} q${5 * s} ${3 * s} ${10 * s} 0 M${cx + ex - 5 * s} ${ey} q${5 * s} ${3 * s} ${10 * s} 0`} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    </g>
  )
  if (face === 'happy') return (
    // sunglasses
    <g>
      <path d={`M${cx - r + 1} ${ey - 3 * s} H${cx + r - 1}`} stroke={INK} strokeWidth="2.6" />
      <rect x={cx - ex - 8 * s} y={ey - 5 * s} width={15 * s} height={10 * s} rx={4 * s} fill={INK} />
      <rect x={cx + ex - 7 * s} y={ey - 5 * s} width={15 * s} height={10 * s} rx={4 * s} fill={INK} />
      <path d={`M${cx - ex - 5 * s} ${ey - 2.5 * s} l${4 * s} 0 M${cx + ex - 4 * s} ${ey - 2.5 * s} l${4 * s} 0`} stroke="#9fd8ff" strokeWidth="1.8" strokeLinecap="round" />
    </g>
  )
  if (face === 'tired') return (
    // sweat drop
    <path d={`M${cx + r * 0.95} ${cy - r * 0.55} q${5 * s} ${7 * s} 0 ${10 * s} q${-5 * s} ${-3 * s} 0 ${-10 * s} Z`} fill="#5bc0f0" stroke={INK} strokeWidth="1.8" />
  )
  return null
}

const Shadow = ({ y = 150 }) => <ellipse cx="100" cy={y} rx="88" ry="6" fill="#1d2b45" opacity=".12" />

/** Home: tucked into bed, tea steaming on the nightstand, phone glowing under the blanket. */
export function SleepIcon({ skin = SKINS[0], hair = HAIRS[0], pj = PJ[0], female = false, avatar, className, title }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 160" className={className} role="img" aria-label={title || 'شغال من البيت'}>
      <Shadow y={152} />
      {/* nightstand + tea */}
      <rect x="160" y="96" width="32" height="50" rx="5" fill="#d99a5b" stroke={INK} strokeWidth="3" />
      <path d="M166 118 h20" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M168 82 h18 l-2 14 h-14 z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M186 85 q6 0 5 5 q-1 4 -6 3" fill="none" stroke={INK} strokeWidth="2.2" />
      <g className="steam" stroke="#b9c4d4" strokeWidth="2.4" fill="none" strokeLinecap="round">
        <path d="M173 78 q-3 -5 0 -9 q3 -4 0 -9" /><path d="M181 78 q-3 -5 0 -9 q3 -4 0 -9" />
      </g>
      {/* bed */}
      <rect x="6" y="50" width="20" height="98" rx="8" fill="#c9874a" stroke={INK} strokeWidth="3.5" />
      <rect x="16" y="104" width="142" height="30" rx="10" fill="#e5a463" stroke={INK} strokeWidth="3.5" />
      <rect x="24" y="132" width="10" height="16" rx="3" fill="#8a5428" stroke={INK} strokeWidth="3" />
      <rect x="142" y="132" width="10" height="16" rx="3" fill="#8a5428" stroke={INK} strokeWidth="3" />
      <ellipse cx="52" cy="96" rx="30" ry="14" fill="#fff" stroke={INK} strokeWidth="3.5" />
      <Head cx={56} cy={74} r={24} skin={skin} hair={hair} female={female} avatar={avatar} face="sleep" uid={uid} tilt={-12} />
      {/* blanket with pajama pattern */}
      <path d="M70 96 Q76 72 108 70 Q140 66 156 84 Q162 92 160 112 L160 120 Q116 126 66 118 Z" fill={pj} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M70 96 Q96 86 118 90" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" opacity=".9" />
      <g fill="#fff" opacity=".7">
        <circle cx="126" cy="96" r="3.2" /><circle cx="146" cy="104" r="3.2" /><circle cx="104" cy="108" r="3.2" /><circle cx="134" cy="114" r="2.6" /><circle cx="88" cy="110" r="2.6" />
      </g>
      {/* phone glow */}
      <ellipse cx="118" cy="74" rx="14" ry="6" fill="#9fe1ff" opacity=".55" />
      <g transform="rotate(-14 118 66)">
        <rect x="110" y="52" width="16" height="25" rx="4" fill="#2a3550" stroke={INK} strokeWidth="2.8" />
        <rect x="113" y="55.5" width="10" height="15" rx="2" fill="#bfeaff" />
      </g>
      <circle cx="113" cy="78" r="6" fill={skin} stroke={INK} strokeWidth="2.8" />
      <g className="zzz" fill="#7b5cc4" fontFamily="'Lalezar', sans-serif">
        <text x="82" y="46" fontSize="16">z</text><text x="94" y="34" fontSize="20">z</text><text x="108" y="20" fontSize="25">Z</text>
      </g>
      {/* bunny slippers */}
      <g fill="#cfe0f5" stroke={INK} strokeWidth="2.3">
        <ellipse cx="72" cy="150" rx="13" ry="5" />
        <ellipse cx="64" cy="142" rx="3" ry="7" transform="rotate(-20 64 142)" />
        <ellipse cx="70" cy="141" rx="3" ry="7" transform="rotate(12 70 141)" />
      </g>
    </svg>
  )
}

/** Office: suit and tie, coffee, plant, typing like the keyboard owes him money. */
export function DeskIcon({ skin = SKINS[0], hair = HAIRS[0], tie = TIES[0], female = false, avatar, className, title }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 160" className={className} role="img" aria-label={title || 'شغال من المكتب'}>
      <Shadow />
      {/* plant */}
      <path d="M178 62 q-14 -10 -6 -26 q8 10 6 26 q4 -16 18 -18 q-2 14 -18 18" fill="#5ecb8a" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M170 62 h18 l-3 16 h-12 z" fill="#ff8a4c" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      {/* chair */}
      <rect x="20" y="60" width="16" height="62" rx="7" fill="#7b5cc4" stroke={INK} strokeWidth="3.5" />
      <rect x="24" y="110" width="66" height="13" rx="6" fill="#7b5cc4" stroke={INK} strokeWidth="3.5" />
      <path d="M56 123 V140 M40 148 L72 148 M56 140 L42 148 M56 140 L70 148" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      {/* desk + monitor + mug */}
      <rect x="110" y="94" width="88" height="11" rx="3" fill="#c9874a" stroke={INK} strokeWidth="3.5" />
      <rect x="162" y="105" width="30" height="42" rx="3" fill="#b77a40" stroke={INK} strokeWidth="3.5" />
      <path d="M170 120 h14" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <rect x="128" y="44" width="56" height="38" rx="6" fill="#2a3550" stroke={INK} strokeWidth="3.5" />
      <rect x="133" y="49" width="46" height="28" rx="3" fill="#a5e3ff" />
      <path d="M138 56 h22 M138 62 h30 M138 68 h16" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M152 82 v12 M144 94 h16" stroke={INK} strokeWidth="3.5" />
      <path d="M112 80 h14 l-2 14 h-10 z" fill="#ff6b81" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <g className="steam" stroke="#b9c4d4" strokeWidth="2.2" fill="none" strokeLinecap="round"><path d="M116 76 q-3 -4 0 -8" /><path d="M122 76 q-3 -4 0 -8" /></g>
      {/* legs: trousers */}
      <path d="M66 116 L100 118 L101 142" fill="none" stroke={INK} strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M66 116 L100 118 L101 142" fill="none" stroke="#33426e" strokeWidth="10.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M92 144 h20 q4 0 4 5 h-24 z" fill={INK} />
      {/* torso: jacket */}
      <path d="M46 74 Q58 66 76 68 Q92 70 96 84 L94 112 L46 112 Q40 92 46 74 Z" fill="#2c3b66" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M62 70 L70 88 L78 70 Z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M70 74 L67 81 L70 98 L73 81 Z" fill={tie} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      {/* typing arm */}
      <path d="M86 82 Q102 90 124 92" fill="none" stroke={INK} strokeWidth="13" strokeLinecap="round" />
      <path d="M86 82 Q102 90 124 92" fill="none" stroke="#2c3b66" strokeWidth="7" strokeLinecap="round" />
      <rect x="116" y="89" width="26" height="5" rx="2" fill="#e8ecf2" stroke={INK} strokeWidth="2.2" />
      <circle cx="125" cy="91" r="6" fill={skin} stroke={INK} strokeWidth="2.8" />
      <Head cx={68} cy={44} r={25} skin={skin} hair={hair} female={female} avatar={avatar} face="smile" uid={uid} />
      <g className="spark" stroke="#ff8a4c" strokeWidth="3" strokeLinecap="round"><path d="M104 18 l6 -6" /><path d="M110 26 h8" /><path d="M98 12 v-8" /></g>
    </svg>
  )
}

/** Outside: bench, suitcase, laptop on knees, rain cloud and no signal. Pure despair. */
export function OutsideIcon({ skin = SKINS[0], hair = HAIRS[0], pj = PJ[0], female = false, avatar, className, title }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 160" className={className} role="img" aria-label={title || 'شغال من برة'}>
      <Shadow />
      <g className="rain">
        <path d="M44 28 Q42 12 58 12 Q64 0 82 6 Q98 0 102 14 Q118 14 116 28 Z" fill="#9fb0c4" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
        <path d="M56 36 l-3 9 M72 36 l-3 9 M88 36 l-3 9 M104 36 l-3 9" stroke="#4aa8e0" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g transform="translate(150 16)">
        <rect x="0" y="16" width="5" height="6" rx="1" fill={INK} />
        <rect x="8" y="11" width="5" height="11" rx="1" fill="none" stroke={INK} strokeWidth="2" />
        <rect x="16" y="5" width="5" height="17" rx="1" fill="none" stroke={INK} strokeWidth="2" />
        <path d="M26 0 L40 14 M40 0 L26 14" stroke="#ff6b81" strokeWidth="3.5" strokeLinecap="round" />
      </g>
      {/* bench */}
      <rect x="14" y="88" width="140" height="9" rx="4" fill="#c9874a" stroke={INK} strokeWidth="3" />
      <rect x="14" y="110" width="140" height="10" rx="4" fill="#c9874a" stroke={INK} strokeWidth="3.5" />
      <path d="M26 120 v26 M142 120 v26" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      {/* suitcase with stickers */}
      <rect x="156" y="104" width="36" height="42" rx="6" fill="#ff8a4c" stroke={INK} strokeWidth="3" />
      <path d="M166 104 v-8 h16 v8" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M156 118 h36" stroke={INK} strokeWidth="2" />
      <circle cx="166" cy="132" r="5" fill="#ffc94d" stroke={INK} strokeWidth="1.8" />
      <rect x="175" y="126" width="11" height="9" rx="2" fill="#5bc0f0" stroke={INK} strokeWidth="1.8" transform="rotate(8 180 130)" />
      <circle cx="162" cy="148" r="3" fill={INK} /><circle cx="186" cy="148" r="3" fill={INK} />
      {/* legs */}
      <path d="M74 114 L98 116 L98 142" fill="none" stroke={INK} strokeWidth="15" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M74 114 L98 116 L98 142" fill="none" stroke="#3f5f86" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M89 144 h18 q4 0 4 5 h-22 z" fill={INK} />
      {/* hunched body */}
      <path d="M56 78 Q70 68 86 74 Q94 82 92 112 L58 112 Q50 96 56 78 Z" fill={pj} stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      {/* laptop */}
      <path d="M90 106 L128 106 L122 114 L86 114 Z" fill="#d3dbe6" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M94 106 L104 80 L134 80 L126 106 Z" fill="#2a3550" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M102 100 L108 86 L128 86 L123 100 Z" fill="#a5e3ff" />
      <text x="110" y="97" fontSize="9" fill="#ff6b81" fontWeight="700">!</text>
      <path d="M82 90 Q94 100 98 106" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" />
      <path d="M82 90 Q94 100 98 106" fill="none" stroke={skin} strokeWidth="4.5" strokeLinecap="round" />
      <Head cx={72} cy={56} r={24} skin={skin} hair={hair} female={female} avatar={avatar} face="tired" uid={uid} tilt={8} />
    </svg>
  )
}

/** Leave: beach chair, umbrella, sunglasses, cold drink. */
export function LeaveIcon({ skin = SKINS[0], hair = HAIRS[0], pj = PJ[0], female = false, avatar, className, title }) {
  const uid = useId().replace(/:/g, '')
  return (
    <svg viewBox="0 0 200 160" className={className} role="img" aria-label={title || 'إجازة'}>
      <ellipse cx="100" cy="148" rx="96" ry="10" fill="#ffe1a3" stroke={INK} strokeWidth="3" />
      <g className="spark">
        <circle cx="26" cy="26" r="13" fill="#ffc94d" stroke={INK} strokeWidth="3" />
        <path d="M26 7 v-5 M7 26 h-5 M26 45 v5 M45 26 h5 M13 13 l-4 -4 M39 13 l4 -4" stroke="#ffb020" strokeWidth="3" strokeLinecap="round" />
      </g>
      {/* umbrella */}
      <path d="M154 144 L148 46" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M102 58 Q148 0 198 52 Q186 44 174 52 Q162 42 150 50 Q138 42 126 52 Q114 46 102 58 Z" fill="#ff6b81" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M126 52 Q134 22 148 16 Q162 24 174 52" fill="none" stroke="#fff" strokeWidth="7" opacity=".85" />
      {/* drink */}
      <path d="M172 112 L190 112 L186 140 L176 140 Z" fill="#ffad4d" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M184 112 L192 92" stroke="#ff6b81" strokeWidth="3" strokeLinecap="round" />
      <circle cx="174" cy="112" r="5.5" fill="#b8e06a" stroke={INK} strokeWidth="2" />
      {/* deck chair */}
      <path d="M30 142 L58 84 M58 84 L70 90 M40 142 L108 142 M96 142 L116 114" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M54 90 L70 96 L56 130 L116 130 L122 118 L62 118" fill="#5bc0f0" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* lying body */}
      <path d="M66 112 Q80 102 110 110 L116 118 L68 122 Z" fill={pj} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M112 114 L144 120 L148 128" fill="none" stroke={INK} strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M112 114 L144 120 L148 128" fill="none" stroke={skin} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <ellipse cx="152" cy="131" rx="7" ry="4" fill="#ff6b81" stroke={INK} strokeWidth="2.5" />
      <path d="M82 106 Q66 76 52 84" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
      <path d="M82 106 Q66 76 52 84" fill="none" stroke={skin} strokeWidth="5" strokeLinecap="round" />
      <Head cx={66} cy={88} r={23} skin={skin} hair={hair} female={female} avatar={avatar} face="happy" uid={uid} tilt={-18} />
    </svg>
  )
}

/** Alarm clock for people who haven't checked in yet. */
export function AlarmIcon({ className }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="لسه ما سجلش">
      <path d="M34 98 l-10 14 M86 98 l10 14" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="28" cy="28" r="14" fill="#ffc94d" stroke={INK} strokeWidth="4" />
      <circle cx="92" cy="28" r="14" fill="#ffc94d" stroke={INK} strokeWidth="4" />
      <circle cx="60" cy="64" r="40" fill="#ff8a4c" stroke={INK} strokeWidth="4.5" />
      <circle cx="60" cy="64" r="31" fill="#fff" stroke={INK} strokeWidth="3" />
      <path d="M60 64 V44 M60 64 L74 72" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <circle cx="60" cy="64" r="4" fill={INK} />
      <rect x="54" y="14" width="12" height="10" rx="3" fill="#e2525e" stroke={INK} strokeWidth="3" />
    </svg>
  )
}
