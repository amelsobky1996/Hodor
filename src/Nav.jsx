// Line icons in the Digital Tasks Tracker style.
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' }

export const NavIcon = ({ name }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden {...P}>
    {name === 'today' && <><path d="M3 11.5 12 4l9 7.5" /><path d="M5 10v10h14V10" /><path d="M10 20v-5h4v5" /></>}
    {name === 'mine' && <><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>}
    {name === 'report' && <><path d="M4 20V10M10 20V4M16 20v-7M21 20H3" /></>}
    {name === 'admin' && <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></>}
    {name === 'logout' && <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><path d="M10 16l-4-4 4-4M6 12h10" /></>}
    {name === 'bell' && <><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></>}
    {name === 'sound' && <><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11" /></>}
    {name === 'mute' && <><path d="M4 10v4h4l5 4V6L8 10z" /><path d="M17 9.5l4 5M21 9.5l-4 5" /></>}
    {name === 'trophy' && <><path d="M8 4h8v5a4 4 0 0 1-8 0z" /><path d="M8 6H5v1a3 3 0 0 0 3 3M16 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M10 17h4" /></>}
    {name === 'office' && <><rect x="4" y="3.5" width="16" height="17" rx="2" /><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10 20.5v-4h4v4" /></>}
    {name === 'quote' && <><path d="M5 11h4v6H4v-4a6 6 0 0 1 3-5M15 11h4v6h-5v-4a6 6 0 0 1 3-5" /></>}
    {name === 'users' && <><circle cx="9" cy="8" r="3.2" /><path d="M3 19a6 6 0 0 1 12 0M16 4.5a3 3 0 0 1 0 6M18 19a5 5 0 0 0-2.5-4.3" /></>}
    {name === 'pulse' && <><path d="M3 12h4l2-5 4 10 2-5h6" /></>}
  </svg>
)
