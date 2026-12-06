import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Microphone2Icon } from '@solar-icons/react/linear/microphone-2'
import { startBlowMic } from './blowMic.js'

// tunay na pinakamababang punto (per vertex / per instance). Ang Box3.setFromObject ay AABB lang ng naka-rotate na local boxes,
// kaya sobrang baba ng min.y para sa nakahilig na object tulad ng bouquet (nalulutang tuloy ang anino)
function lowestY(object) {
  object.updateMatrixWorld(true)
  const m = new THREE.Matrix4()
  let min = Infinity
  const see = (e, x, y, z) => {
    const wy = e[1] * x + e[5] * y + e[9] * z + e[13]
    if (wy < min) min = wy
  }
  object.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry?.attributes.position) return
    const g = o.geometry
    if (o.isInstancedMesh) {
      if (!g.boundingBox) g.computeBoundingBox()
      const { min: a, max: b } = g.boundingBox
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, m)
        m.premultiply(o.matrixWorld)
        for (let k = 0; k < 8; k++) see(m.elements, k & 1 ? b.x : a.x, k & 2 ? b.y : a.y, k & 4 ? b.z : a.z)
      }
    } else {
      const p = g.attributes.position
      const e = o.matrixWorld.elements
      for (let i = 0; i < p.count; i++) see(e, p.getX(i), p.getY(i), p.getZ(i))
    }
  })
  return min === Infinity ? 0 : min
}

