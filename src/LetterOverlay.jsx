import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import pinUrl from './assets/PIN.svg'
import gelai1 from './assets/gelai1.svg'
import gelai2 from './assets/gelai2.svg'
import gelai3 from './assets/gelai3.svg'
import gelai4 from './assets/gelai4.svg'
import venz1 from './assets/venz1.svg'
import venz2 from './assets/venz2.svg'
import venz3 from './assets/venz3.svg'
import venz4 from './assets/venz4.svg'
import dang1 from './assets/dang1.svg'
import dang2 from './assets/dang2.svg'
import dang3 from './assets/dang3.svg'
import dang4 from './assets/dang4.svg'
import dang5 from './assets/dang5.svg'
import klent1 from './assets/klent1.svg'
import klent2 from './assets/klent2.svg'
import klent3 from './assets/klent3.svg'
import klent4 from './assets/klent4.svg'
import klent5 from './assets/klent5.svg'
import klent6 from './assets/klent6.svg'
import klent7 from './assets/klent7.svg'
import klent8 from './assets/klent8.svg'
import klent9 from './assets/klent9.svg'
import { LetterUnreadIcon } from '@solar-icons/react/linear/letter-unread'
import { LetterIcon } from '@solar-icons/react/linear/letter'


const BDAY = 'Arielle'

// ---- EDIT HERE: mensahe at litrato (photos: path sa /public, o null = placeholder) ----
const mk = (name) => ({
  name,
  spreads: [
    { photos: [null, null, null], text: `Dear ${BDAY},\n\nHappy Birthday! May this new year bring you all the happiness you deserve.` },
    { photos: [null, null], text: `You're such a kind, rare and special person, and I'm so lucky to have you in my life.` },
    { photos: [null, null, null], text: `Keep smiling and never forget how amazing you are.\n\nLots of love,\n${name}` },
  ],
})
const GELAI = {
  name: 'Gelai',
  spreads: [
    {
      photos: [gelai1, gelai2],
      text: `Happy birthday, my preetty Eryeeel!!💗\n\nI will always be forever grateful for our friendship. We may not be blood-related, but in my heart, you're my sister and best friend! 🤪`,
    },
    {
      photos: [gelai3, gelai4],
      text: `Alam mo naman na lagi akong proud sa'yo. Even though we now have our own lives and are busy with our own journeys, just know that I'm always one call away.\n\nEnjoy your special day!! I miss youuu and I love you so sooo sooo much!😘\n\nP.S. Sobrang lupet mo talaga, dahil sobrang mahal ka ni KLENT!! HAHAHAHA! 🤣💗`,
    },
  ],
}
const VENZ = {
  name: 'Venz',
  spreads: [
    {
      photos: [venz1, venz2, venz3, venz4],
      text: `HAPPYYYYYY BIRTHDAYYYY LAYDSSSS!!\n\nSANAAA DUMAMI PA LALOOO ANG PERAA MO ATT MATUPAD ANG WISHH MO,\n\nALWAYSS BE HAPPY EVERYDAY, EVERY MINUTE, AND EVERYY HOUR!!`,
    },
  ],
}
const DANCEL = {
  name: 'Dancel',
  spreads: [
    {
      photos: [dang1, dang2, dang3],
      text: `Happy birthday to my mooncake!\n\nI'm so grateful for everything we've gone through together, every memory means so much to me. I hope this year gives you all the happiness and all the things you've been wishing for.`,
    },
    {
      photos: [dang4, dang5],
      text: `You truly deserve the best, not just today but always.\n\nTo more years of laughing, growing, and making memories together!\n\nI love youu so soo much!! 😚🤍`,
    },
  ],
}
const KLENT = {
  name: 'Klent',
  spreads: [
    {
      photos: [klent1, klent2, klent3],
      text: `happy birthday to the love of my life, my favorite person, my best friend, and my prettiest girl, ayen q. 🤍\n\nthe world felt a little quieter before you. and then you came, and everything slowly started to feel like home.\n\nyou're the calm after a long day, and the one my heart keeps choosing, again and again.`,
    },
    {
      photos: [klent4, klent5, klent6],
      text: `thank you for staying through every high and low, and for loving me even on the days i was hard to love.\n\ni'm so proud of you, of every dream you carry and every storm you've walked through with your head held high. whether i'm beside you or cheering from afar, i'll always be your biggest believer.`,
    },
    {
      photos: [klent7, klent8, klent9],
      text: `may you always have good health, a full heart, and endless reasons to smile. you deserve a lifetime of the softest, sweetest things.\n\nhappy birthday, my ayen ko. i love you so much, bebe, today, tomorrow, and in every tomorrow after. 🤍`,
    },
  ],
}
const CUSTOM = { Klent: KLENT, Gelai: GELAI, Venz: VENZ, Dancel: DANCEL }
const LETTERS = ['Klent', 'Gelai', 'Venz', 'Dancel'].map((n) => CUSTOM[n] || mk(n))

