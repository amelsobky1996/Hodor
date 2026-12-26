// Tiny synthesized sound effects (no audio files). Muted state is remembered per browser.
let ctx = null
const KEY = 'attend-muted'

export const isMuted = () => { try { return localStorage.getItem(KEY) === '1' } catch { return false } }
export const setMuted = m => { try { localStorage.setItem(KEY, m ? '1' : '0') } catch { /* ignore */ } }

function ac() {
  if (!ctx) {
    const C = window.AudioContext || window.webkitAudioContext
    if (!C) return null
    ctx = new C()
  }
  if (ctx.state === 'suspended') ctx.resume()
  return ctx
}

function noise(a, seconds) {
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * seconds), a.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const src = a.createBufferSource()
  src.buffer = buf
  return src
}

function tone(a, { type = 'sine', from, to = from, at = 0, dur, vol = .2 }) {
  const t = a.currentTime + at
  const o = a.createOscillator(); const g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(from, t)
  o.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + .02)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(a.destination)
  o.start(t); o.stop(t + dur + .05)
}

function filteredNoise(a, { at = 0, dur, freq, type = 'lowpass', vol = .3, attack = .05, q = 1 }) {
  const t = a.currentTime + at
  const n = noise(a, dur + .1); const f = a.createBiquadFilter(); const g = a.createGain()
  f.type = type; f.frequency.value = freq; f.Q.value = q
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  n.connect(f).connect(g).connect(a.destination)
  n.start(t); n.stop(t + dur + .1)
}

const SOUNDS = {
  // snore: in… and out
  home: a => {
    filteredNoise(a, { dur: .7, freq: 380, vol: .35, attack: .35, q: 4 })
    tone(a, { type: 'sawtooth', from: 70, to: 60, dur: .7, vol: .05 })
    filteredNoise(a, { at: .8, dur: .6, freq: 900, vol: .18, attack: .1 })
  },
  // furious typing
  office: a => { for (let i = 0; i < 9; i++) filteredNoise(a, { at: i * .07 + Math.random() * .03, dur: .03, freq: 2500, type: 'highpass', vol: .25, attack: .004 }) },
  // big sigh
  outside: a => {
    filteredNoise(a, { dur: .9, freq: 700, vol: .3, attack: .15 })
    tone(a, { type: 'triangle', from: 260, to: 120, dur: .8, vol: .08 })
  },
  // waves + a happy whistle
  leave: a => {
    filteredNoise(a, { dur: 1.2, freq: 600, vol: .28, attack: .5 })
    tone(a, { from: 1200, to: 1600, at: .2, dur: .15, vol: .06 })
    tone(a, { from: 1600, to: 1100, at: .38, dur: .2, vol: .06 })
  },
  // alarm clock
  none: a => { for (let i = 0; i < 4; i++) tone(a, { type: 'square', from: 1046, at: i * .16, dur: .09, vol: .08 }) },
  poke: a => tone(a, { from: 600, to: 120, dur: .35, vol: .18 }),
  ding: a => { tone(a, { from: 880, dur: .5, vol: .15 }); tone(a, { from: 1320, at: .08, dur: .6, vol: .1 }) },
}

export function play(name) {
  if (isMuted()) return
  const a = ac()
  if (a && SOUNDS[name]) SOUNDS[name](a)
}