// ginagamit ang parehong renderer; hinihiram lang ang basket habang bukas
export function createGiftViewer(object, envTex) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x120b0c)
  scene.environment = envTex
  scene.environmentIntensity = 0.45

  scene.add(new THREE.HemisphereLight(0xfff0e6, 0x3a2626, 1.1))
  const key = new THREE.DirectionalLight(0xffdcc0, 1.6)
  key.position.set(-1.5, 2, 2)
  scene.add(key)

  const home = { parent: object.parent, position: object.position.clone() }
  object.removeFromParent() // tanggalin muna para hindi masama ang offset ng table
  object.position.set(0, 0, 0)
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object)
  const center = box.getCenter(new THREE.Vector3())
  const radius = box.getSize(new THREE.Vector3()).length() * 0.5

  const pivot = new THREE.Group()
  object.position.copy(center).negate()
  pivot.add(object)
  scene.add(pivot)

  // malambot na anino sa ilalim + warm na pool ng ilaw, para kita na may pinagpapatungan ang object
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,222,214,0.22)')
  g.addColorStop(0.7, 'rgba(255,222,214,0.07)')
  g.addColorStop(1, 'rgba(255,222,214,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  const g2 = x.createRadialGradient(64, 64, 0, 64, 64, 40)
  g2.addColorStop(0, 'rgba(0,0,0,0.6)')
  g2.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g2
  x.fillRect(0, 0, 128, 128)
  const shadowTex = new THREE.CanvasTexture(c)
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2.2, radius * 1.6),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = lowestY(object) // pivot is still identity here, so this is in the same space
  pivot.add(shadow)

  // cake candles: flame sprites are tagged in Scene.jsx (userData.flame)
  const flames = []
  object.traverse((o) => {
    const f = o.userData.flame
    if (f) flames.push({ s: o, hl: f.hl, w: f.w, h: f.h, phase: f.phase, base: o.position.clone(), out: 0, gone: false, smoked: false, sAge: 0, smoke: null, ign: 1, igT: 99, igDelay: 0 })
  })
  flames.sort((a, b) => a.base.x - b.base.x) // they go out left to right
  const isCake = flames.length > 0

  const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 20)
  const p0 = isCake ? 0.55 : 0.38
  const view = { yaw: 0, pitch: p0, zoom: 1, touched: false, t: 0 }
  const cur = { yaw: -0.8, pitch: p0, zoom: 1.35 }
  let size = ''

  // mga parte na isa-isang papasok
  const parts = []
  object.traverse((o) => {
    const i = o.userData.intro
    if (i) parts.push({ o, y: o.position.y, ry: o.rotation.y, delay: i.delay, lift: i.y, spin: i.ry || 0 })
  })
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const ease = (v) => 1 - Math.pow(1 - THREE.MathUtils.clamp(v, 0, 1), 3)

  /* ---- candles: smoke + warm glow + blow state ---- */
  let glow = null
  let smokeTex = null
  const blowSt = { in: 0, stamp: -9, lvl: 0, time: 0, forced: -9, done: false }
  if (isCake) {
    const sc = document.createElement('canvas')
    sc.width = sc.height = 64
    const sx = sc.getContext('2d')
    const sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32)
    sg.addColorStop(0, 'rgba(235,225,225,0.55)')
    sg.addColorStop(1, 'rgba(235,225,225,0)')
    sx.fillStyle = sg
    sx.fillRect(0, 0, 64, 64)
    smokeTex = new THREE.CanvasTexture(sc)
    const avg = new THREE.Vector3()
    flames.forEach((f) => {
      f.smoke = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeTex, transparent: true, opacity: 0, depthWrite: false }))
      f.smoke.visible = false
      object.add(f.smoke)
      avg.add(f.base)
    })
    avg.divideScalar(flames.length)
    glow = new THREE.PointLight(0xffb06a, 0.12, 0.9, 2) // tune intensity if your three version differs
    glow.position.set(avg.x, avg.y + 0.05, avg.z)
    object.add(glow)
  }

  const tickCandles = (dt) => {
    const t = view.t
    const target = t < blowSt.forced ? 0.9 : t - blowSt.stamp < 0.2 ? blowSt.in : 0
    blowSt.lvl += (target - blowSt.lvl) * (1 - Math.exp(-dt * 12))
    const b = blowSt.lvl
    if (b > 0.12) blowSt.time += dt * Math.max(b, 0.5)
    else blowSt.time = Math.max(0, blowSt.time - dt * 0.5) // a weak puff: flames recover
    let alive = 0
    let lit = 0
    for (let i = 0; i < flames.length; i++) {
      const f = flames[i]
      // relight: each flame pops in (ease-out-back), left to right
      if (f.igT < f.igDelay + 0.55) {
        f.igT += dt
        const x = THREE.MathUtils.clamp((f.igT - f.igDelay) / 0.55, 0, 1)
        f.ign = x >= 1 ? 1 : 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2)
      }
      if (!f.gone && f.ign >= 1 && blowSt.time > 0.2 + i * 0.12) f.gone = true
      if (f.gone) f.out = Math.min(1, f.out + dt * 5)
      if (f.out >= 1 && !f.smoked) {
        f.smoked = true
        f.sAge = 0
        f.s.visible = false
        f.hl.visible = false
        f.smoke.visible = true
      }
      if (!f.gone) {
        alive++
        lit += f.ign
      }
      if (f.out < 1) {
        const live = (1 - f.out) * f.ign
        const k = 1 + 0.13 * Math.sin(t * 13 + f.phase) + 0.07 * Math.sin(t * 23 + f.phase * 2.1) + b * 0.35 * Math.sin(t * 41 + f.phase * 3)
        f.s.scale.set(f.w * (1 - (k - 1) * 0.4) * (1 + 0.4 * b) * live, f.h * k * (1 - 0.45 * b) * live, 1)
        f.hl.scale.set(f.w * 7 * live, f.w * 7 * live, 1)
        f.s.position.x = f.base.x + b * 0.004 * Math.sin(t * 30 + f.phase)
      }
      if (f.smoked && f.sAge < 2) {
        f.sAge += dt
        const a = Math.min(f.sAge / 2, 1)
        f.smoke.position.set(f.base.x + Math.sin(a * 6 + f.phase) * 0.006 * a, f.base.y - f.h * 0.5 + 0.01 + a * 0.1, f.base.z)
        f.smoke.scale.setScalar(0.012 + a * 0.05)
        f.smoke.material.opacity = 0.5 * (1 - a)
        if (a >= 1) f.smoke.visible = false
      }
    }
    glow.intensity = 0.12 * (lit / flames.length) * (0.92 + 0.08 * Math.sin(t * 12))
    if (!alive && !blowSt.done) {
      blowSt.done = true
      api.onOut?.()
    }
  }

  const api = {
    scene,
    camera,
    onOut: null,
    update(dt, w, h) {
      if (size !== `${w}x${h}`) {
        size = `${w}x${h}`
        camera.aspect = w / h
        camera.setViewOffset(w, h, 0, h * (isCake ? 0.14 : 0.08), w, h) // iangat para may space ang message
      }
      view.t += dt
      const sway = view.touched ? 0 : Math.sin(view.t * 0.5) * 0.35
      const k = 1 - Math.exp(-dt * 7)
      cur.yaw += (view.yaw + sway - cur.yaw) * k
      cur.pitch += (view.pitch - cur.pitch) * k
      cur.zoom += (view.zoom - cur.zoom) * k
      const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
      const mobileFrame = camera.aspect < 0.7 ? 0.88 : 1
      const dist = (radius / (half * Math.min(1, camera.aspect))) * 1.08 * mobileFrame * cur.zoom
      camera.position.set(0, Math.sin(cur.pitch) * dist, Math.cos(cur.pitch) * dist)
      camera.lookAt(0, 0, 0)
      camera.updateProjectionMatrix()
      const t = reduce ? 10 : view.t
      const enter = ease(t / 1.3)
      pivot.rotation.y = cur.yaw - (1 - enter) * 2.4
      pivot.scale.setScalar(0.55 + 0.45 * enter)
      pivot.position.y = -(1 - enter) * radius * 0.6
      for (const p of parts) {
        const left = 1 - ease((t - p.delay) / 1)
        p.o.position.y = p.y + left * p.lift
        p.o.rotation.y = p.ry + left * p.spin
      }
      if (isCake) tickCandles(dt)
    },
    rotate(dx, dy) {
      view.touched = true
      view.yaw = cur.yaw + dx * 0.012
      view.pitch = THREE.MathUtils.clamp(view.pitch + dy * 0.006, 0.05, 1.1)
    },
    zoom(f) {
      view.zoom = THREE.MathUtils.clamp(view.zoom * f, 0.55, 1.5)
    },
    // mic level 0..1, called every frame while listening
    blow(l) {
      blowSt.in = l
      blowSt.stamp = view.t
    },
    // "tap to blow" fallback: a 1.5s simulated breath
    puff() {
      blowSt.forced = view.t + 1.5
    },
    relight() {
      blowSt.time = 0
      blowSt.lvl = 0
      blowSt.forced = -9
      blowSt.done = false
      flames.forEach((f, i) => {
        f.gone = false
        f.out = 0
        f.smoked = false
        f.ign = 0 // start unlit, then ignite one by one
        f.igT = 0
        f.igDelay = 0.15 + i * 0.22
        f.s.position.x = f.base.x
        f.s.scale.set(0, 0, 1)
        f.hl.scale.set(0, 0, 1)
        f.s.visible = true
        f.hl.visible = true
        f.smoke.visible = false
      })
    },
    dispose() {
      parts.forEach((p) => {
        p.o.position.y = p.y
        p.o.rotation.y = p.ry
      })
      if (isCake) {
        flames.forEach((f) => {
          f.s.visible = true // the table scene gets its candles back, lit
          f.hl.visible = true
          f.s.position.x = f.base.x
          f.hl.scale.set(f.w * 7, f.w * 7, 1)
          f.s.scale.set(f.w, f.h, 1)
          object.remove(f.smoke)
          f.smoke.material.dispose()
        })
        object.remove(glow)
        glow.dispose()
        smokeTex.dispose()
      }
      object.position.copy(home.position)
      home.parent.add(object)
      shadow.geometry.dispose()
      shadow.material.dispose()
      shadowTex.dispose()
    },
  }
  return api
}

