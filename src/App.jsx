import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import './index.css'
import './App.css'
import musicUrl from './assets/music.mp3'

const Scene = lazy(() => import('./Scene.jsx'))
const Blindfold = lazy(() => import('./Blindfold.jsx'))

// Edit the copy / timing here. ms = how long the beat stays before the next one.
const BEATS = [
  { id: 'l1', kind: 'line', text: 'some days arrive quietly', ms: 4200 },
  { id: 'l2', kind: 'line', text: 'and some days glow, just because of you', ms: 5000 },
  { id: 'l3', kind: 'line', text: 'today is one of those days', ms: 4200 },
  { id: 'final', kind: 'final', ms: 0 },
]

const FINAL_HOLD_MS = 5500 // how long "Happy Birthday" stays before it fades to black
const FADE_MS = 2400 // fade to black

// --- music ---
// Ang blindfold ay nagsisimulang umangat ~2s pagkatapos ng tap. Kung nasa X seconds ng mp3 ang
// "bukas/drop" na gusto mong tumama sa pag-angat, ilagay ang MUSIC_START_AT = X - 2.
const MUSIC_START_AT = 0 // seconds sa mp3 kung saan magsisimula ang playback
const MUSIC_VOLUME = 0.9
const MUSIC_FADE_IN_MS = 600
const GATE_FADE_MS = 700

const PETALS = [
  { x: '6%', s: '12px', d: '22s', delay: '0s', dx: '40px', c: '#f7b6cc' },
  { x: '15%', s: '9px', d: '26s', delay: '5s', dx: '-30px', c: '#ffdce8' },
  { x: '24%', s: '14px', d: '24s', delay: '11s', dx: '36px', c: '#f7b6cc' },
  { x: '34%', s: '10px', d: '28s', delay: '2s', dx: '-44px', c: '#ffdce8' },
  { x: '45%', s: '12px', d: '23s', delay: '14s', dx: '30px', c: '#f9c6d8' },
  { x: '56%', s: '9px', d: '27s', delay: '7s', dx: '-34px', c: '#ffdce8' },
  { x: '66%', s: '14px', d: '25s', delay: '17s', dx: '42px', c: '#f7b6cc' },
  { x: '76%', s: '10px', d: '29s', delay: '3s', dx: '-38px', c: '#f9c6d8' },
  { x: '86%', s: '12px', d: '24s', delay: '9s', dx: '34px', c: '#ffdce8' },
  { x: '94%', s: '9px', d: '27s', delay: '13s', dx: '-28px', c: '#f7b6cc' },
]

function Words({ text, offset = 0 }) {
  return text.split(' ').map((w, n) => (
    <span className="word" key={n} style={{ '--i': n + offset }}>
      {w}
    </span>
  ))
}

export default function App() {
  const [i, setI] = useState(0)
  const SKIP_INTRO = true // set to false to bring back the intro
  const [phase, setPhase] = useState('gate') // gate -> (intro -> fade ->) blindfold -> open
  const [gate, setGate] = useState('wait') // wait | out | gone
  const audioRef = useRef(null)
  const sceneRef = useRef(null)
  const beat = BEATS[i]

  const handleBlindfoldDone = useCallback(() => setPhase('open'), [])

  // tap = user gesture, kaya dito lang pwedeng mag-play ang audio (iOS/Chrome rule)
  const handleTap = () => {
    if (gate !== 'wait') return
    setGate('out')
    const a = new Audio(musicUrl)
    a.loop = true
    a.volume = 0
    audioRef.current = a
    const seek = () => {
      if (MUSIC_START_AT > 0 && a.currentTime < MUSIC_START_AT - 0.3) a.currentTime = MUSIC_START_AT
    }
    a.addEventListener('loadedmetadata', seek, { once: true })
    a.addEventListener('playing', seek, { once: true })
    a.play().catch(() => {}) // kung ma-block, tahimik lang; tuloy ang experience
    const t0 = performance.now()
    const fade = () => {
      const k = Math.min((performance.now() - t0) / MUSIC_FADE_IN_MS, 1)
      a.volume = MUSIC_VOLUME * k
      if (k < 1) requestAnimationFrame(fade)
    }
    fade()
    setPhase(SKIP_INTRO ? 'blindfold' : 'intro')
    setTimeout(() => setGate('gone'), GATE_FADE_MS)
  }

  // pause kapag nakatago ang tab, ituloy pagbalik
  useEffect(() => {
    const onVis = () => {
      const a = audioRef.current
      if (!a) return
      if (document.hidden) a.pause()
      else a.play().catch(() => {})
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      audioRef.current?.pause()
    }
  }, [])

  const gateEl =
    gate === 'gone' ? null : (
      <button className={`gate${gate === 'out' ? ' is-out' : ''}`} onClick={handleTap} aria-label="Tap anywhere to continue">
        <span className="gate__text">tap anywhere to continue</span>
      </button>
    )


  // warm up the next scene's code (incl. three + gsap) while the intro plays
  useEffect(() => {
    import('./Scene.jsx')
    import('./Blindfold.jsx')
  }, [])

  useEffect(() => {
    let t
    if (phase === 'intro') {
      if (i < BEATS.length - 1) {
        t = setTimeout(() => setI((n) => n + 1), BEATS[i].ms)
      } else {
        t = setTimeout(() => setPhase('fade'), FINAL_HOLD_MS)
      }
    } else if (phase === 'fade') {
      t = setTimeout(() => setPhase('blindfold'), FADE_MS)
    }
    return () => clearTimeout(t)
  }, [phase, i])

  // (lahat ng hooks nasa itaas na nito; bawal maglagay ng hook pagkatapos ng early return)
  if (phase === 'gate') return <div className="world">{gateEl}</div>

  if (phase === 'blindfold' || phase === 'open') {
    return (
      <div className="world">
        <div className="world__scene" ref={sceneRef}>
          <Suspense fallback={null}>
            <Scene />
          </Suspense>
        </div>
        {phase === 'blindfold' && (
          <Suspense fallback={null}>
            <Blindfold sceneRef={sceneRef} onDone={handleBlindfoldDone} />
          </Suspense>
        )}
        {gateEl}
      </div>
    )
  }

  return (
    <main className="intro" aria-label="Happy Birthday">
      <div className="glow glow--a" aria-hidden="true" />
      <div className="glow glow--b" aria-hidden="true" />

      {PETALS.map((p, n) => (
        <span
          key={n}
          className="petal"
          aria-hidden="true"
          style={{ '--x': p.x, '--s': p.s, '--d': p.d, '--delay': p.delay, '--dx': p.dx, '--c': p.c }}
        />
      ))}

      <div className="grain" aria-hidden="true" />

      <div className="stage" aria-live="polite">
        {beat.kind === 'final' ? (
          <div className="final" key={beat.id}>
            <div className="final__halo" aria-hidden="true" />
            <h1 className="final__title">
              <span className="final__line">
                <Words text="Happy" />
              </span>
              <span className="final__line">
                <Words text="Birthday" offset={1} />
              </span>
            </h1>
          </div>
        ) : (
          <p key={beat.id} className="beat beat--line" style={{ '--ms': `${beat.ms}ms` }}>
            <Words text={beat.text} />
          </p>
        )}
      </div>

      <div className={`curtain${phase === 'fade' ? ' is-on' : ''}`} aria-hidden="true" />
      {gateEl}
    </main>
  )
}