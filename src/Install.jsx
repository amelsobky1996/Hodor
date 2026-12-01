import { useEffect, useState } from 'react'

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

// "Install the app" banner: native prompt on Android/Chrome, step-by-step on iPhone.
export default function Install() {
  const [prompt, setPrompt] = useState(null)
  const [ios, setIos] = useState(false)
  const [hidden, setHidden] = useState(() => {
    try { return isStandalone() || localStorage.getItem('attend-install-dismissed') === '1' } catch { return isStandalone() }
  })
  const [showIosHelp, setShowIosHelp] = useState(false)

  useEffect(() => {
    setIos(isIOS())
    const onPrompt = e => { e.preventDefault(); setPrompt(e) }
    const onInstalled = () => setHidden(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (hidden || (!prompt && !ios)) return null

  const dismiss = () => { setHidden(true); try { localStorage.setItem('attend-install-dismissed', '1') } catch { /* ignore */ } }
  const install = async () => {
    if (prompt) { prompt.prompt(); const r = await prompt.userChoice; if (r.outcome === 'accepted') setHidden(true); setPrompt(null) }
    else setShowIosHelp(true)
  }

  return (
    <>
      <div className="install">
        <img src="/apple-touch-icon.png" alt="" />
        <div className="install-text">
          <b>نزّل attend على موبايلك</b>
          <span>يفتح زي أي تطبيق، من غير المتصفح</span>
        </div>
        <button className="btn small primary" onClick={install}>تنزيل</button>
        <button className="install-x" onClick={dismiss} aria-label="إخفاء">✕</button>
      </div>
      {showIosHelp && (
        <div className="sheet-back" onClick={() => setShowIosHelp(false)}>
          <div className="sheet" onClick={e => e.stopPropagation()}>
            <h4>تنزيل على الآيفون</h4>
            <ol className="ios-steps">
              <li>افتح الموقع من <b>Safari</b></li>
              <li>دوس على زرار المشاركة <span className="ios-share">⎋</span> تحت</li>
              <li>اختار <b>Add to Home Screen</b> / <b>إضافة إلى الشاشة الرئيسية</b></li>
              <li>دوس <b>Add</b> وهتلاقي الأيقونة على الشاشة 🎉</li>
            </ol>
            <button className="btn primary" onClick={() => setShowIosHelp(false)}>تمام</button>
          </div>
        </div>
      )}
    </>
  )
}