const COPY = {
  dyson: [
    'Dyson Airwrap',
    'This was the one you wished for last year, and I never forgot it, beb. So here it is, it’s yours now. You deserve this and so much more. Enjoy it, you’ve earned every bit of it. 🤍',
  ],
  canon: [
    'Canon PowerShot SX740 HS',
    'This one’s yours, beb. I know how much you dream of vlogging and taking pictures in Japan, so I wanted you to have something to capture every little moment of it. You deserve it. Go make beautiful memories, and film all of it. やくそく, kept. 📸',
  ],
  basket: [
    'Makeup Basket',
    'A little basket filled with all the things you’ve been wanting. It’s all yours, beb. You deserve to be spoiled, and I’m so happy I got to do this for you. Use them, enjoy them, and feel as pretty as you already are. 🤍',
  ],
  journey: [
    'Dior Saddle Bag',
    'The bag you’ve always dreamed of, beb. It’s finally yours. You work so hard and give so much of yourself to everyone, so this is me reminding you that you deserve the beautiful things too. Carry it with pride, wherever life takes you, even all the way to Japan. I’m so proud of you. Happy birthday, beb. 🤍',
  ],
  cake: ['Make a Wish', 'Close your eyes, think of your wish, then blow out the candles. Make it a good one.'],
}
const OUT_COPY = ['Wish sent', 'Keep it close to your heart. May it come true this year.']
const SHOW_MESSAGES = false

