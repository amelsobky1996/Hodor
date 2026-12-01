import { SleepIcon, DeskIcon } from './icons'

export default function Brand({ size = 'lg' }) {
  return (
    <div className={`brand ${size}`}>
      <div className="brand-art">
        <SleepIcon pj="#7fb3ea" />
        <span className="brand-split" />
        <DeskIcon tie="#9b5de5" />
      </div>
      <div className="brand-word">ibnsina <span>attend</span></div>
      <div className="brand-tag">حاضر! من <b>السرير</b> أو <em>المكتب</em></div>
    </div>
  )
}