// scallop centres along both slanted flap edges (viewBox 300x112)
const LACE = (() => {
  const out = []
  const edge = (x0, y0, x1, y1, nx, ny) => {
    const n = 15
    for (let i = 1; i < n; i++) {
      const t = i / n
      out.push([x0 + (x1 - x0) * t + nx * 4.5, y0 + (y1 - y0) * t + ny * 4.5])
    }
  }
  edge(0, 0, 150, 112, -0.6, 0.8)
  edge(300, 0, 150, 112, 0.6, 0.8)
  return out
})()

const PATHS = {
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  back: 'M10 7l-5 5 5 5M5 12h9a5 5 0 015 5v1',
  mail: 'M3.5 6.5h17v11h-17zM3.5 7l8.5 6.5L20.5 7',
}
function Ico({ d, s = 18 }) {
  return (
    <svg viewBox="0 0 24 24" width={s} height={s} aria-hidden="true">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
const TIER = (() => {
  const ua = navigator.userAgent
  const android = /Android/i.test(ua)
  const cores = navigator.hardwareConcurrency || 4
  const mem = navigator.deviceMemory || (android ? 4 : 8) // iOS has no deviceMemory
  if (navigator.connection?.saveData || cores < 4 || mem <= 2 || (android && mem <= 4)) return 'low'
  if (window.matchMedia('(pointer: coarse)').matches || cores < 8) return 'mid'
  return 'high'
})()

const PETALS = Array.from({ length: { low: 0, mid: 7, high: 14 }[TIER] }, (_, i) => ({
  '--x': `${(i * 37 + 5) % 100}%`,
  '--s': `${10 + (i % 4) * 4}px`,
  '--t': `${6 + (i % 5)}s`,
  '--d': `${((i * 0.43) % 3).toFixed(2)}s`,
  '--dx': `${(i % 2 ? 1 : -1) * (30 + (i % 3) * 25)}px`,
}))

function Fx({ phase }) {
  return (
    <div className="fx" aria-hidden="true">
      {phase !== 'closed' && PETALS.map((s, i) => <i key={i} className="fx__petal" style={s} />)}
    </div>
  )
}

function Heart() {
  return (
    <svg className="heart" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 21s-8.5-5.2-8.5-11.4A4.6 4.6 0 0112 6.9a4.6 4.6 0 018.5 2.7C20.5 15.8 12 21 12 21z" />
    </svg>
  )
}

function Cover({ from }) {
  return (
    <div className="pg pg--cover">

      <p className="cover__t">Happy Birthday</p>
      <p className="cover__n">{BDAY}</p>
      <span className="cover__rule"><Heart /></span>
      <p className="cover__from"><small>From</small>{from}</p>
    </div>
  )
}

// [top%, left%, rotation] — bigger polaroids; width per count in PW
const SPOTS = {
  1: [[20, 20, -3]],
  2: [[6, 5, -4], [46, 36, 4]],
  3: [[4, 4, -5], [28, 46, 4], [58, 8, -3]],
  4: [[5, 5, -4], [8, 50, 4], [48, 4, 3], [50, 50, -4]], // 2×2, bahagyang staggered
}
const PW = { 1: '60%', 2: '52%', 3: '44%', 4: '40%' }

function PhotoPage({ photos }) {
  const spots = SPOTS[photos.length] || SPOTS[3]
  return (
    <div className="pg pg--photos">
      {photos.map((src, k) => {
        const [top, left, r] = spots[k % spots.length]
        return (
          <figure className="pol" key={k} style={{ '--r': `${r}deg`, '--pw': PW[photos.length] || PW[3], top: `${top}%`, left: `${left}%` }}>
            <div className="pol__img">{src ? <img src={src} alt="" decoding="async" draggable="false" /> : <span><Heart /></span>}</div>
            <i className="pol__tape" />
          </figure>
        )
      })}
    </div>
  )
}

function TextPage({ text }) {
  const n = text.length
  const fit = n > 320 ? 0.76 : n > 260 ? 0.82 : n > 180 ? 0.9 : 1 // longer letters shrink so nothing gets cut off
  return (
    <div className="pg pg--text">
      <p style={{ '--fit': fit }}>{text}</p>
    </div>
  )
}

// page content: front(i) = right side, back(i) = left side once flipped
const front = (item, i) =>
  i === 0 ? (
    <Cover from={item.name} />
  ) : (
    <TextPage text={item.spreads[i - 1].text} />
  )
const back = (item, i) => <PhotoPage photos={item.spreads[i].photos} />
function Turn({ item, turn, onDone }) {
  const leaf = useRef(null)
  const shA = useRef(null)
  const shB = useRef(null)
  const castL = useRef(null)
  const castR = useRef(null)

  useLayoutEffect(() => {
    const state = { p: turn.d > 0 ? 0 : 1 }
    const apply = () => {
      const p = state.p
      const lift = Math.sin(Math.PI * p)
      leaf.current.style.transform = `translateZ(1px) rotateY(${-180 * p}deg)`
      shA.current.style.opacity = lift * 0.8
      shB.current.style.opacity = lift * 0.8
      castL.current.style.opacity = turn.k > 0 ? lift * p : 0
      castR.current.style.opacity = lift * (1 - p)
    }
    apply()
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tween = gsap.to(state, {
      p: turn.d > 0 ? 1 : 0,
      duration: reduce ? 0.01 : 1.2,
      ease: 'sine.inOut',
      onUpdate: apply,
      onComplete: onDone,
    })
    return () => tween.kill()
  }, [turn])

  return (
    <>
      <i className="bk__cast bk__cast--l" ref={castL} />
      <i className="bk__cast bk__cast--r" ref={castR} />
      <div className="leaf" ref={leaf}>
        <div className="leaf__face side-r">
          {front(item, turn.k)}
          <i className="leaf__sh" ref={shA} />
        </div>
        <div className="leaf__face leaf__face--back side-l">
          {back(item, turn.k)}
          <i className="leaf__sh" ref={shB} />
        </div>
      </div>
    </>
  )
}
function Book({ item, f, turn, onFlip, onDone }) {
  const left = turn ? turn.k - 1 : f - 1
  const right = turn ? turn.k + 1 : f
  const closed = (turn ? turn.to : f) === 0
  const click = (e) => {
    if (f === 0) return onFlip(1)
    const r = e.currentTarget.getBoundingClientRect()
    onFlip(e.clientX - r.left > r.width / 2 ? 1 : -1)
  }
  return (
    <div className={`bk${closed ? ' is-closed' : ''}`} onClick={click}>
      <div className="bk__shadow" />
      {left >= 0 && <div className="bk__page bk__page--l side-l">{back(item, left)}</div>}
      {right <= item.spreads.length && <div className="bk__page bk__page--r side-r">{front(item, right)}</div>}
      {turn && <Turn key={`${turn.k}-${turn.d}`} item={item} turn={turn} onDone={onDone} />}
    </div>
  )
}
function Envelope({ rel, phase, item, onTap, motion }) {
  const top = rel === 0
  const cls = `env${top && phase !== 'closed' ? ' is-open' : ''}${top && (phase === 'out' || phase === 'book') ? ' is-out' : ''}${top && phase === 'book' ? ' is-gone' : ''}`
  return (
    <div
      className={`${cls}${motion ? ` is-${motion}` : ''}`}
      style={{ '--rel': rel, opacity: rel > 3 ? 0 : 1, visibility: rel > 3 ? 'hidden' : 'visible' }}
      onClick={top ? onTap : undefined}
      role={top ? 'button' : undefined}
      aria-label={top ? `Envelope from ${item.name}` : undefined}
      tabIndex={top ? 0 : -1}
      onKeyDown={(e) => top && (e.key === 'Enter' || e.key === ' ') && onTap()}
    >
      <div className="env__shadow" />
      <div className="env__back" />
      <i className="env__side env__side--l" />
      <i className="env__side env__side--r" />
      <i className="env__side env__side--b" />
      <i className="env__light" />
      <article className="env__letter"><Cover from={item.name} /></article>
      <svg className="env__front" viewBox="0 0 300 200" aria-hidden="true">
        <defs>
          <linearGradient id="envL" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fbd5de" />
            <stop offset="1" stopColor="#e9a9ba" />
          </linearGradient>
          <linearGradient id="envR" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0" stopColor="#f6c6d2" />
            <stop offset="1" stopColor="#df98ab" />
          </linearGradient>
          <linearGradient id="envB" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffe9ee" />
            <stop offset="1" stopColor="#f3bcca" />
          </linearGradient>
          <linearGradient id="envGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fff1c9" />
            <stop offset="0.5" stopColor="#c99a52" />
            <stop offset="1" stopColor="#f7dfa6" />
          </linearGradient>
        </defs>
        <path d="M0 0 L150 108 L0 200Z" fill="url(#envL)" />
        <path d="M300 0 L150 108 L300 200Z" fill="url(#envR)" />
        <path d="M0 200 L150 98 L300 200Z" fill="#8f3f55" opacity="0.18" transform="translate(0 -4)" />
        <path d="M0 200 L150 100 L300 200Z" fill="url(#envB)" />
        <path d="M0 200 L150 100 L300 200" fill="none" stroke="url(#envGold)" strokeWidth="1.2" />
        <rect x="7" y="7" width="286" height="186" rx="3" fill="none" stroke="url(#envGold)" strokeWidth="0.9" opacity="0.85" />
      </svg>
      <span className="env__name">From: {item.name}</span>
      <div className="env__flap">
        <svg className="env__flapFront" viewBox="0 0 300 112" aria-hidden="true">
          <defs>
            <linearGradient id="envF" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f8cbd6" />
              <stop offset="1" stopColor="#ffeef2" />
            </linearGradient>
          </defs>
          {LACE.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7.5" fill="#fffdfb" />)}
          <path d="M0 0 L300 0 L150 112Z" fill="url(#envF)" />
          <path d="M0 0 L150 112 L300 0" fill="none" stroke="#fffdfb" strokeWidth="4" strokeLinejoin="round" />
          <path d="M12 3 L150 105 L288 3" fill="none" stroke="#d3a65f" strokeWidth="1" />
          {LACE.map(([x, y], i) => <circle key={`h${i}`} cx={x} cy={y} r="2" fill="#f4c4cf" />)}
        </svg>
        <div className="env__flapBack" />
      </div>
      <img className="env__seal env__seal--l" src={pinUrl} alt="" draggable="false" />
      <img className="env__seal env__seal--r" src={pinUrl} alt="" draggable="false" />
    </div>
  )
}
export default function LetterOverlay({ onClose }) {
  const n = LETTERS.length
  const [idx, setIdx] = useState(0)
  const [phase, setPhase] = useState('closed') // closed -> open -> out -> book
  const [f, setF] = useState(0)
  const [turn, setTurn] = useState(null)
  const [leaving, setLeaving] = useState(false)
  const [swap, setSwap] = useState(null) // envelope na kasalukuyang nagpapalit
  const timers = useRef([])
  const startX = useRef(null)
  const swiped = useRef(false)
  const item = LETTERS[idx]
  const S = item.spreads.length
  const book = phase === 'book'
  const busy = phase === 'open' || phase === 'out'

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  const clearAll = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }
  useEffect(() => clearAll, [])

  const close = () => {
    setLeaving(true)
    later(onClose, 380)
  }
  const toBook = () => {
    clearAll()
    setF(0)
    setTurn(null)
    setPhase('book')
  }
  const tap = () => {
    if (swap) return
    if (phase === 'closed') {
      setPhase('open')
      later(() => setPhase('out'), 2700)
      later(toBook, 4000)
    } else if (busy) toBook()
  }
  const step = (d) => {
    if (phase !== 'closed' || swap) return
    const next = (idx + d + n) % n
    setSwap({ i: d > 0 ? idx : next, type: d > 0 ? 'to-back' : 'to-front' })
    setIdx(next)
    later(() => setSwap(null), 850)
  }
  const flip = (d) => {
    if (turn) return
    const to = f + d
    if (to < 0 || to > S) {
      // past the last page (or before the cover): continue into the neighbouring letter
      const next = (idx + d + n) % n
      clearAll()
      setIdx(next)
      setF(d > 0 ? 0 : LETTERS[next].spreads.length)
      return
    }
    setTurn({ k: d > 0 ? f : to, d, to })
  }
  const done = () => {
    setF(turn.to)
    setTurn(null)
  }
  const toEnvelopes = () => {
    clearAll()
    setTurn(null)
    setF(0)
    setPhase('closed')
  }
  const go = (d) => (book ? flip(d) : step(d))

  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const swipe = {
    onPointerDown: (e) => {
      startX.current = e.clientX
      swiped.current = false
    },
    onPointerUp: (e) => {
      if (startX.current === null) return
      const dx = e.clientX - startX.current
      startX.current = null
      if (Math.abs(dx) > 45) {
        swiped.current = true
        go(dx < 0 ? 1 : -1)
      }
    },
    onClickCapture: (e) => {
      if (swiped.current) e.stopPropagation()
      swiped.current = false
    },
  }

  const view = !book ? 'env' : (turn ? turn.to : f) === 0 ? 'cover' : 'spread'
  const showPrev = phase === 'closed' || book
  const showNext = phase === 'closed' || book

  return (
    <div className={`lt lt--${view}${leaving ? ' is-out' : ''}`} data-tier={TIER} role="dialog" aria-modal="true" aria-label="Letters">
      <button className="lt__close" aria-label="Close letters" onClick={close}>
        <Ico d={PATHS.close} s={18} />
      </button>
      {book && (
        <button className="lt__back" aria-label="Back to envelopes" onClick={toEnvelopes}>
          <LetterUnreadIcon size={22} aria-hidden="true" />
        </button>
      )}
      <Fx phase={phase} />
      <div className="lt__stage" {...swipe}>
        <div className={`lt__stack${book ? ' is-book' : ''}${busy ? ' is-opening' : ''}`}>
          {LETTERS.map((it, i) => (
            <Envelope key={it.name} rel={(i - idx + n) % n} phase={phase} item={it} onTap={tap} motion={swap?.i === i ? swap.type : null} />
          ))}
        </div>
        {book && <Book key={item.name} item={item} f={f} turn={turn} onFlip={flip} onDone={done} />}
        {showPrev && (
          <button className="side side--l" aria-label={book ? 'Previous page' : 'Previous letter'} onClick={() => go(-1)}>
            <Ico d={PATHS.prev} s={22} />
          </button>
        )}
        {showNext && (
          <button className="side side--r" aria-label={book ? (f === S ? 'Next letter' : 'Next page') : 'Next letter'} onClick={() => go(1)}>
            <Ico d={PATHS.next} s={22} />
          </button>
        )}
      </div>
      <div className="lt__dock">
        {book && f === S && !turn && (
          <button className="lt__primary" onClick={() => go(1)}>
            <span>Next: {LETTERS[(idx + 1) % n].name}</span>
            <Ico d={PATHS.next} s={18} />
          </button>
        )}
        {phase === 'closed' && (
          <>
            <p className="lt__hint">Letter {idx + 1} of {n}</p>
            <button className="lt__primary" onClick={tap}>
              <LetterIcon size={20} aria-hidden="true" /> <span>Open this letter</span>
            </button>
          </>
        )}
      </div>
    </div>
  )
}