export default function GiftViewer({ gift, viewRef, onClose }) {
  const isCake = gift === 'cake'
  const [out, setOut] = useState(false)
  const [mic, setMic] = useState('idle') // idle | asking | on | denied
  const [title, message] = isCake && out ? OUT_COPY : COPY[gift]
  const long = message.length > 220
  // hides the bottom blur when the text fits or is scrolled to the end
  const syncEnd = (el) => {
    if (el) el.parentElement.dataset.end = el.scrollTop + el.clientHeight >= el.scrollHeight - 4 ? '1' : '0'
  }
  const pointers = useRef(new Map())
  const micRef = useRef(null)
  const alive = useRef(true)
  const meterRef = useRef(null)

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])

  useEffect(() => {
    alive.current = true
    const v = viewRef.current
    if (isCake && v) {
      v.onOut = () => {
        setOut(true)
        micRef.current?.stop() // mic off once the candles are out
        micRef.current = null
        setMic('idle')
        navigator.vibrate?.(40)
      }
    }
    return () => {
      alive.current = false
      micRef.current?.stop()
      micRef.current = null
    }
  }, [isCake, viewRef])

  const startMic = async () => {
    if (mic === 'asking' || mic === 'on') return
    setMic('asking')
    try {
      const m = await startBlowMic((l, raw) => {
        viewRef.current?.blow(l)
        if (meterRef.current) meterRef.current.style.transform = `scaleX(${Math.min(1, raw * 6).toFixed(2)})`
      })
      if (!alive.current) return m.stop()
      micRef.current = m
      setMic('on')
    } catch {
      setMic('denied')
    }
  }
  const relight = () => {
    viewRef.current?.relight()
    setOut(false)
  }

  const down = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    pointers.current.set(e.pointerId, [e.clientX, e.clientY])
  }
  const move = (e) => {
    const m = pointers.current
    const prev = m.get(e.pointerId)
    if (!prev) return
    const next = [e.clientX, e.clientY]
    if (m.size === 1) viewRef.current?.rotate(next[0] - prev[0], next[1] - prev[1])
    else {
      const other = [...m.entries()].find(([id]) => id !== e.pointerId)[1]
      const a = Math.hypot(prev[0] - other[0], prev[1] - other[1])
      const b = Math.hypot(next[0] - other[0], next[1] - other[1])
      if (b > 0) viewRef.current?.zoom(a / b)
    }
    m.set(e.pointerId, next)
  }
  const up = (e) => pointers.current.delete(e.pointerId)

  return (
    <div className="gv" role="dialog" aria-modal="true" aria-label={`${title} in 3D`}>
      <div
        className="gv__drag"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onWheel={(e) => viewRef.current?.zoom(e.deltaY > 0 ? 1.08 : 0.92)}
      />
      <button className="gv__close" aria-label="Close 3D view" onClick={onClose}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </button>
      {(SHOW_MESSAGES || isCake) && (
        <div className={`gv__note${SHOW_MESSAGES && long ? ' gv__note--long' : ''}`} aria-live="polite">
          {SHOW_MESSAGES && (
            <>
              <span className="gv__title">{title}</span>
              {long ? (
                <div className="gv__scroll" data-end="0">
                  <div className="gv__scrollin" ref={syncEnd} onScroll={(e) => syncEnd(e.currentTarget)} tabIndex={0} role="region" aria-label={`${title} message, scrollable`}>
                    <p className="gv__msg">{message}</p>
                  </div>
                </div>
              ) : (
                <p className="gv__msg">{message}</p>
              )}
            </>
          )}
          {isCake && (
            <div className="gv__act">
              {!out ? (
                <>
                  <button className="gv__btn gv__btn--main" onClick={startMic} disabled={mic === 'asking' || mic === 'on'} aria-pressed={mic === 'on'}>
                    <Microphone2Icon size={18} aria-hidden="true" />
                    <span>{mic === 'on' ? 'Listening… blow now' : mic === 'asking' ? 'Allow the mic…' : 'Blow with your mic'}</span>
                    {mic === 'on' && (
                      <span className="gv__meter" aria-hidden="true">
                        <i ref={meterRef} />
                      </span>
                    )}
                  </button>
                  <button className="gv__btn" onClick={() => viewRef.current?.puff()}>
                    Tap to blow
                  </button>
                </>
              ) : (
                <button className="gv__btn gv__btn--main" onClick={relight}>
                  Light them again
                </button>
              )}
              {mic === 'denied' && <p className="gv__warn">Mic isn’t available (it needs https and your permission). You can still tap to blow.</p>}
            </div>
          )}
        </div>
      )}
    </div>
  )
}