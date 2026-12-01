export default function Brand({ size = 'lg' }) {
  return (
    <div className={`brand ${size}`}>
      <img className="brand-logo" src="/logo.png" alt="ibnsina attend — حاضر! من السرير أو المكتب" />
    </div>
  )
}
