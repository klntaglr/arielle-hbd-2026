import { useEffect, useRef, useState } from 'react'
import { HugeiconsIcon } from '@hugeicons/react'
import { CubeIcon } from '@hugeicons/core-free-icons'
import { StarFallIcon } from '@solar-icons/react/linear/star-fall'
import LetterOverlay from './LetterOverlay.jsx'
import GiftViewer, { createGiftViewer } from './GiftViewer.jsx'
import { buildDyson, buildCanon } from './giftModels.js'
import pinUrl from './assets/PIN.svg'
import jpUrl from './assets/jp.svg'
import jp1Url from './assets/jp1.svg'
import patsUrl from './assets/PATS.svg'
import ticketUrl from './assets/ticket.svg'
import passportUrl from './assets/passport.svg'
import arielleUrl from './assets/ayen.svg'
import { buildSaddleBag } from './bagModel.js'
import * as THREE from 'three'
import gsap from 'gsap'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import gvFont from './assets/great-vibes-subset.typeface.json'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'    
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
// (deleted: BokehPass import, DoF was blurring the whole scene)

/* ---------- constants ---------- */
const TOP = 0.752 // table cloth surface
const FONT = '"Great Vibes", cursive'
const ROSE_PINKS = [0xe9a7b8, 0xf0bfcb, 0xd98ea3, 0xf4d3d9, 0xf6e8dc, 0xe3a0b0]
const BALLOON_COLORS = [0xfff6ee, 0xfaf0e4, 0xf7e2dc, 0xfff6ee, 0xf3c9d2, 0xfdf3ea]

// intro dolly: wide establishing shot (couch + gift table) -> dahan-dahang lapit -> Cake stop
// 7 keys: 0 close-up -> 1 push-in -> 2 pull back -> 3 left start -> 4 sweep mid -> 5 right end -> 6 = Cake stop
// 14 keys: 0 wide -> 1 lapit -> 2 couch side -> 3..5 tour pakanan -> 6 far right
//          -> 7 Gift Table -> 8 Dyson -> 9 Journey -> 10 Camera -> 11 Basket -> 12 pull-back -> 13 = Cake stop
const CAM = [
  [0.35, 1.55, 3.6],
  [0.35, 1.55, 3.1],
  [-1.9, 1.4, 1.7],
  [-0.7, 1.5, 2.9],
  [0.5, 1.55, 3.0],
  [1.8, 1.5, 2.7],
  [2.9, 1.45, 2.3],
  [2.9, 1.45, 0.7], // Gift Table
  [2.05, 1.25, -1.35], // Dyson
  [2.45, 1.28, -1.3], // Journey
  [3.13, 1.17, -1.34], // Camera
  [3.43, 1.4, -1.26], // Basket
  [2.4, 1.55, 2.4], // pull-back
  [0.25, 1.4, 2.1], // = Cake stop, dito mismo mag-land ang intro
]
const TGT = [
  [0.35, 1.25, -1.0],
  [0.35, 1.25, -1.0],
  [-2.3, 1.05, -1.8],
  [-0.3, 1.25, -1.0],
  [0.45, 1.3, -1.0],
  [1.7, 1.2, -1.1],
  [2.6, 1.15, -1.3],
  [2.95, 1.0, -2.25],
  [2.03, 0.84, -2.2],
  [2.45, 0.98, -2.25],
  [3.11, 0.89, -2.26],
  [3.45, 0.98, -2.24],
  [1.2, 1.25, -1.0],
  [0.25, 1.3, -1.0],
]
const FOVS = [38, 38, 38, 38, 38, 38, 38, 36, 26, 28, 24, 28, 40, 55] // landscape; ang huli = Cake/default view
// portrait phones: world width to fit at the look-target distance, per CAM/TGT key (smaller = closer)
const INTRO_WP = [1.7, 1.6, 1.9, 1.6, 1.6, 1.5, 1.5, 1.8, 0.5, 0.6, 0.34, 0.48, 1.7, 2.15]

// Tour stops: p = camera pos, t = look target, w = world width that must fit on screen, fov = min vertical fov
// w = width to fit on landscape, wp = width to fit on portrait phones (smaller = closer)
const STOPS = [
  { label: 'Cake', p: [0.25, 1.4, 2.1], t: [0.25, 1.3, -1.0], w: 3.4, wp: 2.15, fov: 38, fovl: 55 }, 
  { label: 'Flowers', p: [-1.0, 1.3, 2.0], t: [-0.95, 0.9, 0.1], w: 2.0, wp: 1.15, fov: 34 },
  { label: 'Dyson Airwrap', p: [2.05, 1.25, -1.35], t: [2.03, 0.84, -2.2], w: 0.55, wp: 0.5, fov: 26 },
  { label: 'Dior Saddle Bag', p: [2.45, 1.3, -1.3], t: [2.45, 1.03, -2.25], w: 0.66, wp: 0.6, fov: 28 },
  { label: 'Camera', p: [3.13, 1.17, -1.34], t: [3.11, 0.89, -2.26], w: 0.38, wp: 0.34, fov: 24 },
  { label: 'Makeup Basket', p: [3.43, 1.4, -1.26], t: [3.45, 0.98, -2.24], w: 0.52, wp: 0.48, fov: 28 },
  { label: 'Letters', p: [3.72, 1.2, -1.65], t: [3.72, 0.86, -2.25], w: 0.3, wp: 0.24, fov: 24 },
  { label: 'Teddy', p: [-1.7, 1.25, 0.7], t: [-2.6, 0.7, -2.0], w: 2.6, wp: 1.7, fov: 40 },
]

const GIFT_STOPS = { 'Cake': 'cake', 'Dyson Airwrap': 'dyson', 'Camera': 'canon', 'Makeup Basket': 'basket', 'Dior Saddle Bag': 'journey' }

const mulberry = (a) => () => {
  a |= 0
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// reusable temps (no allocation in the loop or builders)
const _o = new THREE.Object3D()
const _c = new THREE.Color()
const _up = new THREE.Vector3(0, 1, 0)
const _d = new THREE.Vector3()
const _camP = new THREE.Vector3()
const _tgtP = new THREE.Vector3()
const FOCUS = new THREE.Vector3(0.12, 0.95, 0.05) // the cake

function detectTier() {
  const cores = navigator.hardwareConcurrency || 4
  const mem = navigator.deviceMemory || 4
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const saveData = !!(navigator.connection && navigator.connection.saveData)
  const android = /Android/i.test(navigator.userAgent)
  if (saveData || cores < 4 || mem < 3) return 'low'
  if (android && (mem <= 4 || cores < 8)) return 'low'
  if (coarse || cores < 8 || mem < 6) return 'mid'
  return 'high'
}

const std = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, ...o })

/* ---------- canvas textures ---------- */
function glowTexture(stops) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32)
  stops.forEach(([t, col]) => g.addColorStop(t, col))
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

function makeBannerTexture() {
  const W = 2048
  const H = 1024
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const draw = () => {
    const x = canvas.getContext('2d')
    x.clearRect(0, 0, W, H)
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.lineJoin = 'round'
    const lines = [
      ['Happy 23rd', 900, 300],
      ['Birthday', 1140, 730],
    ]
    // shrink-to-fit so "Happy 23rd" never leaves the canvas
    const fit = (t) => {
      let size = 430
      x.font = `${size}px ${FONT}`
      const w = x.measureText(t).width
      if (w > 1760) size = Math.floor((size * 1760) / w)
      x.font = `${size}px ${FONT}`
    }
    const g = x.createLinearGradient(260, 120, 1800, 900)
    g.addColorStop(0, '#fffafc')
    g.addColorStop(0.35, '#ffeaf1')
    g.addColorStop(0.6, '#fddbe7')
    g.addColorStop(0.85, '#ffeef4')
    g.addColorStop(1, '#fffafc')
    x.shadowColor = 'rgba(244,170,196,0.28)'
    x.shadowBlur = 16
    x.shadowOffsetY = 6
    x.lineWidth = 20
    x.strokeStyle = '#f6c8d8'
    lines.forEach(([t, lx, ly]) => {
      fit(t)
      x.strokeText(t, lx, ly)
    })
    x.shadowColor = 'transparent'
    x.fillStyle = g
    lines.forEach(([t, lx, ly]) => {
      fit(t)
      x.fillText(t, lx, ly)
    })
    // glitter speckles, drawn only on top of the letters
    x.globalCompositeOperation = 'source-atop'
    const r = mulberry(5)
    for (let i = 0; i < 5200; i++) {
      x.fillStyle = r() > 0.45 ? `rgba(255,250,252,${0.35 + r() * 0.6})` : `rgba(250,196,214,${0.22 + r() * 0.35})`
      const s = 1.5 + r() * 4
      x.fillRect(r() * W, r() * H, s, s)
    }
    x.globalCompositeOperation = 'source-over'
    tex.needsUpdate = true
  }
  draw()
  return { tex, draw }
}

function makeCakeTextTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 320
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  const draw = () => {
    const x = canvas.getContext('2d')
    x.clearRect(0, 0, 512, 320)
    x.font = `92px ${FONT}`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.lineWidth = 4
    x.strokeStyle = 'rgba(214,128,156,0.85)'
    x.fillStyle = '#f2b9ca'
    for (const [t, ty] of [['Happy 23rd', 56], ['Birthday', 138], ['Arielle', 220]]) {
      x.strokeText(t, 256, ty)
      x.fillText(t, 256, ty)
    }
    // small heart
    x.save()
    x.translate(256, 292)
    x.scale(0.7, 0.7)
    x.beginPath()
    x.moveTo(0, 14)
    x.bezierCurveTo(-26, -4, -14, -26, 0, -12)
    x.bezierCurveTo(14, -26, 26, -4, 0, 14)
    x.fill()
    x.restore()
    tex.needsUpdate = true
  }
  draw()
  return { tex, draw }
}
function makeCityFireworks(tier) {
  const w = tier === 'low' ? 256 : tier === 'mid' ? 384 : 512
  const h = Math.round(w * 1.25)
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')

  // static skyline (transparent sky), drawn once: 3 depth layers with lit windows
  const sky = document.createElement('canvas')
  sky.width = w
  sky.height = h
  const s = sky.getContext('2d')
  const rnd = mulberry(7)
  const layers = [
    { minH: 0.16, maxH: 0.34, color: '#141a30', win: 0.16 },
    { minH: 0.1, maxH: 0.28, color: '#0b0f20', win: 0.26 },
    { minH: 0.06, maxH: 0.2, color: '#05070f', win: 0.34 },
  ]
  layers.forEach((L, li) => {
    let bx = -rnd() * 20
    while (bx < w) {
      const bw = w * (0.05 + rnd() * 0.07)
      const bh = h * (L.minH + rnd() * (L.maxH - L.minH))
      s.fillStyle = L.color
      s.fillRect(bx, h - bh, bw, bh)
      const cw = 3 + li
      const ch = 5 + li * 2
      for (let wy = h - bh + 6; wy < h - 4; wy += ch + 3) {
        for (let wx = bx + 4; wx < bx + bw - cw - 2; wx += cw + 3) {
          if (rnd() < L.win) {
            s.fillStyle =
              rnd() > 0.3
                ? `rgba(255,${190 + ((rnd() * 40) | 0)},120,${0.5 + rnd() * 0.4})`
                : 'rgba(255,245,235,0.8)'
            s.fillRect(wx, wy, cw, ch)
          }
        }
      }
      bx += bw + rnd() * 4
    }
  })

  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace

  const BURSTS = [
    { period: 4.2, off: 0.0, seed: 101 },
    { period: 5.1, off: 1.7, seed: 202 },
    { period: 6.3, off: 3.1, seed: 303 },
    { period: 3.7, off: 2.4, seed: 404 },
  ]
  const HUES = [340, 22, 45, 320, 190, 280]
  const N = tier === 'low' ? 20 : tier === 'mid' ? 40 : 64
  const RISE = 0.9
  const LIFE = 2.6
  let flash = 0
  let last = -1

  const draw = (t) => {
    x.globalCompositeOperation = 'source-over'
    const bg = x.createLinearGradient(0, 0, 0, h)
    bg.addColorStop(0, '#04060f')
    bg.addColorStop(0.55, '#0b1022')
    bg.addColorStop(0.85, '#2a1c2e')
    bg.addColorStop(1, '#40282f')
    x.fillStyle = bg
    x.fillRect(0, 0, w, h)
    x.globalCompositeOperation = 'lighter'
    flash = 0

    for (const B of BURSTS) {
      const u = t + B.off
      const cyc = Math.floor(u / B.period)
      const a = u - cyc * B.period
      const r = mulberry(B.seed + cyc * 7919)
      const ox = w * (0.2 + r() * 0.6)
      const oy = h * (0.12 + r() * 0.26)
      const hue = HUES[(r() * HUES.length) | 0]

      if (a < RISE) {
        const k = a / RISE
        const ry = h * 0.7 - (h * 0.7 - oy) * (1 - (1 - k) * (1 - k))
        x.strokeStyle = 'rgba(255,200,140,0.35)'
        x.lineWidth = 1.2
        x.beginPath()
        x.moveTo(ox, ry)
        x.lineTo(ox, ry + 16)
        x.stroke()
        x.fillStyle = 'rgba(255,225,170,0.95)'
        x.beginPath()
        x.arc(ox, ry, 1.8, 0, 6.2832)
        x.fill()
        continue
      }
      const age = a - RISE
      if (age > LIFE) continue
      const f = age / LIFE
      const fade = (1 - f) * (1 - f)
      if (age < 0.25) flash = Math.max(flash, 1 - age / 0.25)

      const gr = x.createRadialGradient(ox, oy, 0, ox, oy, w * 0.3)
      gr.addColorStop(0, `hsla(${hue},100%,70%,${0.28 * fade})`)
      gr.addColorStop(1, `hsla(${hue},100%,60%,0)`)
      x.fillStyle = gr
      x.fillRect(ox - w * 0.3, oy - w * 0.3, w * 0.6, w * 0.6)

      const speed = w * (0.45 + r() * 0.12)
      const rr = mulberry(B.seed * 3 + cyc)
      const G = h * 0.03
      const pa = Math.max(age - 0.07, 0)
      const d1 = 1 - Math.exp(-2.4 * age)
      const d0 = 1 - Math.exp(-2.4 * pa)
      x.lineWidth = 1.4
      for (let i = 0; i < N; i++) {
        const ang = rr() * 6.2832
        const sp = speed * (0.45 + rr() * 0.55)
        const hs = rr() * 30 - 15
        const cx = Math.cos(ang) * sp / 2.4
        const cy = Math.sin(ang) * sp / 2.4
        const x1 = ox + cx * d1
        const y1 = oy + cy * d1 + G * age * age
        const x0 = ox + cx * d0
        const y0 = oy + cy * d0 + G * pa * pa
        const tw = (0.65 + 0.35 * Math.sin(age * 30 + i)) * fade
        x.strokeStyle = `hsla(${hue + hs},100%,75%,${0.9 * tw})`
        x.beginPath()
        x.moveTo(x0, y0)
        x.lineTo(x1, y1)
        x.stroke()
        x.fillStyle = `hsla(${hue + hs},100%,88%,${tw})`
        x.fillRect(x1 - 1, y1 - 1, 2, 2)
      }
    }
    x.globalCompositeOperation = 'source-over'
    x.drawImage(sky, 0, 0)
    tex.needsUpdate = true
  }

  draw(0)
  const step = tier === 'low' ? 1 / 10 : tier === 'mid' ? 1 / 15 : 1 / 24
  const update = (t) => {
    if (t - last >= step) {
      last = t
      draw(t)
    }
    return flash
  }
  return { tex, update }
}
function makeWallTexture() {
  const w = 1024
  const h = 512
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const x = c.getContext('2d')
  const g = x.createRadialGradient(w * 0.55, h * 0.55, 20, w * 0.5, h * 0.5, w * 0.62)
  g.addColorStop(0, '#e9d3c0')
  g.addColorStop(0.55, '#c9ae9d')
  g.addColorStop(1, '#6f5750')
  x.fillStyle = g
  x.fillRect(0, 0, w, h)
  const rnd = mulberry(21)
  const img = x.getImageData(0, 0, w, h)
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (rnd() - 0.5) * 9
    img.data[i] += n
    img.data[i + 1] += n
    img.data[i + 2] += n
  }
  x.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/* ---------- silk bow geometry (built once, shared by every bow) ---------- */
function ribbonStrip(pts, widthAt, dirAt, segs = 26, notch = 0) {
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  const P = new THREE.Vector3()
  const T = new THREE.Vector3()
  const D = new THREE.Vector3()
  const pos = []
  const uv = []
  const idx = []
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    curve.getPoint(t, P)
    curve.getTangent(t, T)
    dirAt(t, D)
    const hw = widthAt(t) * 0.5
    const cut = i === segs ? notch : 0 // V-cut on the tail end
    pos.push(
      P.x - D.x * hw, P.y - D.y * hw, P.z - D.z * hw,
      P.x - T.x * cut, P.y - T.y * cut, P.z - T.z * cut,
      P.x + D.x * hw, P.y + D.y * hw, P.z + D.z * hw,
    )
    uv.push(0, t, 0.5, t, 1, t)
    if (i < segs) {
      const a = i * 3
      idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function makeBowGeo() {
  const parts = []
  const loopPts = [[0.04, 0.03], [0.3, 0.17], [0.62, 0.22], [0.9, 0.11], [0.96, 0], [0.9, -0.08], [0.62, -0.1], [0.3, -0.04], [0.04, -0.02]]
  for (const sx of [-1, 1]) {
    // two layered loops per side: big one + smaller one tucked under, rotated
    ;[[1, 0.2, 0], [0.7, -0.28, -0.03]].forEach(([sc, rz, zo]) => {
      const g = ribbonStrip(
        loopPts.map(([x, z]) => new THREE.Vector3(x, 0, z)),
        (t) => 0.2 + 0.16 * Math.sin(Math.PI * t), // ribbon flares at the loop's belly
        (t, d) => d.set(0, 1, 0.3 * Math.sin(Math.PI * t)).normalize(),
        32,
      )
      g.scale(sx * sc, sc, sc)
      g.rotateZ(rz * sx)
      g.translate(0, 0, zo)
      parts.push(g)
    })
    // tail with a V-cut end
    const tail = ribbonStrip(
      [[0, -0.02, 0.02], [0.06, -0.2, 0.06], [0.15, -0.5, 0.04], [0.2, -0.85, 0.09]].map(([x, y, z]) => new THREE.Vector3(x * sx, y, z)),
      () => 0.19,
      (t, d) => d.set(1, 0, 0.15 * sx),
      18,
      0.06,
    )
    parts.push(tail)
  }
  const knot = new THREE.SphereGeometry(0.13, 16, 12)
  knot.scale(1.05, 1.25, 0.8)
  knot.translate(0, 0, 0.04)
  parts.push(knot)
  const merged = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return merged
}

function makeNoteTexture(text) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 160
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const draw = () => {
    const x = canvas.getContext('2d')
    x.fillStyle = '#fbf1e6'
    x.fillRect(0, 0, 256, 160)
    x.strokeStyle = 'rgba(200,150,150,0.5)'
    x.lineWidth = 4
    x.strokeRect(6, 6, 244, 148)
    x.font = `64px ${FONT}`
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillStyle = '#b8606f'
    x.fillText(text, 128, 84)
    tex.needsUpdate = true
  }
  draw()
  return { tex, draw }
}

/* ---------- baked vertex-color props ---------- */
function paint(g, hex) {
  const n = g.attributes.position.count
  const col = new Float32Array(n * 3)
  _c.setHex(hex)
  for (let i = 0; i < n; i++) {
    col[i * 3] = _c.r
    col[i * 3 + 1] = _c.g
    col[i * 3 + 2] = _c.b
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  return g
}

// items: [geometry, hex, [x,y,z], [rx,ry,rz], [sx,sy,sz]] -> ONE merged geometry
function bake(items) {
  const parts = items.map(([geo, hex, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]]) => {
    const g = geo.clone()
    _o.position.set(p[0], p[1], p[2])
    _o.rotation.set(r[0], r[1], r[2])
    _o.scale.set(s[0], s[1], s[2])
    _o.updateMatrix()
    g.applyMatrix4(_o.matrix)
    return paint(g, hex)
  })
  const m = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  return m
}

/* ---------- flowers built from real petals ---------- */
const PEONY = [
  { n: 5, r: 0.004, h: 0.03, w: 0.03, tilt: -0.05, cup: 1.6, curl: -0.2, shade: 0.55 },
  { n: 7, r: 0.01, h: 0.036, w: 0.04, tilt: 0.1, cup: 1.4, curl: 0, shade: 0.65 },
  { n: 9, r: 0.018, h: 0.042, w: 0.048, tilt: 0.25, cup: 1.2, curl: 0.2, shade: 0.75 },
  { n: 11, r: 0.028, h: 0.048, w: 0.056, tilt: 0.45, cup: 1.0, curl: 0.4, shade: 0.85 },
  { n: 12, r: 0.038, h: 0.05, w: 0.064, tilt: 0.7, cup: 0.8, curl: 0.7, shade: 0.95 },
  { n: 13, r: 0.05, h: 0.05, w: 0.07, tilt: 1.0, cup: 0.6, curl: 1.0, shade: 1 },
  { n: 15, r: 0.058, h: 0.052, w: 0.078, tilt: 1.25, cup: 0.5, curl: 1.2, shade: 1 },
  { n: 16, r: 0.066, h: 0.052, w: 0.082, tilt: 1.5, cup: 0.45, curl: 1.3, shade: 0.98 },
]
const CARN = [
  { n: 6, r: 0.004, h: 0.04, w: 0.022, tilt: 0.1, cup: 0.5, curl: 0, shade: 0.6 },
  { n: 9, r: 0.01, h: 0.046, w: 0.028, tilt: 0.3, cup: 0.5, curl: 0.3, shade: 0.72 },
  { n: 11, r: 0.018, h: 0.05, w: 0.034, tilt: 0.55, cup: 0.4, curl: 0.6, shade: 0.85 },
  { n: 12, r: 0.026, h: 0.05, w: 0.038, tilt: 0.85, cup: 0.4, curl: 0.8, shade: 1 },
]
const ROSEL = [
  { n: 3, r: 0.003, h: 0.026, w: 0.02, tilt: 0, cup: 1.4, curl: 0, shade: 0.6 },
  { n: 4, r: 0.007, h: 0.03, w: 0.026, tilt: 0.12, cup: 1.2, curl: 0, shade: 0.72 },
  { n: 5, r: 0.012, h: 0.034, w: 0.032, tilt: 0.3, cup: 1.0, curl: 0.3, shade: 0.85 },
  { n: 6, r: 0.018, h: 0.034, w: 0.036, tilt: 0.6, cup: 0.8, curl: 0.7, shade: 1 },
]

// real rose: tight spiral bud in the middle, 6 wrapping layers, rolled outer petals
const ROSEB = [
  { n: 3, r: 0.002, h: 0.03, w: 0.026, tilt: -0.1, cup: 2.2, curl: -0.3, shade: 0.55 },
  { n: 4, r: 0.006, h: 0.034, w: 0.034, tilt: 0.05, cup: 1.9, curl: -0.1, shade: 0.65 },
  { n: 5, r: 0.011, h: 0.038, w: 0.042, tilt: 0.2, cup: 1.6, curl: 0.1, shade: 0.78 },
  { n: 6, r: 0.017, h: 0.04, w: 0.05, tilt: 0.42, cup: 1.3, curl: 0.35, shade: 0.9 },
  { n: 7, r: 0.024, h: 0.04, w: 0.056, tilt: 0.7, cup: 1.0, curl: 0.7, shade: 1 },
  { n: 8, r: 0.03, h: 0.038, w: 0.06, tilt: 1.0, cup: 0.8, curl: 1.0, shade: 1 },
]

function makeBloom(layers, { ruffle = 0, serr = 0, scale = 1, seg = 8, seed = 3 } = {}) {
  const rnd = mulberry(seed)
  const parts = []
  const tmp = new THREE.Object3D()
  tmp.rotation.order = 'YXZ'
  layers.forEach((L, li) => {
    for (let j = 0; j < L.n; j++) {
      const a = (j / L.n) * Math.PI * 2 + li * 0.9 + (j % 2) * 0.1 + (rnd() - 0.5) * 0.18
      const sz = 0.92 + rnd() * 0.18 // petal-to-petal size variation
      const twist = (rnd() - 0.5) * 0.5
      const stag = (j % 2) * 0.0012 + li * 0.0004 // stagger so overlapping petals stack instead of intersecting
      const g = new THREE.PlaneGeometry(1, 1, serr ? seg + 2 : seg, seg)
      const p = g.attributes.position
      const col = new Float32Array(p.count * 3)
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i)
        const v = p.getY(i) + 0.5
        // broad, rounded petal (no pointed tips)
        const cap = v < 0.55 ? 1 : Math.max(Math.sqrt(Math.max(1 - Math.pow((v - 0.55) / 0.45, 2), 0)), 0.4)
        const wf = (0.5 + 0.5 * Math.min(v / 0.45, 1)) * cap
        const hh = L.h * sz * (1 + serr * 0.14 * Math.sin(u * 26 + j) * v * v) // frilled tips (carnation)
        const z =
          -L.cup * u * u * 4 * L.w * 0.35 +
          L.curl * v * v * L.h * 0.5 +
          ruffle * Math.sin(u * 16 + j * 2 + li) * v * v * L.h * 0.22 + // ruffled edge (peony)
          twist * u * v * L.h * 0.5 // slight twist
        p.setXYZ(i, u * L.w * sz * wf, v * hh, z)
        // deeper blush at the heart -> pale at the tips
        const c = (0.6 + 0.4 * v) * L.shade
        col[i * 3] = c
        col[i * 3 + 1] = c * (0.82 + 0.18 * v)
        col[i * 3 + 2] = c * (0.85 + 0.15 * v)
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3))
      g.computeVertexNormals()
      tmp.position.set(Math.sin(a) * L.r, stag, Math.cos(a) * L.r)
      tmp.rotation.set(L.tilt + (rnd() - 0.5) * 0.12, a, 0)
      tmp.updateMatrix()
      g.applyMatrix4(tmp.matrix)
      parts.push(g)
    }
  })
  const merged = mergeGeometries(parts)
  merged.scale(scale, scale, scale)
  parts.forEach((g) => g.dispose())
  return merged
}

/* ---------- cake: fluted piped shell (ribs run up the cake) ---------- */
function makeShellGeo() {
  const g = new THREE.SphereGeometry(1, 16, 10)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const k = 1 + 0.16 * Math.cos(Math.atan2(z, x) * 9) * (1 - Math.abs(y) * 0.5)
    p.setX(i, x * k)
    p.setZ(i, z * k)
  }
  g.computeVertexNormals()
  return g
}

/* ---------- piped fan shell: ridges radiate from a hinge (local +Y = up, +X = out of the wall, Z = along the wall) ---------- */
function makeFanShellGeo(ridges = 7) {
  const proto = new THREE.SphereGeometry(1, 6, 4)
  const parts = []
  const rw = Math.min(0.3, (1.9 / Math.max(ridges - 1, 1)) * 0.55) // ridge half-width
  for (let i = 0; i < ridges; i++) {
    const f = ridges === 1 ? 0 : (i / (ridges - 1)) * 2 - 1 // -1..1
    const len = 1 - Math.abs(f) * 0.22 // outer ribs slightly shorter
    const g = proto.clone()
    g.scale(0.34, 0.5 * len, rw)
    g.translate(0, 0.5 * len, 0)
    g.rotateX(f * 0.95)
    parts.push(g)
  }
  const hinge = proto.clone()
  hinge.scale(0.3, 0.14, 0.16)
  parts.push(hinge)
  const merged = mergeGeometries(parts)
  proto.dispose()
  parts.forEach((p) => p.dispose())
  return merged
}

/* ---------- ribbed glass (votive candle) ---------- */
function makeFlutedGeo(r, h, ribs, amp) {
  const g = new THREE.CylinderGeometry(r, r * 0.92, h, 48, 1, true)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    const k = 1 + amp * Math.cos(Math.atan2(z, x) * ribs)
    p.setX(i, x * k)
    p.setZ(i, z * k)
  }
  g.computeVertexNormals()
  return g
}

/* ---------- dinner props (plates, food, cutlery, strawberries) ---------- */
function makeDining() {
  const rnd = mulberry(91)
  const D = Math.PI
  const Lt = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg)
  const S = new THREE.SphereGeometry(1, 12, 8)
  const B = new THREE.BoxGeometry(1, 1, 1)
  const Cy = new THREE.CylinderGeometry(1, 1, 1, 12)
  const Ci = new THREE.CircleGeometry(1, 24)
  const Tn = new THREE.TorusGeometry(1, 0.08, 5, 20)
  const flat = [-D / 2, 0, 0]
  const gold = 0xc9a24a
  const rim = (r, t) => new THREE.TorusGeometry(r, t, 6, 64)
  const Tb = (pts, r, seg = 24, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), seg, r, rad)
  const Cn = new THREE.CylinderGeometry(1, 0.45, 1, 12)

  // gold-rim plate + bowl
  const plate = bake([
    [Lt([[0.001, 0.004], [0.07, 0.003], [0.1, 0.006], [0.14, 0.016], [0.162, 0.024], [0.16, 0.026], [0.14, 0.019], [0.1, 0.011], [0.07, 0.008], [0.001, 0.008]], 48), 0xfbf6ee],
    [rim(0.161, 0.0016), gold, [0, 0.0255, 0], [D / 2, 0, 0]],
  ])
  const bowl = bake([
    [Lt([[0.001, 0.003], [0.06, 0.004], [0.1, 0.022], [0.125, 0.05], [0.128, 0.056], [0.12, 0.056], [0.1, 0.034], [0.06, 0.014], [0.001, 0.012]], 48), 0xfbf6ee],
    [rim(0.1245, 0.0016), gold, [0, 0.056, 0], [D / 2, 0, 0]],
  ])

  // steak: seared fan of medium-rare slices + grill bars, jus, rosemary, mash quenelle, asparagus, glazed carrots
  const pinks = [0xa63c38, 0xb04440, 0xb94b45, 0xc0524b, 0xc65a52, 0xcb6358]
  const st = [[Ci, 0x2a0d06, [0, 0.0095, 0.03], flat, [0.085, 0.058, 1]]] // jus pool
  for (let i = 0; i < 6; i++) {
    const cx = -0.085 + i * 0.023
    st.push([B, 0x2b1207, [cx, 0.027, 0], [0, 0, -0.55], [0.022, 0.038, 0.068]]) // seared crust
    st.push([B, pinks[i], [cx + 0.0048, 0.0285, 0], [0, 0, -0.55], [0.0236, 0.031, 0.058]]) // pink centre
    for (const lz of [-0.02, 0.02]) {
      // grill bar on the seared top edge (local top face, rotated with the slice)
      st.push([B, 0x0e0402, [cx + 0.0102, 0.027 + 0.0166 + 0.0006, lz], [0, 0, -0.55], [0.02, 0.0012, 0.005]])
    }
  }
  st.push([Tb([[-0.02, 0.05, -0.012], [0.03, 0.066, -0.006], [0.075, 0.074, 0.002]], 0.0012, 10, 5), 0x5a6b3a]) // rosemary stem
  for (let k = 0; k < 16; k++) {
    const t = k / 15
    st.push([Cy, 0x6f8a47, [-0.02 + 0.095 * t, 0.05 + 0.024 * t + (k % 2 ? 0.003 : -0.003), (k % 2 ? 0.006 : -0.006) - 0.01 + 0.012 * t], [0.3, 0, k % 2 ? 1.2 : -1.2], [0.0009, 0.016, 0.0009]])
  }
  st.push(
    [S, 0xf3e8cf, [0.075, 0.024, -0.07], [0, 0, 0], [0.05, 0.032, 0.044]], // mash quenelle
    [S, 0xf8eed6, [0.072, 0.04, -0.07], [0, 0.4, 0], [0.034, 0.016, 0.028]],
    [Tn, 0xf5ead2, [0.074, 0.036, -0.07], [D / 2, 0, 0], [0.026, 0.026, 0.026]],
    [B, 0xf2d27a, [0.08, 0.052, -0.068], [0, 0.5, 0], [0.012, 0.006, 0.012]], // melting butter
    [Cy, 0x5f8a34, [0.066, 0.054, -0.074], [0, 0, 1.4], [0.0012, 0.016, 0.0012]],
    [Cy, 0x5f8a34, [0.09, 0.052, -0.062], [0, 0.6, 1.3], [0.0012, 0.014, 0.0012]],
  )
  for (let i = 0; i < 6; i++) {
    const z = 0.012 + i * 0.0095
    const wob = (i - 2.5) * 0.0007
    st.push([Tb([[0.062, 0.0125, z], [0.09, 0.0128, z + wob], [0.118, 0.0126, z + wob * 2]], 0.0046, 12, 6), i % 2 ? 0x6f8f3a : 0x5f8030])
    st.push([S, 0x55703a, [0.122, 0.0126, z + wob * 2], [0, 0, 0], [0.0095, 0.0058, 0.0058]]) // spear head
  }
  for (let i = 0; i < 3; i++) {
    st.push([Cn, 0xe2801f, [0.03, 0.014, 0.078 + i * 0.014], [0, 0.35, D / 2], [0.0068, 0.05, 0.0068]])
    st.push([S, 0xf0a04a, [0.0, 0.0158, 0.074 + i * 0.014], [0, 0, 0], [0.007, 0.004, 0.0055]]) // glaze highlight
  }
  const steak = bake(st)
  // fettuccine alfredo: flat ribbons, cream sauce, parsley + pepper. Lobster tail rests IN the nest, one claw on the plate
  const rib = (pts, w, th, seg = 36) => {
    const cu = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])))
    const up = new THREE.Vector3(0, 1, 0)
    const P = new THREE.Vector3()
    const T = new THREE.Vector3()
    const Wd = new THREE.Vector3()
    const N = new THREE.Vector3()
    const W2 = new THREE.Vector3()
    const N2 = new THREE.Vector3()
    const pos = []
    const uv = []
    const ix = []
    for (let i = 0; i <= seg; i++) {
      const u = i / seg
      cu.getPointAt(u, P)
      cu.getTangentAt(u, T)
      Wd.crossVectors(T, up)
      if (Wd.lengthSq() < 1e-6) Wd.set(0, 0, 1)
      Wd.normalize()
      N.crossVectors(Wd, T).normalize()
      const tw = 0.5 * Math.sin(u * 11 + pts[0][0] * 90) // gentle twist so the ribbons fold like real pasta
      const c = Math.cos(tw)
      const s = Math.sin(tw)
      W2.copy(Wd).multiplyScalar(c).addScaledVector(N, s)
      N2.copy(N).multiplyScalar(c).addScaledVector(Wd, -s)
      for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) {
        pos.push(
          P.x + W2.x * a * w * 0.5 + N2.x * b * th * 0.5,
          P.y + W2.y * a * w * 0.5 + N2.y * b * th * 0.5,
          P.z + W2.z * a * w * 0.5 + N2.z * b * th * 0.5,
        )
        uv.push(a > 0 ? 1 : 0, u)
      }
    }
    for (let i = 0; i < seg; i++) {
      const a = i * 4
      const b = a + 4
      for (let f = 0; f < 4; f++) {
        const p0 = a + f
        const p1 = a + ((f + 1) % 4)
        const q0 = b + f
        const q1 = b + ((f + 1) % 4)
        ix.push(p0, p1, q0, p1, q1, q0)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
    g.setIndex(ix)
    g.computeVertexNormals()
    return g
  }
  const hr = (r) => 0.04 * Math.max(0, 1 - (r / 0.105) ** 2) // mound profile
  const ntop = (r) => 0.012 + 0.6 * hr(r) + 0.022 * Math.max(0, 1 - r / 0.08) // surface height of the nest at radius r

  const ps = [[Ci, 0xf2e2b6, [0, 0.0095, 0], flat, [0.115, 0.115, 1]]] // cream pool
  for (let k = 0; k < 26; k++) {
    const layer = Math.floor(k / 7)
    const rr = 0.028 + (k % 7) * 0.0105
    const a0 = rnd() * 6.28
    const dir = k % 2 ? 1 : -1
    const turns = 0.9 + rnd() * 0.5
    const pts = []
    for (let j = 0; j <= 10; j++) {
      const a = a0 + dir * (j / 10) * 6.28 * turns
      const r = rr * (0.88 + rnd() * 0.24)
      pts.push([Math.cos(a) * r + 0.004, 0.012 + hr(r) * 0.6 + layer * 0.0075 + rnd() * 0.004, Math.sin(a) * r * 0.92 - 0.004])
    }
    ps.push([rib(pts, 0.0105, 0.0022), k % 3 ? 0xf0d083 : 0xe8c46f])
  }
  for (let i = 0; i < 18; i++) {
    // cream draped over the noodles
    const a = rnd() * 6.28
    const r = Math.sqrt(rnd()) * 0.075
    ps.push([S, i % 3 ? 0xf7ebd0 : 0xf2e0b4, [Math.cos(a) * r, ntop(r) - 0.004, Math.sin(a) * r], [0, rnd() * 6, 0], [0.014 + rnd() * 0.01, 0.004, 0.011 + rnd() * 0.008]])
  }

  // lobster tail: 7 overlapping shell plates lying on the nest (sunk in, not floating)
  const NS = 7
  const tx0 = -0.075
  const tx1 = 0.075
  const tz = -0.01
  for (let i = 0; i < NS; i++) {
    const t = i / (NS - 1)
    const x = tx0 + (tx1 - tx0) * t
    const sc = 0.023 - t * 0.0095
    const y = ntop(Math.abs(x)) + sc * 0.55
    const ang = Math.atan2(ntop(Math.abs(x + 0.004)) - ntop(Math.abs(x - 0.004)), 0.008)
    ps.push([S, i % 2 ? 0xd9461f : 0xe45f2d, [x, y, tz], [0, 0, ang], [sc * 1.0, sc * 0.92, sc * 1.1]]) // shell plate
    ps.push([S, 0xf1d6bd, [x, y - sc * 0.55, tz], [0, 0, ang], [sc * 0.7, sc * 0.3, sc * 0.8]]) // pale underside
    ps.push([Cy, 0xa82a12, [x + Math.cos(ang) * 0.0125, y + Math.sin(ang) * 0.0125, tz], [0, 0, ang - D / 2], [sc * 0.8, 0.0025, sc * 0.9]]) // ridge between plates
    if (i === 0) {
      ps.push([Cy, 0xe58f7a, [x - Math.cos(ang) * sc * 0.75, y - Math.sin(ang) * sc * 0.75, tz], [0, 0, ang - D / 2], [sc * 0.84, 0.003, sc * 0.98]]) // cut end: pink ring
      ps.push([Cy, 0xf7e4d0, [x - Math.cos(ang) * sc * 0.78, y - Math.sin(ang) * sc * 0.78, tz], [0, 0, ang - D / 2], [sc * 0.68, 0.0032, sc * 0.82]]) // white meat
    }
  }
  for (let k = -2; k <= 2; k++) ps.push([S, k % 2 ? 0xe0552a : 0xc93a1c, [0.098 + Math.abs(k) * 0.0015, 0.021, tz + k * 0.0105], [0, k * 0.38, 0], [0.016, 0.0034, 0.0075]]) // tail fan

  // one claw resting on the plate
  ps.push(
    [Tb([[-0.055, 0.021, 0.108], [-0.03, 0.023, 0.113], [0.005, 0.025, 0.117]], 0.0072, 14, 7), 0xd9461f], // arm
    [S, 0xc2361a, [-0.056, 0.022, 0.108], [0, 0, 0], [0.0085, 0.0085, 0.0085]], // elbow
    [S, 0xe04a22, [0.03, 0.025, 0.117], [0, 0.1, 0], [0.026, 0.0125, 0.0155]], // palm
    [Cn, 0xe45f2d, [0.067, 0.0275, 0.121], [0, 0.12, D / 2], [0.0085, 0.04, 0.0085]], // upper finger
    [Cn, 0xc2361a, [0.065, 0.0205, 0.1125], [0, -0.25, D / 2], [0.0075, 0.038, 0.0075]], // lower finger
  )

  // pepper, parsley, parmesan
  for (let i = 0; i < 30; i++) {
    const a = rnd() * 6.28
    const r = Math.sqrt(rnd()) * 0.085
    ps.push([S, 0x2b2118, [Math.cos(a) * r, ntop(r) + 0.001, Math.sin(a) * r], [0, 0, 0], [0.0016, 0.0012, 0.0016]])
  }
  for (let i = 0; i < 24; i++) {
    const a = rnd() * 6.28
    const r = Math.sqrt(rnd()) * 0.085
    const x = Math.cos(a) * r
    const z = Math.sin(a) * r
    if (Math.abs(z - tz) < 0.03 && x > -0.095 && x < 0.1) continue // the lobster covers this strip
    ps.push([S, i % 2 ? 0x4f8a34 : 0x6aa040, [x, ntop(r) + 0.002, z], [rnd(), rnd() * 6, rnd()], [0.006 + rnd() * 0.004, 0.0015, 0.005]])
  }
  const pasta = bake(ps)

  // salad: romaine leaves, parmesan shavings, croutons, tomato halves, olive rings
  const greens = [0x6f9a3f, 0x8db854, 0x547f35, 0xaed26e]
  const sl = []
  for (let i = 0; i < 26; i++) {
    const a = rnd() * 6.28
    const r = Math.sqrt(rnd()) * 0.078
    sl.push([S, greens[i % 4], [Math.cos(a) * r, 0.02 + rnd() * 0.034, Math.sin(a) * r], [rnd() * 1.2, rnd() * 6, rnd() * 1.2], [0.032, 0.007, 0.022]])
  }
  for (let i = 0; i < 4; i++) {
    const tx = (rnd() - 0.5) * 0.12
    const tz = (rnd() - 0.5) * 0.12
    sl.push([S, 0xd6382b, [tx, 0.042, tz], [0, 0, 0], [0.014, 0.012, 0.014]])
    sl.push([S, 0xf4b24a, [tx, 0.0455, tz], [0, 0, 0], [0.008, 0.003, 0.008]])
  }
  for (let i = 0; i < 8; i++) sl.push([B, 0xf6edcf, [(rnd() - 0.5) * 0.13, 0.052, (rnd() - 0.5) * 0.13], [rnd(), rnd() * 6, rnd()], [0.03, 0.0025, 0.012]])
  for (let i = 0; i < 6; i++) sl.push([B, 0xcf9b4a, [(rnd() - 0.5) * 0.11, 0.046, (rnd() - 0.5) * 0.11], [rnd(), rnd() * 6, rnd()], [0.012, 0.012, 0.012]])
  for (let i = 0; i < 3; i++) sl.push([Tn, 0x2a2228, [(rnd() - 0.5) * 0.1, 0.05, (rnd() - 0.5) * 0.1], [D / 2, 0, 0], [0.008, 0.008, 0.008]])
  const salad = bake(sl)

  // lava cake (molten centre) + vanilla quenelle + berries + coulis + mint
  const dessert = bake([
    [Ci, 0x5a0e22, [0.01, 0.0095, 0], flat, [0.082, 0.066, 1]],
    [Cy, 0x3a1a12, [-0.04, 0.03, 0], [0, 0, 0], [0.042, 0.045, 0.042]],
    [S, 0x2a1008, [-0.04, 0.052, 0], [0, 0, 0], [0.04, 0.012, 0.04]],
    [S, 0x1e0904, [-0.018, 0.0125, 0.02], [0, 0, 0], [0.032, 0.0035, 0.022]], // molten pool
    [S, 0xf8f3ea, [-0.04, 0.0585, 0.004], [0, 0, 0], [0.022, 0.0025, 0.016]], // powdered sugar
    [S, 0xf6efe3, [0.045, 0.03, 0.015], [0, 0.5, 0.1], [0.036, 0.027, 0.028]], // quenelle
    [Tn, 0xece3d2, [0.045, 0.034, 0.015], [D / 2, 0, 0.1], [0.026, 0.026, 0.026]],
    [S, 0xc4202e, [0.026, 0.02, -0.058], [0, 0, 0], [0.017, 0.021, 0.017]], // strawberry
    [S, 0xf4a0a0, [0.026, 0.0345, -0.058], [0, 0, 0], [0.008, 0.002, 0.008]],
    [S, 0x1a1020, [0.052, 0.016, -0.05], [0, 0, 0], [0.011, 0.011, 0.011]], // blackberries
    [S, 0x1a1020, [0.062, 0.016, -0.04], [0, 0, 0], [0.011, 0.011, 0.011]],
    [S, 0x1a1020, [0.057, 0.027, -0.045], [0, 0, 0], [0.011, 0.011, 0.011]],
    [S, 0x2a3260, [0.066, 0.016, -0.058], [0, 0, 0], [0.008, 0.008, 0.008]], // blueberries
    [S, 0x2a3260, [0.075, 0.016, -0.045], [0, 0, 0], [0.008, 0.008, 0.008]],
    [S, 0x3f8a3c, [0.045, 0.05, 0.015], [0, 0.4, 0.4], [0.014, 0.002, 0.007]], // mint
  ])

  // scored bread boule, seeds, butter ramekin with curl
  const br = [
    [S, 0x9a5a2a, [-0.04, 0.04, 0], [0, 0, 0], [0.075, 0.048, 0.075]],
    [S, 0x7a4018, [-0.04, 0.054, 0], [0, 0, 0], [0.055, 0.03, 0.055]],
  ]
  for (let i = 0; i < 3; i++) br.push([B, 0xd9b27a, [-0.04 + (i - 1) * 0.02, 0.0795, 0], [0, 0.6, 0], [0.004, 0.003, 0.05]])
  for (let i = 0; i < 22; i++) {
    const a = rnd() * 6.28
    const r = Math.sqrt(rnd()) * 0.05
    br.push([S, 0xf0e2b8, [-0.04 + Math.cos(a) * r, 0.054 + 0.03 * Math.sqrt(Math.max(1 - (r / 0.055) ** 2, 0)) + 0.001, Math.sin(a) * r], [0, 0, 0], [0.0035, 0.0018, 0.0025]])
  }
  br.push(
    [Cy, 0xfbf6ee, [0.09, 0.022, 0.03], [0, 0, 0], [0.028, 0.03, 0.028]],
    [S, 0xf4e2a0, [0.09, 0.036, 0.03], [0, 0, 0], [0.024, 0.006, 0.024]],
    [Tn, 0xf0d27a, [0.09, 0.04, 0.03], [D / 2, 0, 0], [0.012, 0.012, 0.012]],
  )
  const bread = bake(br)

  // gold cutlery: extruded top-view outlines with a bevel (handle toward the person, tines/blade away)
  const flatten = (g) => g.rotateX(-D / 2) // outline plane XY -> table plane XZ, thickness up
  const forkShape = new THREE.Shape()
  forkShape.moveTo(-0.095, 0)
  forkShape.bezierCurveTo(-0.095, 0.0055, -0.09, 0.0085, -0.082, 0.0085)
  forkShape.bezierCurveTo(-0.05, 0.0075, -0.03, 0.0035, -0.012, 0.0028)
  forkShape.bezierCurveTo(0.005, 0.0028, 0.016, 0.006, 0.03, 0.0105)
  for (let j = 0; j < 4; j++) {
    const yt = 0.0105 - j * 0.0058
    const yb = yt - 0.0036
    forkShape.lineTo(0.113, yt)
    forkShape.quadraticCurveTo(0.115, yt, 0.115, yt - 0.0018)
    forkShape.quadraticCurveTo(0.115, yb, 0.113, yb)
    forkShape.lineTo(0.0651, yb)
    if (j < 3) forkShape.quadraticCurveTo(0.0634, yb - 0.0011, 0.0651, yb - 0.0022)
  }
  forkShape.lineTo(0.03, -0.0105)
  forkShape.bezierCurveTo(0.016, -0.006, 0.005, -0.0028, -0.012, -0.0028)
  forkShape.bezierCurveTo(-0.03, -0.0035, -0.05, -0.0075, -0.082, -0.0085)
  forkShape.bezierCurveTo(-0.09, -0.0085, -0.095, -0.0055, -0.095, 0)
  const forkGeo = flatten(new THREE.ExtrudeGeometry(forkShape, { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0005, bevelSegments: 2, curveSegments: 10 }))
  {
    const p = forkGeo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const z = p.getZ(i)
      const head = THREE.MathUtils.clamp((x - 0.02) / 0.03, 0, 1)
      const tip = THREE.MathUtils.clamp((x - 0.06) / 0.055, 0, 1)
      p.setY(i, p.getY(i) + 0.0035 * tip * tip + 0.0012 * head * (z / 0.0105) ** 2 + 0.0009 * (1 - Math.min(1, (z / 0.0085) ** 2)) * (x < -0.01 ? 1 : 0))
    }
    p.needsUpdate = true
  }
  const fork = bake([[forkGeo, gold, [0, -0.0014, 0]]])

  const handleShape = new THREE.Shape()
  handleShape.moveTo(-0.1, 0)
  handleShape.bezierCurveTo(-0.1, 0.0045, -0.096, 0.0075, -0.09, 0.0078)
  handleShape.bezierCurveTo(-0.06, 0.0085, -0.03, 0.0072, -0.005, 0.0052)
  handleShape.lineTo(0.004, 0.0052)
  handleShape.lineTo(0.004, -0.0052)
  handleShape.lineTo(-0.005, -0.0052)
  handleShape.bezierCurveTo(-0.03, -0.0072, -0.06, -0.0085, -0.09, -0.0078)
  handleShape.bezierCurveTo(-0.096, -0.0075, -0.1, -0.0045, -0.1, 0)
  const bladeShape = new THREE.Shape()
  bladeShape.moveTo(-0.004, 0.0045)
  bladeShape.lineTo(0.004, 0.0052)
  bladeShape.bezierCurveTo(0.012, 0.0085, 0.02, 0.0092, 0.04, 0.0092)
  bladeShape.bezierCurveTo(0.08, 0.0092, 0.108, 0.0088, 0.12, 0.0035)
  bladeShape.bezierCurveTo(0.122, 0.0015, 0.118, -0.0012, 0.112, -0.0035)
  bladeShape.bezierCurveTo(0.09, -0.0082, 0.05, -0.0098, 0.02, -0.0098)
  bladeShape.bezierCurveTo(0.012, -0.0098, 0.007, -0.0085, 0.004, -0.0052)
  bladeShape.lineTo(-0.004, -0.0045)
  bladeShape.lineTo(-0.004, 0.0045)
  const knife = bake([
    [flatten(new THREE.ExtrudeGeometry(handleShape, { depth: 0.005, bevelEnabled: true, bevelThickness: 0.0018, bevelSize: 0.0016, bevelSegments: 3, curveSegments: 10 })), gold, [0, -0.0002, 0]],
    [flatten(new THREE.ExtrudeGeometry(bladeShape, { depth: 0.0012, bevelEnabled: true, bevelThickness: 0.0003, bevelSize: 0.0003, bevelSegments: 1, curveSegments: 10 })), 0xe0c36e, [0, 0.0017, 0]],
  ])

  // chocolate strawberry: red body + dipped coat + drizzle stripes + green calyx
  const prof = [[0.0005, 0], [0.006, 0.004], [0.014, 0.012], [0.02, 0.024], [0.0245, 0.036], [0.0248, 0.046], [0.021, 0.056], [0.012, 0.062], [0.0005, 0.064]]
  const rAt = (y) => {
    for (let i = 1; i < prof.length; i++) {
      if (y <= prof[i][1]) {
        const [r0, y0] = prof[i - 1]
        const [r1, y1] = prof[i]
        return r0 + ((r1 - r0) * (y - y0)) / (y1 - y0)
      }
    }
    return 0
  }
  const coatProf = [[0.0008, -0.0006], ...prof.slice(0, 5).map(([r, y]) => [r * 1.07 + 0.0006, y]), [0.0262, 0.041]]
  const berry = (coat, drip) => {
    const items = [
      [Lt(prof, 14), 0xc4202e],
      [Lt(coatProf, 14), coat],
      [rim(0.0262, 0.0018), coat, [0, 0.041, 0], [D / 2, 0, 0]],
      [rim(rAt(0.018) * 1.07 + 0.001, 0.0013), drip, [0, 0.018, 0], [D / 2 + 0.25, 0, 0]],
      [rim(rAt(0.029) * 1.07 + 0.001, 0.0013), drip, [0, 0.029, 0], [D / 2 - 0.25, 0, 0]],
      [Cy, 0x4f7a2c, [0, 0.068, 0], [0, 0, 0], [0.0016, 0.012, 0.0016]],
    ]
    for (let k = 0; k < 5; k++) {
      const al = (k / 5) * Math.PI * 2
      items.push([S, 0x4f8a34, [Math.cos(al) * 0.009, 0.0625, Math.sin(al) * 0.009], [0, -al, -0.45], [0.011, 0.0018, 0.005]])
    }
    return bake(items)
  }

  return {
    plate, bowl, steak, pasta, salad, dessert, bread, fork, knife,
    berryDark: berry(0x3b1f17, 0xf5ead8),
    berryWhite: berry(0xf6ead6, 0x3b1f17),
  }
}

/* ---------- procedural surface detail: bump grain, petal veins, paper bags, wine label ---------- */
function makeBumpTexture(seed = 5, repeat = 3) {
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const x = c.getContext('2d')
  const r = mulberry(seed)
  x.fillStyle = '#808080'
  x.fillRect(0, 0, s, s)
  for (let i = 0; i < 5200; i++) {
    const g = (80 + r() * 120) | 0
    x.fillStyle = `rgba(${g},${g},${g},0.55)`
    x.beginPath()
    x.arc(r() * s, r() * s, 0.8 + r() * 2.6, 0, 6.2832)
    x.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = 4
  return t
}

// fine lengthwise veins for petals (UV v runs along the petal)
function makeVeinTexture() {
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const x = c.getContext('2d')
  const r = mulberry(17)
  x.fillStyle = '#8a8a8a'
  x.fillRect(0, 0, s, s)
  for (let i = 0; i < 70; i++) {
    const px = r() * s
    const g = (60 + r() * 150) | 0
    x.strokeStyle = `rgba(${g},${g},${g},0.55)`
    x.lineWidth = 0.7 + r() * 1.6
    x.beginPath()
    x.moveTo(px, 0)
    x.bezierCurveTo(px + (r() - 0.5) * 18, s * 0.33, px + (r() - 0.5) * 18, s * 0.66, px + (r() - 0.5) * 10, s)
    x.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

function spaced(x, text, cx, y, sp) {
  const w = [...text].reduce((a, ch) => a + x.measureText(ch).width + sp, -sp)
  let px = cx - w / 2
  x.textAlign = 'left'
  for (const ch of text) {
    x.fillText(ch, px, y)
    px += x.measureText(ch).width + sp
  }
  x.textAlign = 'center'
}

function makeBagTexture(kind) {
  const W = 512
  const H = 460
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')
  x.textBaseline = 'alphabetic'
  x.textAlign = 'center'
  if (kind === 'gucci') {
    x.fillStyle = '#0f0d0e'
    x.fillRect(0, 0, W, H)
    x.fillStyle = '#e8b5a0'
    x.fillRect(W * 0.085, H * 0.1, W * 0.83, H * 0.8)
    x.fillStyle = '#17110f'
    x.font = '500 54px "Cormorant Garamond", "Times New Roman", serif'
    spaced(x, 'GUCCI', W / 2, H * 0.74, 16)
    x.font = '26px "Cormorant Garamond", "Times New Roman", serif'
    x.fillText('beauty', W / 2, H * 0.8)
  } else if (kind === 'chanel') {
    x.fillStyle = '#fbf1f4'
    x.fillRect(0, 0, W, H)
    x.strokeStyle = '#111'
    x.lineWidth = 6
    x.strokeRect(3, 3, W - 6, H - 6)
    x.fillStyle = '#111'
    x.font = '700 64px "Helvetica Neue", Arial, sans-serif'
    spaced(x, 'CHANEL', W / 2, H * 0.68, 5)
  } else {
    x.fillStyle = '#f1eef8'
    x.fillRect(0, 0, W, H)
    x.fillStyle = '#c9a24a'
    x.font = '600 84px "Cormorant Garamond", "Times New Roman", serif'
    spaced(x, 'DIOR', W / 2, H * 0.64, 12)
  }
  const r = mulberry(kind.length * 31)
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = r() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'
    x.fillRect(r() * W, r() * H, 1.5, 1.5)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

function makeWineLabelTexture() {
  const W = 208
  const H = 272
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const x = c.getContext('2d')
  x.fillStyle = '#f2e9d3'
  x.fillRect(0, 0, W, H)
  x.strokeStyle = '#b79a5a'
  x.lineWidth = 3
  x.strokeRect(8, 8, W - 16, H - 16)
  x.textAlign = 'center'
  x.fillStyle = '#2a2018'
  x.font = 'italic 30px "Great Vibes", "Times New Roman", serif'
  x.fillText('Château', W / 2, 52)
  x.fillStyle = '#8a7a5a'
  x.fillRect(W * 0.2, 80, W * 0.6, 60) // château facade
  x.fillRect(W * 0.12, 98, W * 0.76, 42)
  x.fillStyle = '#f2e9d3'
  for (let i = 0; i < 7; i++) x.fillRect(W * 0.2 + i * 17, 106, 8, 14)
  x.fillStyle = '#2a2018'
  x.font = '700 28px "Times New Roman", serif'
  spaced(x, 'MARGAUX', W / 2, 188, 3)
  x.font = '22px "Times New Roman", serif'
  x.fillText('2015', W / 2, 222)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}



/* ---------- latex balloon: teardrop, tapers toward the knot ---------- */
function makeBalloonGeo(tier) {
  const g = new THREE.SphereGeometry(1, tier === 'low' ? 16 : 24, tier === 'low' ? 12 : 18)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i)
    const t = Math.max(-y, 0)
    const k = 1 - 0.34 * t * t
    p.setX(i, p.getX(i) * k)
    p.setZ(i, p.getZ(i) * k)
  }
  g.computeVertexNormals()
  return g
}

/* ---------- tiny canvas label + marble helpers (gift area) ---------- */
function makeLabel(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  const run = () => {
    const x = c.getContext('2d')
    x.clearRect(0, 0, w, h)
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    draw(x, w, h)
    t.needsUpdate = true
  }
  run()
  return { tex: t, draw: run }
}

function makeMarbleTexture() {
  const s = 256
  const c = document.createElement('canvas')
  c.width = c.height = s
  const x = c.getContext('2d')
  x.fillStyle = '#f2ebe1'
  x.fillRect(0, 0, s, s)
  const r = mulberry(12)
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = `rgba(${150 + ((r() * 40) | 0)},${125 + ((r() * 30) | 0)},${105 + ((r() * 30) | 0)},${0.1 + r() * 0.22})`
    x.lineWidth = 0.6 + r() * 2.4
    x.beginPath()
    let px = r() * s
    let py = 0
    x.moveTo(px, py)
    for (let k = 0; k < 6; k++) {
      px += (r() - 0.45) * 60
      py += s / 6
      x.lineTo(px, py)
    }
    x.stroke()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 4
  return t
}

/* ---------- the world ---------- */
function build(scene, tier) {
  const textures = []
  const redraws = []
  const flames = []
  const sway = []
  const anims = []
  const tex = (t) => (textures.push(t), t)

  const glowTex = tex(
    glowTexture([
      [0, 'rgba(255,244,210,1)'],
      [0.25, 'rgba(255,196,110,0.85)'],
      [0.6, 'rgba(255,150,60,0.25)'],
      [1, 'rgba(255,120,40,0)'],
    ]),
  )
  const spotTex = tex(
    glowTexture([
      [0, 'rgba(0,0,0,0.55)'],
      [0.6, 'rgba(0,0,0,0.18)'],
      [1, 'rgba(0,0,0,0)'],
    ]),
  )

  const petalBump = tex(makeVeinTexture())

  /* materials */
  const M = {
    cloth: std(0xf3e4dc, { roughness: 0.95, side: THREE.DoubleSide }),
    cream: std(0xfff1e0, { roughness: 0.72 }),
    ribbon: new THREE.MeshPhysicalMaterial({
      color: 0xf3b9c8,
      roughness: 0.28,
      sheen: 1,
      sheenColor: new THREE.Color(0xfff0f4),
      sheenRoughness: 0.25,
      emissive: 0xd98fa3,
      emissiveIntensity: 0.16,
      envMapIntensity: 0.8,
      side: THREE.DoubleSide,
    }),
    candlePink: std(0xf5b9c8, { roughness: 0.5 }),
    candleWhite: std(0xfaf4ea, { roughness: 0.55 }),
    brass: std(0xc9a24a, { roughness: 0.3, metalness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.05,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    champagne: std(0xe6c27c, { roughness: 0.2, transparent: true, opacity: 0.9, emissive: 0x6a4a18, emissiveIntensity: 0.3, depthWrite: false }),
    paper: std(0xf7ecdc, { roughness: 0.85, side: THREE.DoubleSide }),
    wall: std(0xffffff, { roughness: 0.92, map: tex(makeWallTexture()) }),
    floor: std(0x4a3427, { roughness: 0.38 }),  
    rose: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.65,
      sheen: 1,
      sheenColor: new THREE.Color(0xffd5e0),
      sheenRoughness: 0.5,
      bumpMap: petalBump,
      bumpScale: 1.4,
      vertexColors: true,
      side: THREE.DoubleSide,
    }),
    gyp: std(0xfffaf5, { roughness: 0.8, emissive: 0x3a3028, emissiveIntensity: 0.5 }),
    leaf: std(0x8fa08a, { roughness: 0.7 }),
    berry: std(0xb3202c, { roughness: 0.35 }),
    choco: std(0x3b1f17, { roughness: 0.3 }),
    macaron: std(0xf4b7c8, { roughness: 0.7 }),
    macFill: std(0xfff3e6, { roughness: 0.8 }),
    plate: std(0xfbf6ee, { roughness: 0.3 }),
    box: std(0xf6d3dc, { roughness: 0.6 }),
    skin: std(0xe7b996, { roughness: 0.55 }),
    hair: std(0x3b2019, { roughness: 0.42 }),
    dress: new THREE.MeshPhysicalMaterial({
      color: 0xfbe3ea,
      roughness: 0.55,
      sheen: 1,
      sheenColor: new THREE.Color(0xffffff),
      sheenRoughness: 0.4,
      side: THREE.DoubleSide,
    }),
    balloon:
      tier === 'low'
        ? std(0xffffff, { roughness: 0.25 })
        : new THREE.MeshPhysicalMaterial({
            color: 0xffffff,
            roughness: 0.25,
            clearcoat: 0.6,
            clearcoatRoughness: 0.3,
          }),
    foil: std(0xd9958a, { roughness: 0.22, metalness: 1, envMapIntensity: 1.3 }),
    heartFoil: new THREE.MeshPhysicalMaterial({
      color: 0xeaa7bb,
      roughness: 0.3,
      metalness: 0.12,
      clearcoat: 0.5,
      clearcoatRoughness: 0.25,
      envMapIntensity: 0.9,
    }),
    balloonClear: new THREE.MeshPhysicalMaterial({
      color: 0xffeae6,
      roughness: 0.12,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1,
      depthWrite: false,
    }),
    confetti: std(0xd9958a, { roughness: 0.25, metalness: 1, side: THREE.DoubleSide }),
    string: new THREE.LineBasicMaterial({ color: 0xf1d9d4, transparent: true, opacity: 0.7 }),
    flame: new THREE.SpriteMaterial({
      map: glowTex,
      color: new THREE.Color(2.2, 2.0, 1.6),
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
    halo: new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xff9a4a,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
    }),
    spot: new THREE.MeshBasicMaterial({
      map: spotTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  }

  /* shared geometry */
  const G = {
    loop: new THREE.TorusGeometry(0.42, 0.15, 8, 24),
    tail: new THREE.BoxGeometry(0.2, 0.7, 0.04),
    knot: new THREE.SphereGeometry(0.16, 12, 8),
    sphere: new THREE.SphereGeometry(1, 16, 12),
    balloon: makeBalloonGeo(tier),
    flowerBit: new THREE.IcosahedronGeometry(1, 0),
    dot: new THREE.CircleGeometry(1, 8),
  }

  const bow = (s = 0.1, mat = M.ribbon) => {
    G.bow = G.bow || makeBowGeo()
    const m = new THREE.Mesh(G.bow, mat)
    m.scale.setScalar(s)
    return m
  }

  const place = (obj, x, y, z, parent = scene) => {
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }

  const flame = (parent, x, y, z, w, h, phase = 0) => {
    const s = new THREE.Sprite(M.flame)
    s.scale.set(w, h, 1)
    s.position.set(x, y + h * 0.5, z)
    parent.add(s)
    const hl = new THREE.Sprite(M.halo)
    hl.scale.set(w * 7, w * 7, 1)
    hl.position.set(x, y + h * 0.5, z)
    parent.add(hl)
    flames.push({ s, hl, w, h, phase })
    s.userData.flame = { hl, w, h, phase } // lets the 3D viewer find, animate and extinguish this flame
  }

  const contact = (x, z, r, op = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), M.spot)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, TOP + 0.001, z)
    m.material = op === 1 ? M.spot : M.spot
    scene.add(m)
  }

  /* dining props + ribbed glass candle (built once) */
  const DN = makeDining()
  const flutedGeo = makeFlutedGeo(0.04, 0.075, 12, 0.05)
  const waxGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.05, 20)
  const glowGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.07, 20)
  const fluteMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const waxLit = std(0xfff2dc, { roughness: 0.5, emissive: 0xffa860, emissiveIntensity: 0.4 })
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffb060,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const votive = (tx, tz, i) => {
    place(new THREE.Mesh(flutedGeo, fluteMat), tx, TOP + 0.0375, tz)
    place(new THREE.Mesh(waxGeo, waxLit), tx, TOP + 0.027, tz)
    place(new THREE.Mesh(glowGeo, glowMat), tx, TOP + 0.036, tz) // glass glows from inside
    flame(scene, tx, TOP + 0.052, tz, 0.02, 0.042, i * 1.3 + 4)
  }

  /* room */
  scene.background = new THREE.Color(0x120c0d)
  scene.fog = new THREE.FogExp2(0x1b1112, 0.03)

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), M.floor)
  floor.rotation.x = -Math.PI / 2
  scene.add(floor)

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), M.wall)
  wall.position.set(0, 5, -2.6)
  scene.add(wall)

  // window with city lights + sheer curtains
  const city = makeCityFireworks(tier)
  tex(city.tex)
  const win = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 2.1),
    new THREE.MeshBasicMaterial({ map: city.tex, fog: false, toneMapped: false }),
  )
  place(win, -2.5, 1.7, -2.58)
  // window frame + mullion + sill
  const frameMat = std(0xf1e6de, { roughness: 0.6 })
  const bar = (bw, bh, bx, by, bd = 0.08) =>
    place(new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), frameMat), bx, by, -2.56)
  bar(0.08, 2.18, -3.35, 1.7)
  bar(0.08, 2.18, -1.65, 1.7)
  bar(1.78, 0.08, -2.5, 2.75)
  bar(1.9, 0.1, -2.5, 0.63, 0.16)
  bar(0.04, 2.1, -2.5, 1.7, 0.04)
  // fireworks flash spills pink light into the room
  const winLight = new THREE.PointLight(0xff9ec0, 0.25, 6, 2)
  winLight.position.set(-2.5, 1.8, -1.8)
  scene.add(winLight)
  const sheerMat = new THREE.MeshBasicMaterial({
    color: 0xf3e6df,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  for (const sx of [-3.55, -1.45]) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 2.7), sheerMat)
    place(c, sx, 1.65, -2.5)
    sway.push({ o: c, a: 0.02, ph: sx })
  }

  // 3D "Happy 23rd Birthday" sign (extruded Great Vibes, same layout as the old flat banner)
  {
    const font = new FontLoader().parse(gvFont)
    const cs = tier === 'low' ? 2 : 3 // curve detail: ~7k tris low, ~11k mid/high
    // soft pink gradient (color map) + moving sheen/glitter (emissive map)
    const mk = (w, h, draw) => {
      const c = document.createElement('canvas')
      c.width = w
      c.height = h
      draw(c.getContext('2d'), w, h)
      const t = new THREE.CanvasTexture(c)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 4
      return t
    }
    // TextGeometry UVs = shape coords in world units, so repeat = 1 / (world size of one tile)
    const gradTex = mk(256, 256, (x, w, h) => {
      const g = x.createLinearGradient(0, h, w, 0)
      g.addColorStop(0, '#ffc2d9')
      g.addColorStop(0.35, '#ff9ec3')
      g.addColorStop(0.65, '#f27fae')
      g.addColorStop(1, '#ffb5d0')
      x.fillStyle = g
      x.fillRect(0, 0, w, h)
    })
    gradTex.repeat.set(1 / 2.6, 1 / 0.75)
    gradTex.offset.set(0, 0.2)
    const glitTex = mk(256, 256, (x, w, h) => {
      x.fillStyle = '#3d2230'
      x.fillRect(0, 0, w, h)
      const sheen = x.createLinearGradient(0, 0, w, 0) // soft light band, wraps seamlessly
      sheen.addColorStop(0, 'rgba(255,240,246,0)')
      sheen.addColorStop(0.5, 'rgba(255,240,246,0.85)')
      sheen.addColorStop(1, 'rgba(255,240,246,0)')
      x.fillStyle = sheen
      x.fillRect(0, 0, w, h)
      const r = mulberry(11)
      for (let i = 0; i < 150; i++) {
        x.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`
        const z = 1 + r() * 2.2
        x.fillRect(r() * w, r() * h, z, z)
      }
    })
    glitTex.wrapS = glitTex.wrapT = THREE.RepeatWrapping
    glitTex.repeat.set(1 / 1.6, 1 / 1.6)
    const faceMat = new THREE.MeshStandardMaterial({
      map: gradTex, color: 0xffffff, emissive: 0xffffff, emissiveMap: glitTex, emissiveIntensity: 0.5, roughness: 0.35, metalness: 0.1,
    })
    const sideMat = new THREE.MeshStandardMaterial({
      color: 0xd9608f, emissive: 0xc2467a, emissiveIntensity: 0.45, roughness: 0.5, metalness: 0.05,
    })
    anims.push((t) => {
      glitTex.offset.x = t * 0.06 // sheen band sweeps across slowly
      glitTex.offset.y = Math.floor(t * 2.5) * 0.37 // glitter twinkles (jumps ~2.5x/sec)
      faceMat.emissiveIntensity = 0.5 + 0.12 * Math.sin(t * 1.6)
    })
    const sign = new THREE.Group()
    // [text, font size (world), center x, center y] relative to the sign group
    ;[
      ['Happy 23rd', 0.506, -0.16, 0.28],
      ['Birthday', 0.567, 0.15, -0.29],
    ].forEach(([t, size, cx, cy]) => {
      const g = new TextGeometry(t, { font, size, depth: 0.09, height: 0.09, curveSegments: cs, bevelEnabled: false })
      g.computeBoundingBox()
      const c = g.boundingBox.getCenter(new THREE.Vector3())
      g.translate(-c.x, -c.y, 0)
      const m = new THREE.Mesh(g, [faceMat, sideMat])
      m.position.set(cx, cy, 0)
      sign.add(m)
    })
    const hc = document.createElement('canvas')
    hc.width = hc.height = 128
    const hx = hc.getContext('2d')
    const hg = hx.createRadialGradient(64, 64, 0, 64, 64, 64)
    hg.addColorStop(0, 'rgba(255,150,190,0.38)')
    hg.addColorStop(1, 'rgba(255,150,190,0)')
    hx.fillStyle = hg
    hx.fillRect(0, 0, 128, 128)
    const haloTex = new THREE.CanvasTexture(hc)
    haloTex.colorSpace = THREE.SRGBColorSpace
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 2.1),
      new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, depthWrite: false, toneMapped: false }),
    )
    halo.position.set(0.18, 0, -0.04)
    sign.add(halo)
    place(sign, 0.5, 2.15, -2.4)
    sway.push({ o: sign, a: 0.05, ph: 1.3 }) // tiny float so the depth reads
  }
  const wallBows = [
    [-1.75, 3.0], [2.7, 3.0], [-1.6, 1.75], [2.55, 1.7],
    [-0.9, 3.55], [1.9, 3.55], [-2.1, 2.4], [3.0, 2.35],
  ]
  wallBows.forEach(([bx, by], i) => {
    const b = bow(0.16)
    b.rotation.z = (i % 2 ? 1 : -1) * 0.18
    place(b, bx, by, -2.43)
  })

  // fairy lights swag
  {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.4, 3.7, -2.5),
      new THREE.Vector3(-1.8, 3.2, -2.5),
      new THREE.Vector3(0.2, 3.65, -2.5),
      new THREE.Vector3(2.0, 3.2, -2.5),
      new THREE.Vector3(3.6, 3.7, -2.5),
    ])
    const n = tier === 'low' ? 28 : 54
    const pts = curve.getSpacedPoints(n)
    const geo = new THREE.BufferGeometry().setFromPoints(pts)
    const mat = new THREE.PointsMaterial({
      map: glowTex,
      size: 0.16,
      color: 0xffd9a0,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const fairy = new THREE.Points(geo, mat)
    scene.add(fairy)
    sway.push({ twinkle: mat })
  }

  /* ---------- backdrop: pleated sheer curtain wall, hanging fairy-light strands, garland string, pearl balloons stuck to the wall ---------- */
  {
    // sheer pleated curtain across the whole wall (soft self-glow so it reads warm even in dim light)
    const cg = new THREE.PlaneGeometry(12.5, 8, 260, 2)
    const cp = cg.attributes.position
    for (let i = 0; i < cp.count; i++) {
      const x = cp.getX(i)
      const y = cp.getY(i)
      cp.setZ(i, 0.045 * Math.sin(x * 21 + 0.6 * Math.sin(x * 3)) + 0.012 * Math.sin(x * 47 + y) + 0.03 * Math.sin(x * 2.2) * (0.5 - y / 4.8))
    }
    cg.computeVertexNormals()
    // alpha map: u=(x+6.25)/12.5, window spans u 0.232..0.368 -> mostly clear there
    const ac = document.createElement('canvas')
    ac.width = 512
    ac.height = 2
    const ax = ac.getContext('2d')
    const ag = ax.createLinearGradient(0, 0, 512, 0)
    const gray = (v) => `rgb(${v},${v},${v})`
    ag.addColorStop(0, gray(168))
    ag.addColorStop(0.2, gray(168))
    ag.addColorStop(0.235, gray(48))
    ag.addColorStop(0.365, gray(48))
    ag.addColorStop(0.4, gray(168))
    ag.addColorStop(1, gray(168))
    ax.fillStyle = ag
    ax.fillRect(0, 0, 512, 2)
    place(
      new THREE.Mesh(
        cg,
        new THREE.MeshLambertMaterial({
          color: 0xf6e6dc,
          transparent: true,
          opacity: 1,
          alphaMap: tex(new THREE.CanvasTexture(ac)),
          side: THREE.DoubleSide,
          depthWrite: false,
          emissive: 0xf0c9b0,
          emissiveIntensity: 0.34,
        }),
      ),
      0, 4, -2.5,
    )

    // warm haze behind the lettering
    const haze = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, color: 0xffc7a0, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }),
    )
    haze.scale.set(6, 4.4, 1)
    place(haze, 1.4, 2.3, -2.43)

    // curtain-light strands: evenly spaced, straight drops from a top rail, bulbs at a fixed pitch
    const nS = tier === 'low' ? 15 : 27
    const sa = []
    const sb = []
    const wires = []
    const RAIL = 4.5
    for (let s = 0; s < nS; s++) {
      const sx = -4.4 + (s / (nS - 1)) * 8.8
      const len = s % 2 ? 2.1 : 2.9 // alternating long / short like real curtain lights
      const n = Math.floor(len / 0.2)
      const dst = s % 2 ? sa : sb
      wires.push(sx, RAIL, -2.455, sx, RAIL - n * 0.2, -2.455)
      for (let k = 1; k <= n; k++) dst.push(sx, RAIL - k * 0.2, -2.455)
    }
    wires.push(-4.5, RAIL, -2.455, 4.5, RAIL, -2.455) // top rail
    scene.add(
      new THREE.LineSegments(
        new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)),
        new THREE.LineBasicMaterial({ color: 0xe9d4bd, transparent: true, opacity: 0.45 }),
      ),
    )
    const lightMat = () =>
      new THREE.PointsMaterial({ map: glowTex, size: 0.13, color: 0xffdca8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    const matA = lightMat()
    const matB = lightMat()
    scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sa, 3)), matA))
    scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sb, 3)), matB))
    anims.push((t) => {
      matA.opacity = 0.8 + 0.15 * Math.sin(t * 2.2)
      matB.opacity = 0.7 + 0.25 * Math.sin(t * 2.9 + 1.3)
    })

    // string the glitter letters hang from
    const gp = []
    for (let i = 0; i <= 40; i++) {
      const t = i / 40
      gp.push(new THREE.Vector3(-2.9 + t * 6.4, 3.45 - 0.5 * Math.sin(Math.PI * t), -2.43))
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(gp), new THREE.LineBasicMaterial({ color: 0xd8c3a0, transparent: true, opacity: 0.8 })))

    // big translucent pearl balloons stuck to the wall in two clusters, each with a pink bow + a light inside
    const pearl = new THREE.MeshPhysicalMaterial({
      color: 0xfff6ee,
      roughness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.58,
      emissive: 0xffe6d4,
      emissiveIntensity: 0.16,
      envMapIntensity: 1.6,
      depthWrite: false,
    })
    const WB = [
      [-3.3, 3.0, 0.46], [-2.65, 2.5, 0.4], [-3.6, 2.2, 0.42], [-2.95, 1.8, 0.34], [-2.25, 3.15, 0.34], [-3.75, 3.55, 0.36],
      [3.1, 2.95, 0.46], [3.7, 2.4, 0.42], [2.55, 2.35, 0.38], [3.25, 1.8, 0.36], [2.45, 3.4, 0.34], [3.85, 3.3, 0.34],
    ]
    const bim = new THREE.InstancedMesh(G.balloon, pearl, WB.length)
    const inner = []
    const cord = []
    const rb = mulberry(31)
    WB.forEach(([bx, by, br], i) => {
      const bz = -2.22 - (i % 3) * 0.04
      _o.position.set(bx, by, bz)
      _o.rotation.set(0, 0, (rb() - 0.5) * 0.2)
      _o.scale.set(br, br * 1.1, br * 0.92)
      _o.updateMatrix()
      bim.setMatrixAt(i, _o.matrix)
      bim.setColorAt(i, _c.setHex(i % 5 === 4 ? 0xf3c9d2 : 0xfff6ee))
      for (let k = 0; k < 3; k++) inner.push(bx + (rb() - 0.5) * br * 0.9, by + (rb() - 0.5) * br * 0.9, bz + (rb() - 0.5) * br * 0.5)
      const b = bow(0.1, M.ribbon)
      b.position.set(bx + br * 0.3, by + br * 0.25, bz + br * 0.8)
      b.rotation.set(-0.2, 0, (rb() - 0.5) * 0.8)
      scene.add(b)
      cord.push(bx, by - br * 1.08, bz, bx + (rb() - 0.5) * 0.15, by - br * 1.08 - 0.45 - rb() * 0.4, bz + 0.05)
    })
    scene.add(bim)
    const innerMat = new THREE.PointsMaterial({ map: glowTex, size: 0.11, color: 0xffe6c0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false })
    scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(inner, 3)), innerMat))
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(cord, 3)), M.string))
    anims.push((t) => {
      innerMat.opacity = 0.75 + 0.2 * Math.sin(t * 2.4 + 0.8)
    })
  }

  // everything on the table is collected here so it can be tightened + enlarged at the end of the table section
  const tableGroup = new THREE.Group()
  const realAdd = scene.add.bind(scene)
  scene.add = (...objs) => {
    objs.forEach((o) => tableGroup.add(o))
    return scene
  }

  /* table */
  {
    const topGeo = new THREE.RingGeometry(0.001, 1.13, 96, 28)
    topGeo.rotateX(-Math.PI / 2)
    topGeo.scale(1.5, 1, 1.15) // expanded oval table
    const tp = topGeo.attributes.position
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i)
      const z = tp.getZ(i)
      const edge = Math.min(Math.hypot(x / 1.5, z / 1.15) / 1.13, 1)
      tp.setY(i, (0.0035 * Math.sin(x * 9 + z * 4) + 0.0025 * Math.sin(z * 13 - x * 5 + 1.3)) * edge)
    }
    topGeo.computeVertexNormals()
    const top = new THREE.Mesh(topGeo, M.cloth)
    top.position.y = TOP
    top.userData.table = true
    scene.add(top)

    const skirt = new THREE.CylinderGeometry(1.13, 1.27, 0.65, 128, 14, true)
    const p = skirt.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const z = p.getZ(i)
      const y = p.getY(i)
      const a = Math.atan2(z, x)
      const k = 1 + 0.035 * Math.sin(a * 16) * (0.4 + (0.325 - y) * 0.9)
      p.setX(i, x * k)
      p.setZ(i, z * k)
    }
    skirt.scale(1.5, 1, 1.15)
    skirt.computeVertexNormals()
    const s = new THREE.Mesh(skirt, M.cloth)
    s.position.y = TOP - 0.331
    s.userData.table = true
    scene.add(s)
  }  /* cake: tall vintage piped cake (ref) */
  {
    const cx = 0.12
    const cz = 0.05
    const g = new THREE.Group()
    g.name = 'birthdayCake'
    g.position.set(cx, TOP, cz)
    scene.add(g)

    const R = 0.16
    const H = 0.3
    const Y0 = 0.014
    const YT = Y0 + H
    const TAU = Math.PI * 2

    const ivory = std(0xfff3e2, { roughness: 0.55 })
    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: 0xfffaf4,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      sheen: 1,
      sheenColor: new THREE.Color(0xffd9e3),
      envMapIntensity: 1.3,
    })
    const satin = new THREE.MeshPhysicalMaterial({
      color: 0xe6b3c1,
      roughness: 0.2,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
      sheen: 1,
      sheenColor: new THREE.Color(0xfff0f4),
      sheenRoughness: 0.25,
      emissive: 0xc77d93,
      emissiveIntensity: 0.12,
      envMapIntensity: 1.1,
      side: THREE.DoubleSide,
    })
    const fanBig = makeFanShellGeo(tier === 'low' ? 4 : 7)
    const fanSmall = makeFanShellGeo(tier === 'low' ? 2 : 3)
    const beadGeo = new THREE.SphereGeometry(1, 8, 6)
    const pearlGeo = new THREE.SphereGeometry(1, 12, 8)
    const rosetteGeo = makeBloom(ROSEL, { scale: 0.22, seg: 4 })

    // silver-rim board
    const board = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.012, 64), M.plate)
    board.position.y = 0.006
    g.add(board)
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.003, 8, 64), std(0xd8d8d8, { roughness: 0.25, metalness: 1 }))
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.006
    g.add(rim)

    const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64), ivory)
    body.position.y = Y0 + H / 2
    g.add(body)

    // every decoration = [angle, radius, y, sx(out), sy(up), sz(along)]
    const big = []
    const small = []
    const beads = []
    const pearls = []
    const rosettes = []

    // base border: big ribbed shells standing on the board, pearls + rosebuds in the grooves
    const NB = 28
    for (let i = 0; i < NB; i++) big.push([(i / NB) * TAU, R + 0.004, Y0 - 0.002, 0.03, 0.034, 0.032])
    for (let i = 0; i < NB; i++) pearls.push([((i + 0.5) / NB) * TAU, R + 0.016, Y0 + 0.03, 0.0045, 0.0045, 0.0045])
    for (let i = 0; i < 9; i++) rosettes.push([((i + 0.5) / 9) * TAU, R + 0.02, Y0 + 0.046])

    // top border: fanned shells along the rim + a few pearls and rosebuds
    const NT = 36
    for (let i = 0; i < NT; i++) big.push([(i / NT) * TAU + 0.05, R + 0.004, YT - 0.014, 0.024, 0.03, 0.03])
    for (let i = 0; i < 8; i++) pearls.push([((i + 0.5) / 8) * TAU + 0.05, R - 0.004, YT + 0.016, 0.006, 0.006, 0.006])
    for (let i = 0; i < 7; i++) rosettes.push([((i + 0.5) / 7) * TAU, R - 0.026, YT + 0.012, true])

    // 3 swag tiers: piped ruffle line (small fan shells) + lace dots hanging under it
    const GAR = 6
    const rows = [
      { y: YT - 0.05, sag: 0.06, big: true, off: 0 },
      { y: YT - 0.125, sag: 0.05, big: false, off: 0.5 },
      { y: YT - 0.205, sag: 0.036, big: false, off: 0 },
    ]
    rows.forEach((row, ri) => {
      const STEPS = row.big ? 14 : 24
      for (let gi = 0; gi < GAR; gi++) {
        for (let k = 0; k <= STEPS; k++) {
          const t = k / STEPS
          const a = ((gi + t + row.off) / GAR) * TAU
          const sn = Math.sin(Math.PI * t)
          const y = row.y - row.sag * sn
          const s = row.big ? 0.0125 + 0.004 * sn : 0.0075 + 0.0015 * sn
          small.push([a, R + 0.004, y - s * 0.5, s * 0.9, s * 1.05, s])
          if (k % 2 === 1) {
            const d = row.big ? 0.0034 : 0.0026
            beads.push([a, R + 0.003, y - s * (row.big ? 1.35 : 1.9), d, d, d])
          }
        }
        const ja = ((gi + row.off) / GAR) * TAU
        pearls.push([ja, R + 0.008, row.y, 0.0085, 0.0085, 0.0085])
        if (ri < 2 && !(ri === 0 && gi === 1)) rosettes.push([((gi + 0.5 + row.off) / GAR) * TAU, R + 0.018, row.y - row.sag])
      }
    })

    // long satin tails draped down the cake face (floating just above the shells)
    const drape = (a, y, side) => {
      const pts = [[0.0, -0.008], [0.03, -0.06], [0.015, -0.12], [0.04, -0.175]].map(([da, dy]) => {
        const aa = a + side * da
        return new THREE.Vector3(Math.cos(aa) * (R + 0.011), y + dy, Math.sin(aa) * (R + 0.011))
      })
      g.add(new THREE.Mesh(ribbonStrip(pts, () => 0.013, (t, d) => d.set(-Math.sin(a), 0, Math.cos(a)), 18, 0.008), satin))
    }
    ;[
      [Math.PI / 3, YT - 0.05, 0.056],
      [(2 * Math.PI) / 3, YT - 0.05, 0.056],
      [Math.PI / 2, YT - 0.128, 0.064],
      [0, YT - 0.05, 0.05],
      [Math.PI, YT - 0.05, 0.05],
    ].forEach(([a, y, s]) => {
      const sb = bow(s, satin)
      sb.rotation.y = Math.PI / 2 - a
      place(sb, Math.cos(a) * (R + 0.018), y, Math.sin(a) * (R + 0.018), g)
      drape(a, y, 1)
      drape(a, y, -1)
      pearls.push([a, R + 0.028, y, 0.011, 0.011, 0.011])
    })

    // small bows tucked into the base shell border
    ;[0.5, 1.9, 3.4, 4.7, 5.8].forEach((a) => {
      const sb = bow(0.028, satin)
      sb.rotation.y = Math.PI / 2 - a
      place(sb, Math.cos(a) * (R + 0.024), Y0 + 0.045, Math.sin(a) * (R + 0.024), g)
      pearls.push([a, R + 0.03, Y0 + 0.045, 0.006, 0.006, 0.006])
    })

    // big bow on top (back-left), tilted toward the camera
    const topBow = bow(0.115, satin)
    topBow.rotation.x = -1.05
    place(topBow, -0.075, YT + 0.045, -0.075, g)
    const topPearl = new THREE.Mesh(pearlGeo, pearlMat)
    topPearl.scale.setScalar(0.014)
    place(topPearl, -0.075, YT + 0.054, -0.06, g)
    // long satin tail flowing from the bow across the top and down the side (clears the rim shells)
    {
      const ca = 1.0
      const rr = R + 0.016
      const tail = ribbonStrip(
        [
          new THREE.Vector3(-0.06, YT + 0.03, -0.055),
          new THREE.Vector3(-0.01, YT + 0.013, 0.0),
          new THREE.Vector3(0.05, YT + 0.012, 0.07),
          new THREE.Vector3(Math.cos(ca) * (R - 0.012), YT + 0.022, Math.sin(ca) * (R - 0.012)),
          new THREE.Vector3(Math.cos(ca) * rr, YT + 0.006, Math.sin(ca) * rr),
          new THREE.Vector3(Math.cos(ca) * rr, YT - 0.04, Math.sin(ca) * rr),
          new THREE.Vector3(Math.cos(ca + 0.04) * rr, YT - 0.11, Math.sin(ca + 0.04) * rr),
        ],
        () => 0.02,
        (t, d) => d.set(-Math.sin(ca), 0, Math.cos(ca)),
        26,
        0.01,
      )
      g.add(new THREE.Mesh(tail, satin))
    }

    const spots = (list, geo, mat) => {
      const im = new THREE.InstancedMesh(geo, mat, list.length)
      list.forEach(([a, r, y, sx, sy, sz], i) => {
        _o.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
        _o.rotation.set(0, -a, 0)
        _o.scale.set(sx, sy, sz)
        _o.updateMatrix()
        im.setMatrixAt(i, _o.matrix)
      })
      g.add(im)
    }
    spots(big, fanBig, ivory)
    spots(small, fanSmall, ivory)
    spots(beads, beadGeo, ivory)
    spots(pearls, pearlGeo, pearlMat)

    const rIm = new THREE.InstancedMesh(rosetteGeo, M.rose, rosettes.length)
    rosettes.forEach(([a, r, y, up], i) => {
      if (up) _d.set(0, 1, 0)
      else _d.set(Math.cos(a), 0, Math.sin(a))
      _o.position.set(Math.cos(a) * r, y, Math.sin(a) * r)
      _o.quaternion.setFromUnitVectors(_up, _d)
      _o.scale.setScalar(1)
      _o.updateMatrix()
      rIm.setMatrixAt(i, _o.matrix)
      rIm.setColorAt(i, _c.setHex(i % 3 ? 0xe9a3b8 : 0xf2bccb))
    })
    g.add(rIm)

    // "Birthday Princess" + heart
    const ct = makeCakeTextTexture()
    tex(ct.tex)
    redraws.push(ct.draw)
    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.2, 0.125),
      new THREE.MeshBasicMaterial({ map: ct.tex, transparent: true, toneMapped: false }),
    )
    label.rotation.x = -Math.PI / 2
    label.position.set(0.01, YT + 0.002, 0.05)
    g.add(label)

    // candles (back-right so the text and bow stay visible)
    const candleGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.12, 8)
    ;[[0.0, -0.09], [0.04, -0.095], [0.08, -0.085], [0.11, -0.06], [0.125, -0.025]].forEach(([px, pz], i) => {
      place(new THREE.Mesh(candleGeo, M.candlePink), px, YT + 0.06, pz, g)
      flame(g, px, YT + 0.125, pz, 0.026, 0.05, i * 1.7)
    })

    contact(cx, cz, 0.34)
  }

  /* bouquet + flowers: peonies, carnations, spray roses, white rose, eucalyptus (ref) */
  const SEG = tier === 'low' ? 4 : tier === 'mid' ? 6 : 8
  const peonyGeo = makeBloom(PEONY, { ruffle: 1, scale: 0.68, seg: SEG })
  const carnGeo = makeBloom(CARN, { ruffle: 1, serr: 1, scale: 0.62, seg: SEG })
  const roseGeo = makeBloom(ROSEB, { scale: 0.62, seg: SEG })
  const stemGeo = new THREE.CylinderGeometry(0.0012, 0.0012, 1, 5)
  const PEONY_C = [0xf3b9cd, 0xefaec6, 0xf5c4d4]
  const CARN_C = [0xf8d3dd, 0xfbe0e6, 0xf6c9d4]
  const SPRAY_C = [0xf4b8a6, 0xf7c9b8, 0xf2a9a2, 0xf8d5c5]
  const WHITE_C = [0xfcf5ea, 0xf7ecdf]
  const ROSE_P = [0xe98aa6, 0xf09db5, 0xdd7491, 0xf2b0c2] // pink roses (ref 5)
  const LEAF_C = [0x9db89d, 0x86a587, 0x74937a]
  const makeFlowers = ({ peonies = 0, carn = 0, spray = 0, white = 0, leaves = 0, gyp = 0, pinks = false, radius, seed }) => {
    const rnd = mulberry(seed)
    const k = radius / 0.19
    const f = tier === 'low' ? 0.55 : tier === 'mid' ? 0.8 : 1
    const g = new THREE.Group()
    const nC = Math.round(carn * f)
    const nS = Math.max(1, Math.round(spray * f))
    const total = peonies + nC + nS + white

    // one spiral over the dome; big heads are spread evenly, roses fill the gaps
    const kinds = new Array(total).fill('s')
    const spread = (n, kind, off) => {
      for (let j = 0; j < n; j++) {
        let idx = Math.floor(((j + 0.5) / n) * total + off) % total
        while (kinds[idx] !== 's') idx = (idx + 1) % total
        kinds[idx] = kind
      }
    }
    spread(peonies, 'p', 0)
    spread(white, 'w', total * 0.31)
    spread(nC, 'c', total * 0.17)

    const types = {
      p: { geo: peonyGeo, pal: PEONY_C, base: 1.0, vary: 0.12, lift: 1.04 },
      c: { geo: carnGeo, pal: CARN_C, base: 1.0, vary: 0.15, lift: 1.0 },
      w: { geo: roseGeo, pal: WHITE_C, base: 1.15, vary: 0.1, lift: 1.02 },
      s: { geo: roseGeo, pal: pinks ? ROSE_P : SPRAY_C, base: 0.9, vary: 0.25, lift: 0.97 },
    }
    const ims = {}
    Object.entries(types).forEach(([key, t]) => {
      const n = kinds.filter((q) => q === key).length
      if (n) {
        ims[key] = { im: new THREE.InstancedMesh(t.geo, M.rose, n), n: 0 }
        g.add(ims[key].im)
      }
    })
    for (let i = 0; i < total; i++) {
      const t = types[kinds[i]]
      const e = ims[kinds[i]]
      const a = i * 2.39996 + 0.4
      const tilt = Math.sqrt((i + 0.5) / total) * 1.2
      _d.set(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a))
      _o.position.copy(_d).multiplyScalar(radius * t.lift)
      _o.quaternion.setFromUnitVectors(_up, _d)
      _o.rotateY(rnd() * 6.28)
      _o.scale.setScalar((t.base + rnd() * t.vary) * k * 0.95)
      _o.updateMatrix()
      e.im.setMatrixAt(e.n, _o.matrix)
      e.im.setColorAt(e.n, _c.setHex(t.pal[(rnd() * t.pal.length) | 0]))
      e.n++
    }

    // baby's breath sprinkled between the roses
    if (gyp) {
      const gm = new THREE.InstancedMesh(G.flowerBit, M.gyp, Math.round(gyp * f))
      for (let i = 0; i < gm.count; i++) {
        const a = rnd() * 6.28
        const tilt = 0.15 + Math.sqrt(rnd()) * 1.15
        _d.set(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a))
        _o.position.copy(_d).multiplyScalar(radius * (1.0 + rnd() * 0.12))
        _o.rotation.set(rnd() * 3, rnd() * 3, 0)
        _o.scale.setScalar((0.007 + rnd() * 0.005) * k)
        _o.updateMatrix()
        gm.setMatrixAt(i, _o.matrix)
      }
      g.add(gm)
    }

    // eucalyptus sprigs peeking out between the blooms
    if (leaves) {
      const e = new THREE.Vector3()
      const stems = new THREE.InstancedMesh(stemGeo, M.leaf, leaves)
      const lv = new THREE.InstancedMesh(G.sphere, M.leaf, leaves * 6)
      for (let s = 0; s < leaves; s++) {
        const a = rnd() * 6.28
        const tilt = 0.45 + rnd() * 0.75
        _d.set(Math.sin(tilt) * Math.cos(a), Math.cos(tilt), Math.sin(tilt) * Math.sin(a))
        e.set(-Math.sin(a), 0, Math.cos(a))
        const len = (0.075 + rnd() * 0.04) * k * 1.4
        const base = radius * 0.85
        _o.position.copy(_d).multiplyScalar(base + len / 2)
        _o.quaternion.setFromUnitVectors(_up, _d)
        _o.scale.set(1, len, 1)
        _o.updateMatrix()
        stems.setMatrixAt(s, _o.matrix)
        for (let j = 0; j < 6; j++) {
          const side = j % 2 ? 1 : -1
          const t = 0.3 + j * 0.12
          _o.position.copy(_d).multiplyScalar(base + len * t).addScaledVector(e, side * 0.007 * k)
          _o.quaternion.setFromUnitVectors(_up, _d)
          _o.rotateZ(side * 0.9)
          _o.scale.set(0.016 * k, 0.0025, 0.01 * k)
          _o.updateMatrix()
          lv.setMatrixAt(s * 6 + j, _o.matrix)
          lv.setColorAt(s * 6 + j, _c.setHex(LEAF_C[(rnd() * 3) | 0]))
        }
      }
      g.add(stems, lv)
    }
    return g
  }
  // bouquet: tissue cone wrapped around the stems; the blooms nest in the cone mouth so wrap + flowers read as one piece
  {
    const g = new THREE.Group()
    const WH = 0.32 // wrap height
    const wrapR = (v) => 0.03 + 0.15 * v + 0.04 * v * v * v // cone radius at v (0..1) -> 0.22 at the rim

    const sheetCols = [0xfbeff0, 0xf5d9de, 0xfff8f2, 0xf0cbd3, 0xfaeee6, 0xf6dfe3, 0xfffaf6, 0xf3d1d8, 0xf8e3e6]
    const sheets = []
    const NS = 9
    for (let s = 0; s < NS; s++) {
      const a0 = (s / NS) * Math.PI * 2
      const sg = new THREE.PlaneGeometry(1, 1, 14, 10)
      const p = sg.attributes.position
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) // -0.5..0.5 across the sheet
        const v = p.getY(i) + 0.5 // 0 (tip) .. 1 (rim)
        const ang = a0 + u * 1.1 // each sheet spans ~63°, neighbours overlap
        const crease = 0.0025 * Math.sin(u * 22 + s * 1.7 + v * 5) * (0.3 + v)
        const flare = v > 0.82 ? Math.pow((v - 0.82) / 0.18, 2) : 0 // rim folds outward
        const r = wrapR(v) + (s % 3) * 0.006 + crease + flare * (0.045 + 0.012 * Math.sin(ang * 5 + s))
        const y = v * WH + flare * 0.012 * Math.sin(ang * 7 + s * 2)
        p.setXYZ(i, Math.sin(ang) * r, y, Math.cos(ang) * r)
      }
      sg.computeVertexNormals()
      sheets.push(paint(sg, sheetCols[s % sheetCols.length]))
    }
    const tissueGeo = mergeGeometries(sheets)
    sheets.forEach((s) => s.dispose())
    g.add(new THREE.Mesh(tissueGeo, std(0xffffff, { roughness: 0.75, vertexColors: true, side: THREE.DoubleSide })))

    // stem tail peeking out of the cone tip
    const stemTail = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.09, 8), M.leaf)
    stemTail.position.y = -0.005
    g.add(stemTail)

    // dense dome, sitting right at the wrap mouth
    place(makeFlowers({ peonies: 3, carn: 6, spray: 14, white: 1, leaves: 16, radius: 0.2, seed: 11 }), 0, 0.3, 0, g)

    // satin band + bow with long tails, hugging the cone
    const bandY = 0.12
    const bandR = wrapR(bandY / WH) + 0.016
    const band = new THREE.Mesh(new THREE.TorusGeometry(bandR, 0.011, 8, 28), M.ribbon)
    band.rotation.x = Math.PI / 2
    band.position.y = bandY
    g.add(band)
    const wb = bow(0.15)
    wb.rotation.y = Math.PI / 2 - 0.25
    place(wb, bandR + 0.01, bandY, 0, g)

    // "for you" card, upper right
    const note = makeNoteTexture('for you')
    tex(note.tex)
    redraws.push(note.draw)
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(0.15, 0.094),
      new THREE.MeshStandardMaterial({ map: note.tex, roughness: 0.8, side: THREE.DoubleSide }),
    )
    card.rotation.set(-1.2, 0, -0.1)
    place(card, 0.17, 0.47, -0.1, g)

    g.name = 'bouquet'
    g.quaternion.setFromUnitVectors(_up, _d.set(-0.28, 0.6, 0.75).normalize())
    place(g, -0.6, TOP + 0.045, -0.12)
    contact(-0.6, 0.0, 0.3)
  }
  // two round glass vases: thick belly, water, stems converging from the base, dense dome of flowers
  {
    const vaseGlass = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.03,
      transparent: true,
      opacity: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const waterMat = std(0xdcecee, { roughness: 0.04, transparent: true, opacity: 0.36, depthWrite: false })
    const vaseGeo = new THREE.LatheGeometry(
      [[0.001, 0], [0.045, 0], [0.06, 0.008], [0.08, 0.06], [0.088, 0.1], [0.078, 0.15], [0.062, 0.19], [0.066, 0.205], [0.062, 0.206], [0.056, 0.19], [0.072, 0.15], [0.082, 0.1], [0.074, 0.06], [0.054, 0.016], [0.001, 0.014]].map(([r, y]) => new THREE.Vector2(r, y)),
      40,
    )
    const waterGeo = new THREE.LatheGeometry(
      [[0.001, 0.016], [0.053, 0.018], [0.073, 0.06], [0.081, 0.1], [0.071, 0.15], [0.058, 0.165], [0.001, 0.165]].map(([r, y]) => new THREE.Vector2(r, y)),
      32,
    )
    const sv = new THREE.Vector3()
    ;[[-0.78, -0.62, 21], [0.74, -0.52, 33]].forEach(([vx, vz, seed]) => {
      const g = new THREE.Group()
      const rs = mulberry(seed + 5)
      const stems = new THREE.InstancedMesh(stemGeo, M.leaf, 36)
      const sa = new THREE.Vector3()
      const sb = new THREE.Vector3()
      const sc = new THREE.Vector3()
      const link = (n, p0, p1) => {
        sv.copy(p1).sub(p0)
        const len = sv.length()
        _o.position.copy(p0).addScaledVector(sv, 0.5)
        sv.normalize()
        _o.quaternion.setFromUnitVectors(_up, sv)
        _o.scale.set(3, len, 3)
        _o.updateMatrix()
        stems.setMatrixAt(n, _o.matrix)
      }
      for (let i = 0; i < 18; i++) {
        const a = rs() * 6.28
        const lean = 0.1 + rs() * 1.0
        sa.set(Math.cos(a) * 0.012, 0.03, Math.sin(a) * 0.012) // base of the vase
        sb.set(Math.cos(a) * 0.026, 0.2, Math.sin(a) * 0.026) // inside the neck (inner radius ~0.056)
        sc.set(Math.sin(lean) * Math.cos(a) * 0.14, 0.2 + Math.cos(lean) * 0.14, Math.sin(lean) * Math.sin(a) * 0.14) // under a bloom
        link(i * 2, sa, sb)
        link(i * 2 + 1, sb, sc)
      }
      g.add(stems)
      g.add(new THREE.Mesh(waterGeo, waterMat))
      g.add(new THREE.Mesh(vaseGeo, vaseGlass))
      place(makeFlowers({ peonies: 1, carn: 2, spray: 9, white: 1, leaves: 6, gyp: 40, pinks: true, radius: 0.16, seed }), 0, 0.2, 0, g)
      place(bow(0.07), 0, 0.1, 0.092, g)
      place(g, vx, TOP, vz)
      contact(vx, vz, 0.2)
    })
  }

  /* ---------- room furniture + birthday decor ---------- */
  {
    const wood = std(0x6b4a36, { roughness: 0.55 })
    const woodBack = std(0x6b4a36, { roughness: 0.55, side: THREE.DoubleSide })
    const bumpB = tier === 'low' ? null : tex(makeBumpTexture(3, 8))
    const boucle =
      tier === 'high'
        ? new THREE.MeshPhysicalMaterial({
            color: 0xf4ebdf,
            roughness: 1,
            sheen: 1,
            sheenColor: new THREE.Color(0xffffff),
            sheenRoughness: 0.9,
            bumpMap: bumpB,
            bumpScale: 0.6,
          })
        : std(0xf4ebdf, { roughness: 1, bumpMap: bumpB, bumpScale: 0.6 })
    const throwMat = std(0xf2b9c6, { roughness: 1, bumpMap: bumpB, bumpScale: 1 })
    const lightWood = std(0xd8b48a, { roughness: 0.6 })
    const gc = document.createElement('canvas')
    gc.width = gc.height = 128
    const gx = gc.getContext('2d')
    gx.fillStyle = '#fbe9ee'
    gx.fillRect(0, 0, 128, 128)
    gx.fillStyle = 'rgba(240,160,185,0.6)'
    for (let i = 0; i < 4; i++) {
      gx.fillRect(i * 32, 0, 16, 128)
      gx.fillRect(0, i * 32, 128, 16)
    }
    const gingham = new THREE.CanvasTexture(gc)
    gingham.colorSpace = THREE.SRGBColorSpace
    gingham.wrapS = gingham.wrapT = THREE.RepeatWrapping
    gingham.repeat.set(1.5, 1.5)
    tex(gingham)
    const ginghamMat = std(0xffffff, { roughness: 1, map: gingham })
    const cube = (mat, w, h, d, x, y, z, parent) =>
      place(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat), x, y, z, parent)

    // round rug under the table
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2.0, 64), std(0xefe0d6, { roughness: 1 }))
    rug.rotation.x = -Math.PI / 2
    rug.scale.set(1.45, 1.2, 1)
    rug.position.y = 0.004
    scene.add(rug)

    // sofa in front of the window: soft boucle loveseat
    const sofa = new THREE.Group()
    sofa.position.set(-2.6, 0, -2.0)
    scene.add(sofa)
    const seg = tier === 'low' ? 2 : 4
    const rb = (w, h, d, r, mat, x, y, z, rx = 0, rz = 0) => {
      const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, seg, r), mat)
      m.position.set(x, y, z)
      m.rotation.set(rx, 0, rz)
      sofa.add(m)
      return m
    }
    const legGeo = new THREE.CylinderGeometry(0.03, 0.02, 0.14, 10)
    ;[[-0.9, -0.32], [0.9, -0.32], [-0.9, 0.32], [0.9, 0.32]].forEach(([lx, lz]) => {
      const l = new THREE.Mesh(legGeo, lightWood)
      l.position.set(lx, 0.07, lz)
      l.rotation.set(lz * 0.15, 0, -lx * 0.15)
      sofa.add(l)
    })
    rb(2.0, 0.26, 0.86, 0.1, boucle, 0, 0.27, 0) // base
    rb(0.9, 0.2, 0.72, 0.09, boucle, -0.45, 0.5, 0.06) // seat cushions
    rb(0.9, 0.2, 0.72, 0.09, boucle, 0.45, 0.5, 0.06)
    rb(0.94, 0.52, 0.28, 0.12, boucle, -0.47, 0.78, -0.3, -0.1) // back cushions
    rb(0.94, 0.52, 0.28, 0.12, boucle, 0.47, 0.78, -0.3, -0.1)
    rb(0.26, 0.5, 0.9, 0.12, boucle, -1.0, 0.5, 0) // rounded arms
    rb(0.26, 0.5, 0.9, 0.12, boucle, 1.0, 0.5, 0)

    // gingham pillow
    rb(0.42, 0.4, 0.14, 0.06, ginghamMat, -0.68, 0.78, -0.06, -0.3, 0.2)
    // heart pillow
    const hs = new THREE.Shape()
    hs.moveTo(0, -0.55)
    hs.bezierCurveTo(-0.15, -0.4, -0.62, -0.1, -0.5, 0.2)
    hs.bezierCurveTo(-0.42, 0.5, -0.08, 0.52, 0, 0.25)
    hs.bezierCurveTo(0.08, 0.52, 0.42, 0.5, 0.5, 0.2)
    hs.bezierCurveTo(0.62, -0.1, 0.15, -0.4, 0, -0.55)
    const heartGeoP = new THREE.ExtrudeGeometry(hs, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.06, bevelSegments: 3, curveSegments: 12 })
    heartGeoP.center()
    const heartP = new THREE.Mesh(heartGeoP, boucle)
    heartP.scale.setScalar(0.42)
    heartP.position.set(-0.3, 0.74, 0.06)
    heartP.rotation.set(-0.25, 0.15, -0.1)
    sofa.add(heartP)
    // flower pillow
    const fl = new THREE.Group()
    const petalGeo = new THREE.SphereGeometry(1, 12, 8)
    const petalMat = std(0xf4b5c6, { roughness: 1 })
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const pm = new THREE.Mesh(petalGeo, petalMat)
      pm.position.set(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0)
      pm.scale.set(0.14, 0.14, 0.07)
      fl.add(pm)
    }
    const flc = new THREE.Mesh(petalGeo, std(0xf7ece4, { roughness: 1 }))
    flc.scale.set(0.11, 0.11, 0.08)
    flc.position.z = 0.04
    fl.add(flc)
    fl.position.set(0.42, 0.8, -0.05)
    fl.rotation.set(-0.3, -0.15, 0.1)
    sofa.add(fl)
    // pink knit throw over the right arm + seat
    rb(0.7, 0.05, 0.5, 0.02, throwMat, 0.62, 0.61, 0.2, 0, -0.12)
    rb(0.34, 0.06, 0.75, 0.025, throwMat, 1.0, 0.77, 0.05, 0, 0.08)
    rb(0.05, 0.42, 0.6, 0.02, throwMat, 1.15, 0.56, 0.08)

    // teddy bear (cream plush, mauve satin bow, heart on the foot) + rose bouquet beside it
    {
      G.teddy = new THREE.SphereGeometry(1, tier === 'low' ? 14 : 24, tier === 'low' ? 10 : 16)
      const fur = std(0xf0dcc4, { roughness: 1, bumpMap: bumpB, bumpScale: 1.2 })
      const furLight = std(0xfaefe0, { roughness: 1, bumpMap: bumpB, bumpScale: 0.8 })
      const eyeM = std(0x1b1210, { roughness: 0.25 })
      const noseM = std(0x5b3329, { roughness: 0.35 })
      const mauve = new THREE.MeshPhysicalMaterial({
        color: 0xd98ca3,
        roughness: 0.28,
        sheen: 1,
        sheenColor: new THREE.Color(0xffd6e0),
        sheenRoughness: 0.3,
        emissive: 0x8a3a52,
        emissiveIntensity: 0.2,
        side: THREE.DoubleSide,
      })
      const bear = new THREE.Group()
      const ball = (mat, sx, sy, sz, x, y, z, rx = 0, rz = 0) => {
        const m = new THREE.Mesh(G.teddy, mat)
        m.scale.set(sx, sy, sz)
        m.position.set(x, y, z)
        m.rotation.set(rx, 0, rz)
        bear.add(m)
        return m
      }
      ball(fur, 0.15, 0.19, 0.135, 0, 0.19, 0) // body
      ball(furLight, 0.09, 0.12, 0.05, 0, 0.17, 0.095) // belly
      ball(fur, 0.125, 0.115, 0.115, 0, 0.44, 0.02) // head
      ball(furLight, 0.056, 0.046, 0.04, 0, 0.415, 0.125) // muzzle
      ball(noseM, 0.019, 0.013, 0.014, 0, 0.43, 0.158)
      ball(eyeM, 0.01, 0.013, 0.008, -0.045, 0.468, 0.118)
      ball(eyeM, 0.01, 0.013, 0.008, 0.045, 0.468, 0.118)
      for (const s of [-1, 1]) {
        ball(fur, 0.048, 0.048, 0.032, s * 0.098, 0.535, 0.0) // ears
        ball(furLight, 0.026, 0.026, 0.016, s * 0.098, 0.535, 0.022)
        ball(fur, 0.055, 0.105, 0.06, s * 0.175, 0.22, 0.03, 0, s * 0.35) // arms
        ball(fur, 0.075, 0.07, 0.115, s * 0.085, 0.07, 0.1) // legs
        ball(furLight, 0.052, 0.062, 0.012, s * 0.085, 0.075, 0.212) // foot pads
      }
      const heartFlat = new THREE.Mesh(new THREE.ShapeGeometry(hs), std(0xe58aa3, { roughness: 0.8 }))
      heartFlat.scale.setScalar(0.05)
      heartFlat.position.set(0.085, 0.078, 0.2255)
      bear.add(heartFlat)
      const bb = bow(0.07, mauve)
      bb.position.set(0, 0.335, 0.115)
      bear.add(bb)
      bear.position.set(0.1, 0.6, -0.02)
      bear.rotation.set(-0.1, -0.12, 0)
      sofa.add(bear)

    }
    // luxury restaurant chairs: velvet barrel back, bevelled seat, brass tapered legs, tufted buttons
    const velvet = new THREE.MeshPhysicalMaterial({
      color: 0xc98f9b,
      roughness: 0.85,
      sheen: 1,
      sheenColor: new THREE.Color(0xffd3dc),
      sheenRoughness: 0.35,
      side: THREE.DoubleSide,
    })
    const roundRect = (w, d, r) => {
      const s = new THREE.Shape()
      s.moveTo(-w / 2 + r, -d / 2)
      s.lineTo(w / 2 - r, -d / 2)
      s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r)
      s.lineTo(w / 2, d / 2 - r)
      s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2)
      s.lineTo(-w / 2 + r, d / 2)
      s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r)
      s.lineTo(-w / 2, -d / 2 + r)
      s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2)
      return s
    }
    const seatGeo = new THREE.ExtrudeGeometry(roundRect(0.5, 0.5, 0.07), {
      depth: 0.07, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 4, curveSegments: 10,
    })
    seatGeo.rotateX(-Math.PI / 2)
    const arcShape = new THREE.Shape()
    arcShape.absarc(0, 0, 0.27, 0.3, Math.PI - 0.3, false)
    arcShape.absarc(0, 0, 0.235, Math.PI - 0.3, 0.3, true)
    arcShape.closePath()
    const backGeo = new THREE.ExtrudeGeometry(arcShape, {
      depth: 0.44, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 24,
    })
    backGeo.rotateX(-Math.PI / 2)
    const chLegGeo = new THREE.CylinderGeometry(0.016, 0.009, 0.35, 10)
    const luxChair = (cx, cz, ry) => {
      const ch = new THREE.Group()
      const seat = new THREE.Mesh(seatGeo, velvet)
      seat.position.y = 0.37
      ch.add(seat)
      const back = new THREE.Mesh(backGeo, velvet)
      back.position.y = 0.43
      ch.add(back)
      ;[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([lx, lz]) => {
        const l = new THREE.Mesh(chLegGeo, M.brass)
        l.position.set(lx, 0.175, lz)
        l.rotation.set(lz * 0.4, 0, -lx * 0.4)
        ch.add(l)
      })
      const buttons = new THREE.InstancedMesh(G.sphere, M.brass, 7)
      let bi = 0
      ;[[0.55, 4], [0.68, 3]].forEach(([by, nb]) => {
        for (let b = 0; b < nb; b++) {
          const a = 0.55 + ((Math.PI - 1.1) * (b + 0.5)) / nb
          _o.position.set(Math.cos(a) * 0.228, by, -Math.sin(a) * 0.228)
          _o.rotation.set(0, 0, 0)
          _o.scale.setScalar(0.011)
          _o.updateMatrix()
          buttons.setMatrixAt(bi++, _o.matrix)
        }
      })
      ch.add(buttons)
      ch.rotation.y = ry
      place(ch, cx, 0, cz)
    }
    luxChair(-1.88, 0.2, Math.PI / 2)
    luxChair(1.88, 0.2, -Math.PI / 2)

    /* ---------- modern marble gift area (right side) ---------- */
    const TY = 0.8 // marble top surface
    const gift = new THREE.Group()
    gift.position.set(3.05, 0, -2.25)
    scene.add(gift)

    const lab = (w, h, fn, font = false) => {
      const L = makeLabel(w, h, fn)
      tex(L.tex)
      if (font) redraws.push(L.draw)
      return L.tex
    }
    // unit primitives, scaled + baked into merged vertex-colour meshes (few draw calls)
    const P = {
      cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
      box: new THREE.BoxGeometry(1, 1, 1),
      sph: new THREE.SphereGeometry(1, 12, 8),
      tor: new THREE.TorusGeometry(1, 0.2, 8, 28),
    }
    const matteV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 })
    const metalV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75, emissive: 0x3a2020, emissiveIntensity: 0.3 })
    const paperV = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })

    // brand-label atlas: 0 Miss Dior, 1 YSL, 2 Milk, 3 Glossier, 4 Tarte, 5 Charlotte Tilbury
    const atlas = lab(384, 256, (x) => {
      const cell = (i, bg, fn) => {
        x.save()
        x.translate((i % 3) * 128, Math.floor(i / 3) * 128)
        x.fillStyle = bg
        x.fillRect(0, 0, 128, 128)
        x.textAlign = 'center'
        x.textBaseline = 'middle'
        fn()
        x.restore()
      }
      cell(0, '#f6e3e3', () => {
        x.fillStyle = '#3a2a2e'
        x.font = 'italic 30px "Times New Roman", serif'
        x.fillText('Miss', 64, 46)
        x.font = '700 30px "Times New Roman", serif'
        x.fillText('DIOR', 64, 80)
      })
      cell(1, '#d9b25e', () => {
        x.fillStyle = '#16110c'
        x.font = '700 46px "Times New Roman", serif'
        x.fillText('YSL', 64, 64)
      })
      cell(2, '#f7eaeb', () => {
        x.fillStyle = '#222'
        x.font = '800 34px Arial, sans-serif'
        x.fillText('MILK', 64, 56)
        x.font = '600 14px Arial, sans-serif'
        x.fillText('MAKEUP', 64, 86)
      })
      cell(3, '#f6d8da', () => {
        x.fillStyle = '#2d2d2d'
        x.font = '700 26px Arial, sans-serif'
        x.fillText('Glossier.', 64, 64)
      })
      cell(4, '#d4a584', () => {
        x.fillStyle = '#7d4fb3'
        for (let k = 0; k < 6; k++) {
          x.beginPath()
          x.moveTo(k * 24 - 8, 44)
          x.lineTo(k * 24 + 4, 20)
          x.lineTo(k * 24 + 16, 44)
          x.fill()
        }
        x.fillStyle = '#fff'
        x.font = '700 30px Arial, sans-serif'
        x.fillText('tarte', 64, 92)
      })
      cell(5, '#dcb783', () => {
        x.fillStyle = '#2a1a10'
        x.beginPath()
        x.moveTo(64, 22)
        x.lineTo(84, 52)
        x.lineTo(64, 82)
        x.lineTo(44, 52)
        x.closePath()
        x.fill()
        x.fillStyle = '#2a1a10'
        x.font = '600 11px Arial, sans-serif'
        x.fillText('CHARLOTTE TILBURY', 64, 106)
      })
    })
    const labelV = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true, roughness: 0.45 })
    const cellPlane = (i, s) => {
      const g = new THREE.PlaneGeometry(s, s)
      const u0 = (i % 3) / 3
      const vb = 1 - Math.floor(i / 3) / 2 - 0.5
      const uv = g.attributes.uv
      for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / 3, vb + uv.getY(k) * 0.5)
      return g
    }
    const mats = [matteV, metalV, labelV]
    // lists = [matteItems, metalItems, labelItems], each item: [geo, hex, pos, rot, scale]
    const bakeTo = (parent, lists, x, y, z, ry = 0) => {
      const g = new THREE.Group()
      g.position.set(x, y, z)
      g.rotation.y = ry
      lists.forEach((l, i) => l && l.length && g.add(new THREE.Mesh(bake(l), mats[i])))
      parent.add(g)
      return g
    }
    const NO = [0, 0, 0]
    const HP = Math.PI / 2

    /* marble top + white cabinet with brass pulls and feet */
    const marbleTex = tex(makeMarbleTexture())
    marbleTex.repeat.set(2, 1)
    place(
      new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.045, 0.52), std(0xffffff, { map: marbleTex, roughness: 0.2 })),
      -0.2, TY - 0.0225, 0, gift,
    )
    {
      const BR = 0xc9a24a
      const cab = [[P.box, 0xf5efe7, [-0.2, 0.4225, 0], NO, [1.9, 0.665, 0.46]]]
      const cabM = []
      ;[-0.67, 0.27].forEach((dx) => {
        cab.push([P.box, 0xece4d8, [dx, 0.655, 0.236], NO, [0.88, 0.17, 0.014]]) // drawer
        cab.push([P.box, 0xece4d8, [dx, 0.36, 0.236], NO, [0.88, 0.4, 0.014]]) // door
        cabM.push([P.box, BR, [dx, 0.655, 0.25], NO, [0.18, 0.012, 0.02]]) // drawer pull
        cabM.push([P.box, BR, [dx + (dx < 0 ? 0.38 : -0.38), 0.46, 0.25], NO, [0.012, 0.18, 0.02]]) // door pull
      })
      ;[[-1.1, -0.18], [0.68, -0.18], [-1.1, 0.18], [0.68, 0.18]].forEach(([fx, fz]) =>
        cabM.push([P.cyl, BR, [fx, 0.045, fz], NO, [0.014, 0.09, 0.014]]),
      )
      bakeTo(gift, [cab, cabM], 0, 0, 0)
    }

    /* white hydrangea in a glass vase (the only vase) */
    {
      const vg = new THREE.Group()
      vg.position.set(-0.3, TY, -0.1)
      gift.add(vg)
      const V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y))
      vg.add(
        new THREE.Mesh(
          new THREE.LatheGeometry(V2([[0.001, 0.018], [0.058, 0.022], [0.066, 0.06], [0.062, 0.11], [0.05, 0.12], [0.001, 0.12]]), 28),
          std(0xdcecee, { roughness: 0.04, transparent: true, opacity: 0.36, depthWrite: false }),
        ),
      )
      vg.add(
        new THREE.Mesh(
          new THREE.LatheGeometry(V2([[0.001, 0], [0.05, 0], [0.066, 0.012], [0.074, 0.06], [0.068, 0.11], [0.05, 0.15], [0.052, 0.166], [0.047, 0.166], [0.045, 0.15], [0.062, 0.11], [0.068, 0.06], [0.06, 0.018], [0.001, 0.016]]), 32),
          M.glass,
        ),
      )
      const rs = mulberry(5)
      const lo = tier === 'low'
      const hi = tier === 'high'
      const HC = 0.19 // centre of the flower ball
      const mixc = (a, b, t) => a + (b - a) * t

      /* ---- stalks: thick green stems, slight colour variation, converge at the vase base ---- */
      const NS = 12
      const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.0042, 0.0048, 1, 8), std(0xffffff, { roughness: 0.5 }), NS)
      const SC = [0x7f9a5c, 0x8aa66a, 0x6f8c52, 0x93ad74]
      for (let i = 0; i < NS; i++) {
        const a = rs() * 6.28
        const s = rs() * 0.07
        _d.set(Math.cos(a) * s, 0.14, Math.sin(a) * s)
        const len = _d.length()
        _o.position.set(0, 0.03, 0).addScaledVector(_d, 0.5)
        _d.normalize()
        _o.quaternion.setFromUnitVectors(_up, _d)
        _o.scale.set(1, len, 1)
        _o.updateMatrix()
        stems.setMatrixAt(i, _o.matrix)
        stems.setColorAt(i, _c.setHex(SC[i % 4]))
      }

      /* ---- one floret = 4 rounded, cupped sepals + a tiny yellow-green core (merged, instanced) ---- */
      const SEP = 0.0108 // sepal length ~ width (floret ~2.2 cm)
      const sepal = (k) => {
        const len = SEP * [1, 0.94, 1.05, 0.97][k]
        const wid = SEP * [1, 1.06, 0.95, 1.02][k]
        const g = new THREE.PlaneGeometry(1, 1, 2, 6)
        const p = g.attributes.position
        const col = new Float32Array(p.count * 3)
        for (let i = 0; i < p.count; i++) {
          const nx = p.getX(i) * 2 // -1..1 across
          const v = p.getY(i) + 0.5 // 0 = floret centre -> 1 = tip
          // narrow at the base, widest ~55%, round tip
          const prof = v < 0.55 ? 0.28 + 0.72 * Math.sin((v / 0.55) * 1.5708) : Math.sqrt(Math.max(1 - ((v - 0.55) / 0.45) ** 2, 0.002))
          // edges + tip curl up (cupped petal)
          p.setXYZ(i, nx * prof * wid * 0.5, v * len + 0.0007, len * (0.1 * nx * nx * prof * v + 0.17 * v * v) + 0.0006)
          // pale green-cream heart -> white -> faint cream edge
          const m = Math.min(v / 0.42, 1)
          const e = Math.max((v - 0.72) / 0.28, 0) * 0.5
          col[i * 3] = mixc(mixc(0.86, 1, m), 0.965, e)
          col[i * 3 + 1] = mixc(mixc(0.92, 0.995, m), 0.975, e)
          col[i * 3 + 2] = mixc(mixc(0.74, 0.97, m), 0.925, e)
        }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3))
        g.computeVertexNormals()
        g.rotateX(-Math.PI / 2) // lie flat, cup faces +Y
        g.rotateY((k * Math.PI) / 2 + [0.1, -0.08, 0.06, -0.12][k])
        return g
      }
      const core = new THREE.SphereGeometry(0.0019, 5, 3)
      core.translate(0, 0.0012, 0)
      const cc = new Float32Array(core.attributes.position.count * 3)
      for (let i = 0; i < cc.length; i += 3) {
        cc[i] = 0.74
        cc[i + 1] = 0.82
        cc[i + 2] = 0.5
      }
      core.setAttribute('color', new THREE.BufferAttribute(cc, 3))
      const parts = [0, 1, 2, 3].map(sepal)
      parts.push(core)
      const floretGeo = mergeGeometries(parts)
      parts.forEach((g) => g.dispose())

      const hyOpts = { color: 0xffffff, roughness: 0.62, vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a3228, emissiveIntensity: 0.3 }
      const hyMat = lo
        ? new THREE.MeshStandardMaterial(hyOpts)
        : new THREE.MeshPhysicalMaterial({
            ...hyOpts,
            sheen: 0.6,
            sheenColor: new THREE.Color(0xffffff),
            sheenRoughness: 0.5,
            bumpMap: petalBump,
            bumpScale: 0.6,
          })

      /* ---- the flower ball: outer shell + darker inner fill layer (no see-through gaps) ---- */
      const N1 = lo ? 110 : hi ? 260 : 180
      const N2 = lo ? 30 : hi ? 90 : 60
      const heads = new THREE.InstancedMesh(floretGeo, hyMat, N1 + N2)
      heads.frustumCulled = false
      const WH = [0xfffdf8, 0xf8f4e8, 0xfbf7ee, 0xf1eddd, 0xf6f8ee]
      const FS = lo ? 1.18 : 1 // fewer florets on low tier -> a bit bigger
      let n = 0
      const layer = (count, R, thMax, shade, big) => {
        for (let i = 0; i < count; i++, n++) {
          const a = i * 2.39996 + rs() * 0.25
          const th = Math.sqrt((i + 0.5) / count) * thMax
          _d.set(Math.sin(th) * Math.cos(a), Math.cos(th), Math.sin(th) * Math.sin(a))
          const r = R * (1 + (rs() - 0.5) * 0.09) // depth jitter: surface isn't a perfect sphere
          _o.position.set(_d.x * r, HC + _d.y * r * 0.88, _d.z * r) // slightly flattened ball
          _d.x += (rs() - 0.5) * 0.5 // random lean so florets don't look machined
          _d.y += (rs() - 0.5) * 0.5
          _d.z += (rs() - 0.5) * 0.5
          _d.normalize()
          _o.quaternion.setFromUnitVectors(_up, _d)
          _o.rotateY(rs() * 6.2832)
          _o.scale.setScalar((0.82 + rs() * 0.5) * FS * big)
          _o.updateMatrix()
          heads.setMatrixAt(n, _o.matrix)
          heads.setColorAt(n, _c.setHex(WH[(rs() * WH.length) | 0]).multiplyScalar(shade * (1 - 0.16 * (th / thMax) ** 2)))
        }
      }
      layer(N1, 0.095, 1.95, 1, 1)
      layer(N2, 0.072, 1.75, 0.84, 1.25)

      /* ---- real hydrangea leaves: serrated outline + veins (alpha-tested), folded on the midrib, drooping over the rim ---- */
      const leafTex = tex(
        (() => {
          const c = document.createElement('canvas')
          c.width = 256
          c.height = 512
          const x = c.getContext('2d')
          const hw = (t) => 118 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.72)), 0.85) // half-width, t: 0 base -> 1 tip
          const yAt = (t) => 504 - t * 496
          const T = 38
          x.beginPath()
          for (let k = 0; k <= T; k++) {
            const t = k / T
            const w = hw(t) * (k % 2 ? 0.955 : 1.02) // saw teeth
            if (k) x.lineTo(128 + w, yAt(t))
            else x.moveTo(128 + w, yAt(t))
          }
          for (let k = T; k >= 0; k--) {
            const t = k / T
            x.lineTo(128 - hw(t) * (k % 2 ? 0.955 : 1.02), yAt(t))
          }
          x.closePath()
          const g = x.createLinearGradient(0, 504, 0, 8)
          g.addColorStop(0, '#4d6a39')
          g.addColorStop(0.5, '#6a8c4d')
          g.addColorStop(1, '#5a7a40')
          x.fillStyle = g
          x.fill()
          x.save()
          x.clip()
          x.strokeStyle = 'rgba(196,218,158,0.6)'
          x.lineCap = 'round'
          x.lineWidth = 3.4
          x.beginPath()
          x.moveTo(128, yAt(0))
          x.lineTo(128, yAt(0.97))
          x.stroke()
          x.lineWidth = 1.5
          for (let k = 1; k <= 9; k++) {
            const t = k * 0.095
            ;[-1, 1].forEach((sd) => {
              x.beginPath()
              x.moveTo(128, yAt(t))
              x.quadraticCurveTo(128 + sd * hw(t + 0.06) * 0.55, yAt(t + 0.07), 128 + sd * hw(t + 0.14) * 0.97, yAt(t + 0.2))
              x.stroke()
            })
          }
          const lr = mulberry(31)
          for (let i = 0; i < 1400; i++) {
            const v = lr() > 0.5 ? 255 : 20
            x.fillStyle = `rgba(${v},${v},${v},0.04)`
            x.fillRect(lr() * 256, lr() * 512, 2, 2)
          }
          x.restore()
          const t = new THREE.CanvasTexture(c)
          t.colorSpace = THREE.SRGBColorSpace
          t.anisotropy = 4
          return t
        })(),
      )
      const leafGeo = new THREE.PlaneGeometry(0.062, 0.1, 4, 8)
      leafGeo.translate(0, 0.05, 0) // base at the origin, tip along +Y
      const lp = leafGeo.attributes.position
      for (let i = 0; i < lp.count; i++) {
        const nx = lp.getX(i) / 0.031
        const v = lp.getY(i) / 0.1
        const prof = Math.pow(Math.sin(Math.PI * Math.pow(Math.min(Math.max(v, 0), 1), 0.72)), 0.85)
        lp.setZ(i, 0.012 * Math.abs(nx) * prof - 0.034 * v * v + 0.002 * Math.sin(v * 9)) // midrib fold, tip droop, tiny wave
      }
      leafGeo.computeVertexNormals()
      const NL = lo ? 5 : 9
      const leaves = new THREE.InstancedMesh(
        leafGeo,
        std(0xffffff, { roughness: 0.58, side: THREE.DoubleSide, map: leafTex, alphaTest: 0.45 }),
        NL,
      )
      leaves.frustumCulled = false
      const LC = [0xffffff, 0xe6f0d8, 0xd2e0c0]
      const lm = new THREE.Matrix4()
      const LX = new THREE.Vector3()
      const LY = new THREE.Vector3()
      const LZ = new THREE.Vector3()
      for (let i = 0; i < NL; i++) {
        const a = (i / NL) * 6.2832 + rs() * 0.5
        LY.set(Math.cos(a) * 0.82, -(0.32 + rs() * 0.2), Math.sin(a) * 0.82).normalize() // outward + down
        LZ.copy(_up).addScaledVector(LY, -LY.y).normalize() // leaf top face points up
        LX.crossVectors(LY, LZ)
        lm.makeBasis(LX, LY, LZ)
        lm.scale(_d.setScalar(0.85 + rs() * 0.35))
        lm.setPosition(Math.cos(a) * 0.045, 0.18 + rs() * 0.012, Math.sin(a) * 0.045)
        leaves.setMatrixAt(i, lm)
        leaves.setColorAt(i, _c.setHex(LC[i % 3]))
      }
      vg.add(stems, heads, leaves)
    }

    /* Santal candle on a travertine tray + ring dish with gold bracelet */
    {
      const cx = -0.2
      const cz = 0.1
      const trayG = new THREE.ExtrudeGeometry(roundRect(0.22, 0.15, 0.02), { depth: 0.014, bevelEnabled: false, curveSegments: 6 })
      trayG.rotateX(-Math.PI / 2)
      place(new THREE.Mesh(trayG, std(0xe3d3c0, { roughness: 0.55 })), cx, TY, cz, gift)
      const jy = TY + 0.014
      place(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.062, 24, 1, true), M.glass), cx - 0.02, jy + 0.031, cz, gift)
      place(
        new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.05, 20), std(0xfdf3e2, { roughness: 0.6, emissive: 0xffa860, emissiveIntensity: 0.22 })),
        cx - 0.02, jy + 0.027, cz, gift,
      )
      const santal = lab(256, 128, (x) => {
        x.fillStyle = '#f6efe2'
        x.fillRect(0, 0, 256, 128)
        x.fillStyle = '#2a2a2a'
        x.font = '700 34px "Times New Roman", serif'
        x.fillText('SANTAL', 128, 50)
        x.font = '16px Arial, sans-serif'
        x.fillText('LE LABO', 128, 82)
        x.font = '11px Arial, sans-serif'
        x.fillText('NEW YORK', 128, 102)
      })
      place(
        new THREE.Mesh(new THREE.CylinderGeometry(0.0405, 0.0405, 0.045, 20, 1, true, -0.7, 1.4), new THREE.MeshStandardMaterial({ map: santal, roughness: 0.8 })),
        cx - 0.02, jy + 0.028, cz, gift,
      )
      flame(gift, cx - 0.02, jy + 0.056, cz, 0.016, 0.034, 3.1)
      place(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.01, 18), std(0xe9dccd, { roughness: 0.4 })), cx + 0.065, jy + 0.005, cz, gift)
      const br = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 6, 20), M.brass)
      br.rotation.x = -HP
      place(br, cx + 0.065, jy + 0.012, cz, gift)
    }
    {
      const dyson = buildDyson(tier)
      dyson.name = 'dyson'
      dyson.position.set(-1.02, TY, 0)
      const canon = buildCanon(tier, redraws)
      canon.name = 'canon'
      canon.position.set(0.06, TY, 0)
      gift.add(dyson, canon)
    }
    {
      const bk = new THREE.Group()
      bk.name = 'basket'
      bk.position.set(0.4, TY, 0)
      gift.add(bk)

      const low = tier === 'low'
      const SX = 1.12 // oval basket
      const SZ = 0.84
      const rs = mulberry(88)
      const V3 = (x, y, z) => new THREE.Vector3(x, y, z)

      /* ---- materials ---- */
      const wickerM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, emissive: 0x2a1406, emissiveIntensity: 0.25 })
      const bodyM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, emissive: 0x1c0e0a, emissiveIntensity: 0.2 })
      const glossM = low
        ? bodyM
        : new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.08, emissive: 0x200c0c, emissiveIntensity: 0.22 })
      const goldM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.2, metalness: 0.9, emissive: 0x6a3a28, emissiveIntensity: 0.35 })
      const paperM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide, emissive: 0x2a1818, emissiveIntensity: 0.25 })

      const W = [] // wicker
      const B = [] // matte bodies
      const GL = [] // glossy
      const GD = [] // metals
      const PA = [] // paper
      const LBL = [] // labels

      /* ---- placement helpers ---- */
      const base = new THREE.Matrix4()
      const local = new THREE.Matrix4()
      const eu = new THREE.Euler()
      const qt = new THREE.Quaternion()
      const at = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) =>
        base.compose(V3(x, y, z), qt.setFromEuler(eu.set(rx, ry, rz)), V3(1, 1, 1))
      const part = (list, geo, hex, p = NO, r = NO, s = [1, 1, 1]) => {
        const g = geo.index ? geo.toNonIndexed() : geo.clone()
        local.compose(V3(...p), qt.setFromEuler(eu.set(...r)), V3(...s))
        g.applyMatrix4(local.premultiply(base))
        list.push([g, hex])
      }
      // bevelled cylinder, origin at its bottom
      const rc = (r, h, b = 0.0025) =>
        new THREE.LatheGeometry(
          [[0.0001, 0], [r - b, 0], [r, b], [r, h - b], [r - b, h], [0.0001, h]].map(([a, c]) => new THREE.Vector2(a, c)),
          low ? 16 : 28,
        )
      const rbox = (w, h, d, r = 0.003) => new RoundedBoxGeometry(w, h, d, 2, r)
      const tube = (pts, r, seg = 40, rad = 6, closed = false) =>
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), seg, r, rad, closed)

      /* ---- label atlas (4x4) ---- */
      const LABELS = []
      const label = (w, h, fn) => LABELS.push({ w, h, fn }) - 1
      const txt = (x, s, px, py, font, color = '#2a1a14') => {
        x.font = font
        x.fillStyle = color
        x.textAlign = 'center'
        x.textBaseline = 'middle'
        x.fillText(s, px, py)
      }
      const ctMark = (x, cx, cy, s) => {
        x.fillStyle = '#2b160f'
        x.beginPath()
        x.moveTo(cx, cy - s); x.lineTo(cx + s * 0.55, cy); x.lineTo(cx, cy + s); x.lineTo(cx - s * 0.55, cy)
        x.closePath(); x.fill()
        txt(x, 'C', cx - s * 0.1, cy, `600 ${s * 0.8}px "Times New Roman", serif`, '#e8c48a')
        txt(x, 'T', cx + s * 0.14, cy + s * 0.12, `600 ${s * 0.6}px "Times New Roman", serif`, '#e8c48a')
      }
      const L = {
        rare: label(100, 150, (x) => txt(x, 'Rare Beauty', 50, 38, '500 15px Arial, sans-serif')),
        dior: label(85, 120, (x) => {
          const cols = ['#d9a58c', '#bd7d68', '#9d5a49', '#7c3f33', '#6a3128', '#43201b']
          cols.forEach((c, i) => {
            x.fillStyle = c
            x.fillRect(8 + (i % 2) * 36, 8 + Math.floor(i / 2) * 36, 33, 33)
          })
          x.shadowColor = 'rgba(0,0,0,0.6)'; x.shadowBlur = 3
          txt(x, 'DIOR', 42, 68, '400 27px "Times New Roman", serif', '#fff1e4')
        }),
        found: label(80, 100, (x) => {
          txt(x, 'Charlotte Tilbury', 40, 12, 'italic 10px "Times New Roman", serif')
          txt(x, 'AIRBRUSH', 40, 27, '700 13px Arial, sans-serif')
          txt(x, 'FLAWLESS', 40, 41, '700 13px Arial, sans-serif')
          txt(x, 'FOUNDATION', 40, 54, '600 9px Arial, sans-serif')
          ctMark(x, 40, 80, 17)
        }),
        lan: label(60, 100, (x) => {
          txt(x, 'LANEIGE', 30, 25, '700 12px Arial, sans-serif', '#fff')
          txt(x, 'Lip Glowy Balm', 30, 52, '7px Arial, sans-serif', '#fff')
          txt(x, 'BERRY', 30, 80, '700 7px Arial, sans-serif', '#fff')
        }),
        miss: label(100, 70, (x) => {
          x.fillStyle = '#fffaf6'; x.fillRect(2, 2, 96, 66)
          x.strokeStyle = '#2a1a1a'; x.strokeRect(6, 6, 88, 58)
          txt(x, 'Miss Dior', 50, 30, 'italic 21px "Times New Roman", serif')
          txt(x, 'EAU DE PARFUM', 50, 50, '7px Arial, sans-serif')
        }),
        piece: label(50, 120, (x) => {
          x.translate(25, 60); x.rotate(-Math.PI / 2)
          txt(x, 'pièce', 0, 0, '400 42px "Times New Roman", serif', '#2a1a1e')
        }),
        milk: label(80, 70, (x) => {
          txt(x, 'Milk', 40, 27, '700 34px Arial, sans-serif', '#fff')
          txt(x, 'MAKEUP', 40, 54, '700 12px Arial, sans-serif', '#fff')
        }),
        gloss: label(40, 110, (x) => {
          x.translate(20, 55); x.rotate(-Math.PI / 2)
          txt(x, 'Glossier.', 0, 0, '700 19px Arial, sans-serif', '#1d1616')
        }),
        tarte: label(60, 80, (x) => {
          txt(x, 'tarte', 30, 28, '600 21px Arial, sans-serif', '#4a2a22')
          txt(x, 'shape tape', 30, 52, '8px Arial, sans-serif', '#4a2a22')
        }),
        chevron: label(120, 50, (x) => {
          x.fillStyle = '#f6eefb'; x.fillRect(0, 0, 120, 50)
          x.strokeStyle = '#6b3fa0'; x.lineWidth = 5
          for (let r = -1; r < 5; r++) {
            x.beginPath()
            for (let k = 0; k <= 12; k++) x[k ? 'lineTo' : 'moveTo'](k * 10, r * 12 + (k % 2 ? 10 : 0) + 4)
            x.stroke()
          }
        }),
        ct: label(100, 100, (x) => {
          x.strokeStyle = '#e2b877'; x.lineWidth = 1.5
          x.beginPath(); x.moveTo(50, 6); x.lineTo(50, 94); x.stroke()
          x.fillStyle = '#e2b877'
          x.beginPath(); x.moveTo(50, 24); x.lineTo(67, 50); x.lineTo(50, 76); x.lineTo(33, 50); x.fill()
          ctMark(x, 50, 50, 19)
        }),
        blush: label(100, 100, (x) => {
          x.strokeStyle = 'rgba(255,215,215,0.7)'; x.lineWidth = 2
          for (let k = 0; k < 10; k++) {
            x.save(); x.translate(50, 50); x.rotate((k / 10) * 6.283)
            x.beginPath(); x.ellipse(0, -23, 9, 19, 0, 0, 6.283); x.stroke(); x.restore()
          }
          txt(x, 'CD', 50, 50, '600 17px "Times New Roman", serif', '#ffe3e0')
        }),
        ysl: label(60, 60, (x) => txt(x, 'YSL', 30, 31, '600 26px "Times New Roman", serif', '#2a1c0c')),
        dtext: label(30, 110, (x) => {
          x.translate(15, 55); x.rotate(-Math.PI / 2)
          txt(x, 'Dior', 0, 0, '400 22px "Times New Roman", serif', '#fff0e6')
        }),
      }
      const AS = low ? 512 : 1024
      const atlasTex = lab(AS, AS, (x) => {
        LABELS.forEach((c, i) => {
          x.save()
          x.translate((i % 4) * (AS / 4), Math.floor(i / 4) * (AS / 4))
          x.beginPath(); x.rect(0, 0, AS / 4, AS / 4); x.clip()
          x.scale(AS / 4 / c.w, AS / 4 / c.h)
          c.fn(x)
          x.restore()
        })
      })
      atlasTex.anisotropy = 8
      const remap = (g, i) => {
        const uv = g.attributes.uv
        for (let k = 0; k < uv.count; k++) uv.setXY(k, ((i % 4) + uv.getX(k)) / 4, 1 - (Math.floor(i / 4) + 1 - uv.getY(k)) / 4)
        return g
      }
      const flat = (i, w, h, p, r) => part(LBL, remap(new THREE.PlaneGeometry(w, h), i), 0xffffff, p, r)
      const wrap = (i, r, h, p, arc = 2.1) =>
        part(LBL, remap(new THREE.CylinderGeometry(r + 0.0005, r + 0.0005, h, 20, 1, true, -arc / 2, arc), i), 0xffffff, p)

      /* ---- wicker basket: woven strands + stakes + braided handle ---- */
      at()
      const radiusAt = (y) => 0.122 + 0.048 * Math.sin((y / 0.11) * 1.45)
      const WC = [0xc98f55, 0xb57a42, 0xd6a066, 0xa96e3a]
      const ROWS = low ? 8 : 12
      for (let row = 0; row < ROWS; row++) {
        const y = 0.007 + (row / (ROWS - 1)) * 0.098
        const pts = []
        const N = 120
        for (let i = 0; i < N; i++) {
          const a = (i / N) * Math.PI * 2
          const r = radiusAt(y) * (1 + 0.028 * Math.sin(a * 30 + row * Math.PI))
          pts.push(V3(Math.cos(a) * r * SX, y, Math.sin(a) * r * SZ))
        }
        part(W, tube(pts, low ? 0.0052 : 0.0043, low ? 120 : 200, 5, true), WC[row % 4])
      }
      for (let i = 0; i < 30; i++) {
        const a = ((i + 0.5) / 30) * Math.PI * 2
        const pts = [0.004, 0.035, 0.07, 0.11].map((y) => V3(Math.cos(a) * radiusAt(y) * SX, y, Math.sin(a) * radiusAt(y) * SZ))
        part(W, tube(pts, 0.0032, 12, 5), 0xb98048)
      }
      // dark inner liner
      part(W, new THREE.LatheGeometry([[0.001, 0.004], [0.117, 0.005], [0.15, 0.04], [0.164, 0.108]].map(([r, y]) => new THREE.Vector2(r, y)), 48), 0x8a5a30, NO, NO, [SX, 1, SZ])
      // braided rim + handle
      const braid = (center, steps, off, turns, r, closed) => {
        for (let s = 0; s < 3; s++) {
          const pts = []
          for (let i = 0; i < steps + (closed ? 0 : 1); i++) {
            const t = i / steps
            const { p, n } = center(t)
            const ph = t * turns * Math.PI * 2 + (s * Math.PI * 2) / 3
            pts.push(p.addScaledVector(n, Math.cos(ph) * off).add(V3(0, 0, Math.sin(ph) * off)))
          }
          part(W, tube(pts, r, low ? steps : steps * 2, 5, closed), WC[s])
        }
      }
      braid((t) => {
        const a = t * Math.PI * 2
        return { p: V3(Math.cos(a) * 0.17 * SX, 0.11, Math.sin(a) * 0.17 * SZ), n: V3(0, 1, 0) }
      }, 144, 0.0055, 24, 0.0048, true)
      braid((t) => {
        const a = Math.PI * (1 - t)
        return { p: V3(Math.cos(a) * 0.184, 0.1 + Math.sin(a) * 0.305, -0.03), n: V3(Math.cos(a), Math.sin(a), 0) }
      }, 110, 0.0065, 11, 0.0056, false)

      /* ---- lace trim with real holes ---- */
      const laceTex = lab(256, 64, (x) => {
        x.fillStyle = '#fff8ee'
        x.fillRect(0, 0, 256, 44)
        for (let i = 0; i <= 8; i++) { x.beginPath(); x.arc(i * 32, 42, 17, 0, 6.2832); x.fill() }
        x.globalCompositeOperation = 'destination-out'
        const hole = (px, py, r) => { x.beginPath(); x.arc(px, py, r, 0, 6.2832); x.fill() }
        for (let i = 0; i <= 8; i++) {
          const cx = i * 32
          hole(cx, 44, 3.4)
          for (let k = 0; k < 7; k++) hole(cx + Math.cos((k / 7) * 6.283) * 9.5, 44 + Math.sin((k / 7) * 6.283) * 9.5, 2.1)
          hole(cx + 16, 20, 4)
          for (let k = 0; k < 4; k++) hole(cx + k * 8, 7, 1.8)
        }
        x.globalCompositeOperation = 'source-over'
      })
      laceTex.wrapS = THREE.RepeatWrapping
      laceTex.repeat.set(6, 1)
      const laceGeo = new THREE.CylinderGeometry(0.174, 0.184, 0.048, 120, 1, true)
      {
        const p = laceGeo.attributes.position
        for (let i = 0; i < p.count; i++) {
          const a = Math.atan2(p.getZ(i), p.getX(i))
          const k = 1 + (p.getY(i) < 0 ? 0.022 * Math.sin(a * 34) : 0)
          p.setXYZ(i, p.getX(i) * k * SX, p.getY(i), p.getZ(i) * k * SZ)
        }
        laceGeo.computeVertexNormals()
      }
      const lace = new THREE.Mesh(laceGeo, new THREE.MeshStandardMaterial({ map: laceTex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x3a2e24, emissiveIntensity: 0.35 }))
      lace.position.y = 0.092
      bk.add(lace)

      /* ---- filler: tissue bed, back sheets, shredded paper ---- */
      at()
      part(PA, new THREE.SphereGeometry(1, 24, 12), 0xf3c5cc, [0, 0.062, 0], NO, [0.17, 0.024, 0.122])
      ;[[-0.11, 0.2, -0.105, 0.45, 0xfbeee8], [-0.04, 0.19, -0.11, 0.1, 0xf6cdd4], [0.07, 0.185, -0.108, -0.2, 0xfdf3ee], [0.13, 0.17, -0.085, -0.55, 0xf5c8d0]].forEach(([sx, sy, sz, rz, c], n) => {
        const g = new THREE.PlaneGeometry(0.13, 0.17, 10, 8)
        const p = g.attributes.position
        for (let i = 0; i < p.count; i++) {
          const x = p.getX(i)
          const y = p.getY(i)
          p.setZ(i, 0.007 * Math.sin(x * 120 + y * 40 + n) + 0.004 * Math.sin(y * 150))
          if (y > 0.084) p.setY(i, y - Math.abs(Math.sin(x * 70 + n)) * 0.022)
        }
        g.computeVertexNormals()
        part(PA, g, c, [sx, sy, sz], [-0.12, 0, rz])
      })
      const shred = new THREE.BoxGeometry(0.03, 0.0012, 0.0045)
      for (let i = 0; i < (low ? 60 : 150); i++) {
        const a = rs() * 6.283
        const r = Math.sqrt(rs())
        part(PA, shred, rs() > 0.5 ? 0xf6d0d6 : 0xfdeee6, [Math.cos(a) * r * 0.17, 0.078 + rs() * 0.012, Math.sin(a) * r * 0.12], [rs() - 0.5, rs() * 6, rs() - 0.5])
      }

      /* ---- products, back row ---- */
      const GOLD = 0xe6b48c
      at(-0.052, 0.07, -0.068, -0.08, 0.1, 0.06) // Rare Beauty box
      part(B, rbox(0.1, 0.17, 0.018, 0.002), 0xeac6a4, [0, 0.085, 0])
      flat(L.rare, 0.098, 0.165, [0, 0.085, 0.0095])

      at(0.026, 0.075, -0.058, -0.1, -0.03, -0.03) // Dior palette
      part(GD, rbox(0.09, 0.128, 0.012, 0.004), 0xdcd2cc, [0, 0.07, 0])
      part(B, rbox(0.083, 0.12, 0.004, 0.001), 0xc9a692, [0, 0.07, 0.0055])
      flat(L.dior, 0.082, 0.116, [0, 0.07, 0.008])

      at(0.09, 0.075, -0.035, -0.06, -0.1, -0.05) // CT foundation
      part(GL, rc(0.026, 0.115, 0.006), 0xe2bb98)
      part(GD, rc(0.0265, 0.008), GOLD, [0, 0.112, 0])
      part(GD, makeFlutedGeo(0.023, 0.05, 30, 0.035), GOLD, [0, 0.145, 0])
      part(GD, rc(0.0228, 0.004, 0.0015), GOLD, [0, 0.167, 0])
      wrap(L.found, 0.026, 0.082, [0, 0.058, 0])

      at(0.132, 0.085, -0.032, -0.04, -0.2, -0.16) // Laneige tube
      part(GL, new THREE.CylinderGeometry(0.019, 0.013, 0.1, 24), 0xee5f86, [0, 0.06, 0], NO, [1, 1, 0.6])
      part(GL, rbox(0.036, 0.012, 0.005, 0.002), 0xee5f86, [0, 0.115, 0])
      flat(L.lan, 0.027, 0.065, [0, 0.063, 0.0123], [-0.04, 0, 0])

      /* ---- middle row ---- */
      at(-0.088, 0.072, -0.018, -0.08, 0.15, 0.2) // Dior rose-gold tube
      part(B, rbox(0.027, 0.09, 0.022, 0.006), 0xd89a88, [0, 0.045, 0])
      part(GD, rbox(0.028, 0.055, 0.023, 0.006), GOLD, [0, 0.118, 0])
      flat(L.dtext, 0.016, 0.062, [0, 0.045, 0.0114])

      at(-0.056, 0.074, -0.006, -0.08, 0, 0.09) // red gloss, heart cap
      part(GL, rc(0.0125, 0.092, 0.004), 0xa8283a)
      part(GD, rc(0.01, 0.014), 0xd8d4d6, [0, 0.092, 0])
      ;[-1, 1].forEach((s) => part(GD, new THREE.SphereGeometry(0.0095, 16, 12), 0xe9d0d4, [s * 0.0065, 0.118, 0], NO, [1, 1, 0.6]))
      part(GD, new THREE.ConeGeometry(0.0142, 0.018, 20), 0xe9d0d4, [0, 0.108, 0], [Math.PI, 0, 0], [1, 1, 0.55])

      at(-0.022, 0.074, -0.004, -0.08, 0.05, 0.02) // YSL
      part(GL, rbox(0.027, 0.072, 0.022, 0.004), 0xc2575a, [0, 0.036, 0])
      part(GD, rbox(0.028, 0.054, 0.023, 0.002), 0xe8bd62, [0, 0.1, 0])
      flat(L.ysl, 0.024, 0.024, [0, 0.103, 0.0119])

      at(0.018, 0.074, 0.008, -0.1, -0.05, -0.02) // pièce
      part(GL, rbox(0.033, 0.09, 0.027, 0.007), 0xd89aa0, [0, 0.045, 0])
      part(GL, rbox(0.032, 0.042, 0.026, 0.003), 0xc3b3dc, [0, 0.112, 0])
      flat(L.piece, 0.027, 0.08, [0, 0.046, 0.0139])

      ;[[0.047, -0.012, -0.1, 0x151012, 0.13], [0.062, 0.014, -0.26, 0x2a1714, 0.125], [-0.072, 0.012, 0.22, 0x1a1012, 0.095], [0.04, 0.03, -0.04, 0xb9776a, 0.1]].forEach(([px, pz, rz, c, h]) => {
        at(px, 0.074, pz, -0.1, 0, rz) // pencils + mascara
        part(GL, rc(0.0055, h), c)
        part(GD, rc(0.0058, 0.018, 0.001), GOLD, [0, h * 0.62, 0])
      })

      /* ---- perfume ---- */
      at(0.126, 0.07, 0.034, -0.06, -0.35, -0.05)
      part(GD, rc(0.012, 0.016), 0xe4e0e2, [0, 0.082, 0])
      part(GD, new THREE.SphereGeometry(0.017, 20, 14), 0xe4e0e2, [0, 0.108, 0], NO, [1, 0.8, 1])
      const bottleM = new THREE.MeshPhysicalMaterial({ color: 0xf6b4be, roughness: 0.04, transparent: true, opacity: 0.62, clearcoat: 1, depthWrite: false, emissive: 0x5a2630, emissiveIntensity: 0.4 })
      const bottle = new THREE.Mesh(rbox(0.074, 0.082, 0.04, 0.01), bottleM)
      bottle.position.set(0, 0.041, 0).applyMatrix4(base)
      bottle.quaternion.setFromRotationMatrix(base)
      bk.add(bottle)
      flat(L.miss, 0.05, 0.035, [0, 0.04, 0.0208])

      /* ---- front row ---- */
      at(-0.108, 0.09, 0.056, -0.05, 0.3, 0.12) // open blush compact
      part(GL, rbox(0.078, 0.058, 0.016, 0.014), 0x4a201a, [0, 0.016, 0], [-0.35, 0, 0])
      part(GD, new THREE.TorusGeometry(0.027, 0.0022, 8, 36), GOLD, [0, 0.019, 0.0088], [-0.35, 0, 0], [1.15, 0.9, 1])
      part(B, new THREE.CircleGeometry(0.0265, 36), 0xd4656f, [0, 0.019, 0.009], [-0.35, 0, 0], [1.15, 0.9, 1])
      flat(L.blush, 0.046, 0.038, [0, 0.0192, 0.0096], [-0.35, 0, 0])
      part(GL, rbox(0.078, 0.052, 0.008, 0.012), 0x3a1812, [0, 0.067, -0.032], [-0.15, 0, 0])
      part(GD, new THREE.PlaneGeometry(0.064, 0.04), 0xcfc0bc, [0, 0.067, -0.0274], [-0.15, 0, 0])

      at(-0.042, 0.103, 0.092, 1.08, 0, 0.18) // CT compact
      part(GL, new THREE.SphereGeometry(0.041, 32, 16), 0x4a1c14, NO, NO, [1, 0.28, 1])
      part(GD, new THREE.TorusGeometry(0.0405, 0.0014, 8, 40), GOLD, NO, [HP, 0, 0])
      flat(L.ct, 0.048, 0.048, [0, 0.0122, 0], [-HP, 0, 0])

      at(0.002, 0.07, 0.074, -0.14, 0, 0.07) // rose-gold lipstick
      part(GD, rc(0.0115, 0.048), GOLD)
      part(GD, rc(0.0122, 0.006, 0.001), 0xf4d2b8, [0, 0.047, 0])
      part(GD, rc(0.0105, 0.038), GOLD, [0, 0.053, 0])

      at(0.03, 0.066, 0.1, -0.1, 0, -0.02) // Milk stick
      part(GL, rc(0.021, 0.056, 0.005), 0xc98e92)
      part(GL, rc(0.0195, 0.03, 0.006), 0xe4c2c4, [0, 0.057, 0])
      wrap(L.milk, 0.021, 0.036, [0, 0.03, 0])

      at(0.062, 0.071, 0.092, -0.14, -0.1, -0.3) // Glossier
      part(B, rc(0.0155, 0.084, 0.005), 0xf0d2c8)
      part(B, rc(0.014, 0.028, 0.006), 0xe8bfb2, [0, 0.083, 0])
      wrap(L.gloss, 0.0155, 0.07, [0, 0.043, 0])

      at(0.098, 0.074, 0.074, -0.12, -0.2, -0.34) // Tarte
      part(B, rc(0.0165, 0.064, 0.004), 0xe3b896)
      part(GD, rc(0.017, 0.03, 0.002), 0xdccbe8, [0, 0.065, 0])
      wrap(L.tarte, 0.0165, 0.05, [0, 0.032, 0])
      wrap(L.chevron, 0.017, 0.026, [0, 0.08, 0], 3.6)

      /* ---- roses ---- */
      const ROSES = [
        [-0.128, 0.232, -0.018, 0.9, 0xf4a9bd], [-0.162, 0.19, -0.012, 0.74, 0xee93ac], [-0.112, 0.197, -0.028, 0.66, 0xf8bfcd],
        [0.148, 0.155, -0.062, 0.6, 0xf2a2b7],
      ]
      const roses = new THREE.InstancedMesh(roseGeo, M.rose, ROSES.length)
      ROSES.forEach(([x, y, z, s, c], i) => {
        _d.set(-0.08, 0.48, 0.87).normalize()
        _o.position.set(x, y, z)
        _o.quaternion.setFromUnitVectors(_up, _d)
        _o.rotateY(i * 1.7)
        _o.scale.setScalar(s * 0.9)
        _o.updateMatrix()
        roses.setMatrixAt(i, _o.matrix)
        roses.setColorAt(i, _c.setHex(c))
      })
      bk.add(roses)

      /* ---- baby's breath: tiny blossoms on real stems ---- */
      const SPRIGS = [
        [-0.15, 0.255, -0.06, 0.044], [-0.19, 0.16, -0.03, 0.028], [-0.085, 0.245, -0.085, 0.032],
        [0.07, 0.202, -0.098, 0.038], [0.148, 0.19, -0.075, 0.034],
      ]
      const per = low ? 45 : tier === 'mid' ? 75 : 110
      const bloomM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, emissive: 0x6a5a50, emissiveIntensity: 0.4 })
      const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), bloomM, SPRIGS.length * per)
      const stemPts = []
      let bi = 0
      SPRIGS.forEach(([cx, cy, cz, r]) => {
        for (let i = 0; i < per; i++) {
          _d.set(rs() - 0.5, rs() - 0.5, rs() - 0.5).normalize().multiplyScalar(r * Math.cbrt(rs()))
          _o.position.set(cx + _d.x, cy + _d.y * 0.85, cz + _d.z * 0.7)
          _o.rotation.set(rs() * 3, rs() * 3, 0)
          _o.scale.setScalar(0.0022 + rs() * 0.0018)
          _o.updateMatrix()
          blooms.setMatrixAt(bi, _o.matrix)
          blooms.setColorAt(bi++, _c.setHex(rs() > 0.75 ? 0xf8d8d8 : 0xfff6ea))
          if (i % 3 === 0) stemPts.push(cx * 0.65, 0.075, cz * 0.6, cx, cy - r * 0.5, cz, cx, cy - r * 0.5, cz, _o.position.x, _o.position.y, _o.position.z)
        }
      })
      bk.add(blooms)
      bk.add(
        new THREE.LineSegments(
          new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(stemPts, 3)),
          new THREE.LineBasicMaterial({ color: 0x7a8260 }),
        ),
      )

      /* ---- satin ribbons with long tails ---- */
      const satinM = new THREE.MeshPhysicalMaterial({ color: 0xf6bcc8, roughness: 0.26, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.25, emissive: 0x9a5060, emissiveIntensity: 0.22, side: THREE.DoubleSide })
      const tail = (pts, w = 0.019) =>
        bk.add(new THREE.Mesh(ribbonStrip(pts.map((p) => V3(...p)), (t) => w * (0.7 + 0.45 * t), (t, d) => d.set(1, 0, 0.5 * Math.sin(t * 7)).normalize(), 30, 0.012), satinM))
      // handle bow
      const hb = bow(0.075, satinM)
      hb.position.set(0.158, 0.288, 0.0)
      hb.rotation.set(0, -0.15, -0.22)
      bk.add(hb)
      tail([[0.152, 0.285, 0.002], [0.148, 0.22, 0.02], [0.17, 0.17, 0.04], [0.162, 0.1, 0.12], [0.185, 0.03, 0.15]])
      tail([[0.164, 0.285, 0.002], [0.2, 0.225, 0.015], [0.215, 0.15, 0.06], [0.235, 0.09, 0.09]])
      // front bow
      const fb = bow(0.082, satinM)
      fb.position.set(0.045, 0.087, 0.172)
      fb.rotation.z = -0.05
      bk.add(fb)
      tail([[0.035, 0.08, 0.174], [0.012, 0.05, 0.184], [0.025, 0.018, 0.19], [-0.005, 0.003, 0.215]])
      tail([[0.055, 0.08, 0.174], [0.092, 0.048, 0.186], [0.088, 0.016, 0.196], [0.125, 0.003, 0.212]])

      /* ---- merge ---- */
      const mergeInto = (list, mat) => bk.add(new THREE.Mesh(bake(list), mat))
      mergeInto(W, wickerM)
      mergeInto(B, bodyM)
      mergeInto(GL, glossM)
      mergeInto(GD, goldM)
      mergeInto(PA, paperM)
      mergeInto(LBL, new THREE.MeshStandardMaterial({ map: atlasTex, vertexColors: true, alphaTest: 0.35, roughness: 0.4, emissive: 0x1a100c, emissiveIntensity: 0.25 }))
      ;[W, B, GL, GD, PA, LBL].forEach((l) => l.forEach(([g]) => g.dispose()))

      // warm "window sun" para sa basket (high tier lang)
      if (tier === 'high') {
        const sun = new THREE.PointLight(0xffd2a8, 0.35, 1.3, 2)
        sun.position.set(-0.35, 0.5, 0.4)
        bk.add(sun)
      }
    }
    /* birthday letters: envelopes in one brass holder */
    {
      const hd = new THREE.Group()
      hd.position.set(0.67, TY, 0)
      gift.add(hd)
      const BR = 0xc9a24a
      const holder = [
        [P.box, BR, [0, 0.006, 0], NO, [0.14, 0.012, 0.075]],
        [P.box, BR, [0, 0.056, -0.035], NO, [0.14, 0.1, 0.006]],
        [P.box, BR, [-0.07, 0.037, 0], NO, [0.006, 0.05, 0.075]],
        [P.box, BR, [0.07, 0.037, 0], NO, [0.006, 0.05, 0.075]],
      ]
      const flapG = new THREE.ShapeGeometry(
        new THREE.Shape().moveTo(-0.055, 0.0375).lineTo(0.055, 0.0375).lineTo(0, -0.002).closePath(),
      )
      const COLS = [0xf8d3db, 0xf9d9e0, 0xf7cdd6, 0xfadbe2, 0xf8d0d9, 0xf9d6de]
      const FLC = [0xfde6ea, 0xfee9ed, 0xfce1e6, 0xfeeaee, 0xfde4e9, 0xfee8ec]
      const env = []
      COLS.forEach((c, i) => {
        const z = -0.025 + i * 0.0085
        env.push([P.box, c, [0, 0.05, z], [-0.12, 0, 0], [0.11, 0.075, 0.003]])
        if (i < COLS.length - 1) env.push([flapG, FLC[i], [0, 0.05, z + 0.0017], [-0.12, 0, 0], [1, 1, 1]])
      })
      const zf = -0.025 + 5 * 0.0085

      hd.add(new THREE.Mesh(bake(env), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, emissive: 0xf8cdd6, emissiveIntensity: 0.3 })))
      bakeTo(hd, [null, holder], 0, 0, 0)
      // front envelope: drawn exactly like the overlay (same colours, V-lines, scalloped lace)
      const envFront = lab(512, 342, (x, w, h) => {
        x.save()
        x.scale(w / 300, h / 200)
        x.fillStyle = '#f9cfd8'
        x.fillRect(0, 0, 300, 200)
        x.fillStyle = '#fbdce3'
        x.beginPath()
        x.moveTo(0, 200); x.lineTo(150, 100); x.lineTo(300, 200)
        x.fill()
        x.strokeStyle = '#f0b4c2'
        x.lineWidth = 1.2
        x.beginPath()
        x.moveTo(0, 200); x.lineTo(150, 100); x.lineTo(300, 200)
        x.moveTo(0, 0); x.lineTo(150, 108); x.lineTo(0, 200)
        x.moveTo(300, 0); x.lineTo(150, 108); x.lineTo(300, 200)
        x.stroke()
        x.strokeRect(9, 9, 282, 182)
        const dots = []
        for (let i = 1; i < 15; i++) {
          const t = i / 15
          dots.push([150 * t - 2.7, 112 * t + 3.6], [300 - 150 * t + 2.7, 112 * t + 3.6])
        }
        x.fillStyle = '#fffdfb'
        dots.forEach(([px, py]) => { x.beginPath(); x.arc(px, py, 7.5, 0, 6.2832); x.fill() })
        x.fillStyle = '#fcdfe5'
        x.beginPath()
        x.moveTo(0, 0); x.lineTo(300, 0); x.lineTo(150, 112)
        x.fill()
        x.strokeStyle = '#fffdfb'
        x.lineWidth = 4
        x.beginPath()
        x.moveTo(0, 0); x.lineTo(150, 112); x.lineTo(300, 0)
        x.stroke()
        x.fillStyle = '#f4c4cf'
        dots.forEach(([px, py]) => { x.beginPath(); x.arc(px, py, 2, 0, 6.2832); x.fill() })
        x.restore()
      })
      const pinTex = tex(new THREE.TextureLoader().load(pinUrl))
      pinTex.colorSpace = THREE.SRGBColorSpace
      pinTex.anisotropy = 4
      const front = new THREE.Group()
      front.position.set(0, 0.05, zf)
      front.rotation.x = -0.12
      front.add(
        new THREE.Mesh(
          new THREE.PlaneGeometry(0.11, 0.075),
          new THREE.MeshBasicMaterial({ map: envFront, color: 0xf0f0f0, toneMapped: false }),
        ).translateZ(0.0033),
      )
      const seal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.0185, 0.0185),
        new THREE.MeshBasicMaterial({ map: pinTex, transparent: true, depthWrite: false, toneMapped: false }),
      )
      seal.position.set(0, -0.003, 0.0038)
      front.add(seal)
      hd.add(front)
    }

    /* ---------- journey: nasa mismong gift table (pinahaba pakaliwa) ---------- */
    {
      const jx = -0.6
      const journey = buildSaddleBag(tier, redraws)
      journey.position.set(jx, TY, 0)
      gift.add(journey)
    }

    // floor gifts
    const floorGift = (gx, gz, w, h, rot) => {  
      const b = cube(M.box, w, h, w * 0.85, gx, h / 2, gz)
      b.rotation.y = rot
      cube(M.ribbon, w * 1.02, h * 1.02, 0.018, 0, 0, 0, b)
      cube(M.ribbon, 0.018, h * 1.02, w * 0.87, 0, 0, 0, b)
      place(bow(0.09), 0, h / 2 + 0.015, 0, b)
    }
    floorGift(2.55, -1.1, 0.3, 0.25, 0.3)
    floorGift(2.85, -1.0, 0.2, 0.18, -0.2)
    floorGift(-1.3, -1.2, 0.26, 0.22, 0.4)

    // (photo collage removed: the wall is now the curtain + balloon backdrop)
    // hanging ribbons
    place(bow(0.1), 2.55, 3.2, -2.55)
    ;[[-1.25, 0.05], [1.4, -0.05]].forEach(([rx, rz]) => {
      const r = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.8), M.ribbon)
      r.rotation.z = rz
      place(r, rx, 3.0, -2.54)
      place(bow(0.08), rx, 3.42, -2.54)
    })

    /* ---- tabletop extras (match the refs) ---- */
    // bows tied on the pillar candles
    ;[[-1.08, -0.64], [1.0, -0.64]].forEach(([hx, hz]) => place(bow(0.04), hx, TOP + 0.33, hz + 0.022))

    // more ribbed glass candles (votive() is defined at the top of build)
    ;[[0.98, 0.04], [1.06, -0.06], [1.04, 0.14]].forEach(([tx, tz], i) => votive(tx, tz, i))

    // wine bottles: punted base, sloped shoulder, foil capsule, wrapped paper label
    const bProf = [[0.001, 0.0], [0.03, 0.0], [0.036, 0.006], [0.0385, 0.02], [0.0385, 0.17], [0.0372, 0.2], [0.032, 0.225], [0.023, 0.247], [0.0165, 0.268], [0.0148, 0.29], [0.0152, 0.322], [0.017, 0.328], [0.001, 0.328]]
    const bottleGeo = new THREE.LatheGeometry(bProf.map(([r, y]) => new THREE.Vector2(r, y)), tier === 'low' ? 20 : 32)
    const labelGeo = new THREE.CylinderGeometry(0.0392, 0.0392, 0.095, 24, 1, true, -0.95, 1.9)
    const capGeo = new THREE.CylinderGeometry(0.0172, 0.0165, 0.07, 18)
    const labelMat = new THREE.MeshStandardMaterial({ map: tex(makeWineLabelTexture()), roughness: 0.75 })
    const bottle = (bx, bz, glassHex, foilHex, ry) => {
      const bg = new THREE.Group()
      const glassM =
        tier === 'low'
          ? std(glassHex, { roughness: 0.15, metalness: 0.2 })
          : new THREE.MeshPhysicalMaterial({ color: glassHex, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 })
      bg.add(new THREE.Mesh(bottleGeo, glassM))
      const lab = new THREE.Mesh(labelGeo, labelMat)
      lab.position.y = 0.105
      bg.add(lab)
      const cap = new THREE.Mesh(capGeo, std(foilHex, { roughness: 0.3, metalness: 0.8 }))
      cap.position.y = 0.294
      bg.add(cap)
      bg.rotation.y = ry
      place(bg, bx, TOP, bz)
      contact(bx, bz, 0.1)
    }
    bottle(-0.42, -0.65, 0x0f1a12, 0x8b1e2d, 0.15)
    bottle(-0.2, -0.7, 0x7d9a5c, 0xe3d9b8, -0.1)


    // polaroids
    const photoMat = std(0x8a7a70, { roughness: 0.8 })
    ;[[-0.45, 0.75, 0.5], [-0.36, 0.8, -0.3]].forEach(([qx, qz, r]) => {
      const pg = new THREE.Group()
      pg.add(new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.11), M.paper))
      const ph = new THREE.Mesh(new THREE.PlaneGeometry(0.075, 0.075), photoMat)
      ph.position.set(0, 0.008, 0.001)
      pg.add(ph)
      pg.rotation.set(-Math.PI / 2, 0, r)
      place(pg, qx, TOP + 0.003, qz)
    })

    // ring dish with two gold rings
    place(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.02, 20), M.plate), -0.35, TOP + 0.01, 0.05)
    ;[-0.012, 0.014].forEach((dx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.003, 8, 16), M.brass)
      ring.rotation.x = -Math.PI / 2
      place(ring, -0.35 + dx, TOP + 0.022, 0.05)
    })
  }

  /* brass candlesticks + pillar candles (left / right) */
  {
    const prof = [[0.045, 0], [0.04, 0.01], [0.012, 0.03], [0.012, 0.18], [0.03, 0.2], [0.032, 0.22], [0.02, 0.226], [0.001, 0.226]]
    const holderGeo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 24)
    ;[[-1.08, -0.64], [1.0, -0.64]].forEach(([hx, hz], i) => {
      const h = new THREE.Mesh(holderGeo, M.brass)
      place(h, hx, TOP, hz)
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.3, 16), M.candleWhite)
      place(c, hx, TOP + 0.226 + 0.15, hz)
      flame(scene, hx, TOP + 0.526, hz, 0.03, 0.06, i * 2.3)
      contact(hx, hz, 0.12)
    })
  }

  /* ribbed glass candles (ref 4) */
  ;[[-1.2, -0.12], [-1.1, -0.22], [-1.27, -0.24]].forEach(([tx, tz], i) => votive(tx, tz, i))

  /* champagne glasses */
  {
    const gp = [[0.04, 0], [0.04, 0.005], [0.006, 0.014], [0.006, 0.1], [0.03, 0.118], [0.042, 0.16], [0.043, 0.2], [0.04, 0.215]]
    const glassGeo = new THREE.LatheGeometry(gp.map(([r, y]) => new THREE.Vector2(r, y)), 28)
    const liqGeo = new THREE.LatheGeometry(
      [[0.001, 0.125], [0.034, 0.145], [0.0405, 0.165], [0.0415, 0.19], [0.001, 0.19]].map(([r, y]) => new THREE.Vector2(r, y)),
      28,
    )
    ;[].forEach(([gx, gz]) => {
      place(new THREE.Mesh(liqGeo, M.champagne), gx, TOP, gz).renderOrder = -1
      place(new THREE.Mesh(glassGeo, M.glass), gx, TOP, gz)
      contact(gx, gz, 0.09)
    })
  }

  /* chocolate strawberries */
  {
    const px = 0.6
    const pz = 0.42
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.014, 40), M.plate)
    place(plate, px, TOP + 0.007, pz)
    const redG = new THREE.SphereGeometry(0.026, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)
    const choG = new THREE.SphereGeometry(0.0272, 14, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)
    const red = new THREE.InstancedMesh(redG, M.berry, 8)
    const cho = new THREE.InstancedMesh(choG, M.choco, 8)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      _o.position.set(px + Math.cos(a) * 0.09, TOP + 0.04, pz + Math.sin(a) * 0.09)
      _o.rotation.set(Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2)
      _o.scale.set(0.9, 1.15, 0.9)
      _o.updateMatrix()
      red.setMatrixAt(i, _o.matrix)
      cho.setMatrixAt(i, _o.matrix)
    }
    scene.add(red, cho)
    contact(px, pz, 0.24)
  }

  /* macarons in a small bowl */
  {
    const mx = 0.12
    const mz = 0.56
    const bowlProf = [[0.001, 0], [0.05, 0.005], [0.085, 0.045], [0.09, 0.06], [0.083, 0.06], [0.078, 0.045], [0.045, 0.012], [0.001, 0.01]]
    place(new THREE.Mesh(new THREE.LatheGeometry(bowlProf.map(([r, y]) => new THREE.Vector2(r, y)), 28), M.plate), mx, TOP, mz)
    const shellG = new THREE.SphereGeometry(0.03, 14, 8)
    const shells = new THREE.InstancedMesh(shellG, M.macaron, 12)
    const fills = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.027, 0.027, 0.008, 14), M.macFill, 6)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2
      const ox = mx + Math.cos(a) * 0.04
      const oz = mz + Math.sin(a) * 0.04
      const oy = TOP + 0.06 + (i % 2) * 0.008
      for (let k = 0; k < 2; k++) {
        _o.position.set(ox, oy + (k ? 0.012 : -0.012), oz)
        _o.rotation.set(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4)
        _o.scale.set(1, 0.4, 1)
        _o.updateMatrix()
        shells.setMatrixAt(i * 2 + k, _o.matrix)
      }
      _o.position.set(ox, oy, oz)
      _o.scale.set(1, 1, 1)
      _o.updateMatrix()
      fills.setMatrixAt(i, _o.matrix)
    }
    scene.add(shells, fills)
    contact(mx, mz, 0.15)
  }
  /* ---------- dinner for two, wine, chocolate strawberries ---------- */
  {
    const ware = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, side: THREE.DoubleSide })
    const foodBump = tex(makeBumpTexture(5, 3))
    const food = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, bumpMap: foodBump, bumpScale: 1.6 })
    const goldM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.85, envMapIntensity: 2 })
    const berryM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25 })
    const redWine = std(0x4a0716, { roughness: 0.06, transparent: true, opacity: 0.94, depthWrite: false, emissive: 0x20040b, emissiveIntensity: 0.35 })
    const whiteWine = std(0xe6d48a, { roughness: 0.06, transparent: true, opacity: 0.7, depthWrite: false, emissive: 0x4a3c10, emissiveIntensity: 0.2 })
    const put = (geo, mat, x, y, z, ry = 0, s = 1) => {
      const m = new THREE.Mesh(geo, mat)
      m.scale.setScalar(s)
      m.rotation.y = ry
      return place(m, x, y, z)
    }

    // wine glass (lathe: foot, thin stem, tulip bowl) + liquid
    const glassGeo = new THREE.LatheGeometry(
      [[0.045, 0], [0.045, 0.004], [0.03, 0.008], [0.004, 0.014], [0.004, 0.1], [0.012, 0.108], [0.03, 0.125], [0.044, 0.15], [0.05, 0.18], [0.048, 0.21], [0.04, 0.235], [0.034, 0.245]].map(([r, y]) => new THREE.Vector2(r, y)),
      32,
    )
    const liqGeo = new THREE.LatheGeometry(
      [[0.001, 0.112], [0.018, 0.118], [0.034, 0.132], [0.042, 0.148], [0.0455, 0.163], [0.0448, 0.1665], [0.001, 0.1665]].map(([r, y]) => new THREE.Vector2(r, y)),
      32,
    )
    const crystal = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.02,
      transparent: true,
      opacity: 0.16,
      envMapIntensity: 2.2,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const wine = (x, z, liq) => {
      put(liqGeo, liq, x, TOP, z).renderOrder = -1 // liquid first, glass over it
      put(glassGeo, crystal, x, TOP, z)
    }

    // one person's setting. dir = +1: sits on the left facing +x, -1: right side facing -x
    const setting = (px, pz, dir, dish, redFirst) => {
      const ry = dir > 0 ? 0 : Math.PI
      put(DN.plate, ware, px, TOP, pz)
      put(dish, food, px, TOP, pz, ry)
      put(DN.fork, goldM, px, TOP + 0.002, pz - dir * 0.2, ry)
      put(DN.knife, goldM, px, TOP + 0.002, pz + dir * 0.2, ry)
      wine(px + dir * 0.2, pz + 0.18, redFirst ? redWine : whiteWine)
      wine(px + dir * 0.18, pz + 0.33, redFirst ? whiteWine : redWine)
      contact(px, pz, 0.24)
    }
    setting(-1.38, 0.2, 1, DN.steak, true)
    setting(1.4, 0.2, -1, DN.pasta, false)

    // side dishes stay with each guest: left = salad + lava cake, right = bread + butter
    put(DN.bowl, ware, -1.15, TOP, 0.74)
    put(DN.salad, food, -1.15, TOP, 0.74)
    put(DN.plate, ware, -0.82, TOP, 0.82, 0, 0.8)
    put(DN.dessert, food, -0.82, TOP, 0.82, 0, 0.8)
    put(DN.plate, ware, 0.95, TOP, 0.72, 0, 0.75)
    put(DN.bread, food, 0.95, TOP, 0.72, 0.4, 0.75)



    // chocolate-dipped strawberries (dark + white, drizzled, green calyx)
    {
      const bx = 0.62
      const bz = 0.38
      put(DN.plate, ware, bx, TOP, bz, 0, 1.05)
      const dark = new THREE.InstancedMesh(DN.berryDark, berryM, 6)
      const wht = new THREE.InstancedMesh(DN.berryWhite, berryM, 5)
      let di = 0
      let wi = 0
      for (let i = 0; i < 11; i++) {
        const inner = i >= 8
        const a = inner ? ((i - 8) / 3) * Math.PI * 2 + 0.5 : (i / 8) * Math.PI * 2
        const r = inner ? 0.025 : 0.085
        _o.position.set(bx + Math.cos(a) * r, TOP + (inner ? 0.05 : 0.03), bz + Math.sin(a) * r)
        _o.rotation.set(0, -a, Math.PI / 2 - (inner ? 0.9 : 0.35))
        _o.scale.setScalar(1.1)
        _o.updateMatrix()
        if (i % 2) wht.setMatrixAt(wi++, _o.matrix)
        else dark.setMatrixAt(di++, _o.matrix)
      }
      scene.add(dark, wht)
      contact(bx, bz, 0.24)
    }
  }
  /* gift boxes with bows + loose bows on the cloth */
  ;[[-1.5, -0.38, 0.18, 0.12], [-1.49, -0.37, 0.12, 0.09]].forEach(([bx, bz, w, h], i) => {
    const y = i === 0 ? 0 : 0.12
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, w * 0.85), M.box)
    place(box, bx, TOP + y + h / 2, bz)
    const rib = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, h * 1.02, 0.018), M.ribbon)
    place(rib, bx, TOP + y + h / 2, bz)
    const rib2 = new THREE.Mesh(new THREE.BoxGeometry(0.018, h * 1.02, w * 0.87), M.ribbon)
    place(rib2, bx, TOP + y + h / 2, bz)
    place(bow(0.09), bx, TOP + y + h + 0.015, bz)
  })
  ;[[0.4, 0.72, 0.3], [-0.2, 0.8, -0.5], [0.72, 0.15, 1.2], [0.3, -0.5, -0.2]].forEach(([bx, bz, r]) => {    const b = bow(0.07)
    b.rotation.set(-Math.PI / 2, 0, r)
    place(b, bx, TOP + 0.012, bz)
  })

  /* ---------- luxury gift bags (Gucci / Chanel / Dior), Dior box, wine, olives, ice bucket, petals ---------- */
  {
    const paperBump = tex(makeBumpTexture(9, 2))
    const satin = (hex) =>
      new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.3, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.3, side: THREE.DoubleSide })
    const blackSatin = satin(0x0c0a0b)
    const whiteSatin = satin(0xfdfbff)
    const goldFoil = std(0xc9a24a, { roughness: 0.25, metalness: 1 })

    const makeBag = (kind, w, h, d) => {
      const g = new THREE.Group()
      const face = new THREE.MeshStandardMaterial({ map: tex(makeBagTexture(kind)), roughness: 0.6, bumpMap: paperBump, bumpScale: kind === 'dior' ? 1.2 : 0.4 })
      const side = std(kind === 'gucci' ? 0x100e0f : kind === 'chanel' ? 0xf9eef1 : 0xefebf6, { roughness: 0.6, bumpMap: paperBump, bumpScale: 0.4 })
      const top = std(kind === 'dior' ? 0xd9d2e8 : 0x2a2224, { roughness: 0.9 })
      const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [side, side, top, side, face, face])
      body.position.y = h / 2
      g.add(body)
      const hm = kind === 'dior' ? whiteSatin : blackSatin
      ;[-1, 1].forEach((s) => {
        const hd = new THREE.Mesh(new THREE.TorusGeometry(w * 0.2, kind === 'gucci' ? 0.0045 : 0.0032, 6, 22, Math.PI), hm)
        hd.scale.set(1, 1.3, 1)
        hd.position.set(0, h, s * d * 0.28)
        g.add(hd)
      })
      if (kind === 'chanel') {
        const b = bow(0.075, blackSatin)
        b.position.set(-w * 0.12, h * 0.96, d / 2 + 0.003)
        g.add(b)
        ;[-0.18, 0.12].forEach((rz, i) => {
          const t = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.13, 0.0015), blackSatin)
          t.position.set(-w * 0.12 + (i ? 0.012 : -0.012), h * 0.96 - 0.07, d / 2 + 0.003)
          t.rotation.z = rz
          g.add(t)
        })
      }
      if (kind === 'dior') {
        const sh = new THREE.Shape()
        for (let i = 0; i < 10; i++) {
          const rr = i % 2 ? 0.011 : 0.026
          const a = (i / 10) * Math.PI * 2 + Math.PI / 2
          if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr)
          else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr)
        }
        const star = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: false }), goldFoil)
        star.position.set(w * 0.18, h * 0.42, d / 2 + 0.004)
        g.add(star)
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.07, 6), whiteSatin)
        str.position.set(w * 0.15, h * 0.42 + 0.04, d / 2 + 0.003)
        g.add(str)
      }
      return g
    }

    const makeBox = () => {
      const g = new THREE.Group()
      const s = 0.2
      const h = 0.09
      const face = new THREE.MeshStandardMaterial({ map: tex(makeBagTexture('dior')), roughness: 0.55, bumpMap: paperBump, bumpScale: 1.2 })
      const side = std(0xefebf6, { roughness: 0.55, bumpMap: paperBump, bumpScale: 1.2 })
      const box = new THREE.Mesh(new THREE.BoxGeometry(s, h, s), [side, side, face, side, side, side])
      box.position.y = h / 2
      g.add(box)
      const seam = new THREE.Mesh(new THREE.BoxGeometry(s * 1.006, 0.003, s * 1.006), std(0xd8d2e6, { roughness: 0.6 }))
      seam.position.y = h * 0.66
      g.add(seam)
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.02, h * 1.02, s * 1.01), whiteSatin)
      band.position.set(-0.065, h / 2, 0)
      g.add(band)
      const bw = bow(0.1, whiteSatin)
      bw.rotation.x = -Math.PI / 2
      bw.position.set(-0.065, h + 0.012, 0)
      g.add(bw)
      return g
    }

    // one grouped cluster on the right of the table (all bags + the box together, nothing on the floor)
    const chanel = makeBag('chanel', 0.3, 0.24, 0.08)
    chanel.rotation.y = -0.5
    place(chanel, 1.4, TOP, -0.52)
    const gucci = makeBag('gucci', 0.2, 0.2, 0.075)
    gucci.rotation.y = 0.4
    place(gucci, 1.14, TOP, -0.42)
    const dior = makeBag('dior', 0.26, 0.22, 0.09)
    dior.rotation.y = -0.6
    place(dior, 1.52, TOP, -0.26)
    const diorBox = makeBox()
    diorBox.rotation.y = 0.35
    place(diorBox, 1.3, TOP, -0.14)
    contact(1.33, -0.34, 0.34)

    // red wine bottle with label (ref 1)
    {
      const wg = new THREE.Group()
      const bp = [[0.001, 0], [0.036, 0], [0.0375, 0.008], [0.0375, 0.19], [0.033, 0.215], [0.017, 0.255], [0.0145, 0.31], [0.0155, 0.325], [0.001, 0.325]]
      const gl = new THREE.MeshPhysicalMaterial({ color: 0x0d0709, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.5 })
      wg.add(new THREE.Mesh(new THREE.LatheGeometry(bp.map(([r, y]) => new THREE.Vector2(r, y)), 32), gl))
      const lab = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0383, 0.0383, 0.085, 24, 1, true, -0.85, 1.7),
        new THREE.MeshStandardMaterial({ map: tex(makeWineLabelTexture()), roughness: 0.8 }),
      )
      lab.position.y = 0.1
      wg.add(lab)
      const foil = new THREE.Mesh(new THREE.CylinderGeometry(0.0158, 0.0158, 0.06, 16), std(0x1a1214, { roughness: 0.35, metalness: 0.5 }))
      foil.position.y = 0.292
      wg.add(foil)
      wg.rotation.y = 0.45
      place(wg, -1.3, TOP, -0.68)
      contact(-1.3, -0.68, 0.1)
    }

    // olive dish + gold champagne bucket (ref 1)
    {
      const dish = new THREE.Mesh(
        new THREE.LatheGeometry([[0.001, 0], [0.04, 0.003], [0.062, 0.02], [0.066, 0.03], [0.06, 0.03], [0.056, 0.02], [0.036, 0.008], [0.001, 0.007]].map(([r, y]) => new THREE.Vector2(r, y)), 28),
        std(0x1d1618, { roughness: 0.25, metalness: 0.2, side: THREE.DoubleSide }),
      )
      place(dish, 0.52, TOP, -0.66)
      const orng = mulberry(77)
      const olives = new THREE.InstancedMesh(G.sphere, std(0xffffff, { roughness: 0.3 }), 9)
      for (let i = 0; i < 9; i++) {
        const a = orng() * 6.28
        const rr = Math.sqrt(orng()) * 0.04
        _o.position.set(0.52 + Math.cos(a) * rr, TOP + 0.02 + (i % 3) * 0.006, -0.66 + Math.sin(a) * rr)
        _o.rotation.set(0, orng() * 6, 0)
        _o.scale.set(0.012, 0.0095, 0.0095)
        _o.updateMatrix()
        olives.setMatrixAt(i, _o.matrix)
        olives.setColorAt(i, _c.setHex(i % 3 ? 0x6b7a2c : 0x2a1830))
      }
      scene.add(olives)
      contact(0.52, -0.66, 0.1)

      const bucket = new THREE.Mesh(
        new THREE.LatheGeometry([[0.001, 0], [0.05, 0], [0.058, 0.004], [0.058, 0.115], [0.054, 0.12], [0.052, 0.118], [0.052, 0.01], [0.001, 0.008]].map(([r, y]) => new THREE.Vector2(r, y)), 32),
        std(0xc9a24a, { roughness: 0.22, metalness: 1, side: THREE.DoubleSide }),
      )
      place(bucket, 0.3, TOP, -0.72)
      place(new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.15, 14), std(0x2f4a2a, { roughness: 0.12, metalness: 0.2 })), 0.3, TOP + 0.13, -0.72)
      place(new THREE.Mesh(new THREE.CylinderGeometry(0.0175, 0.0175, 0.045, 14), goldFoil), 0.3, TOP + 0.225, -0.72)
      contact(0.3, -0.72, 0.12)
    }

    // loose rose petals on the cloth (avoid dishes)
    {
      const pg = new THREE.PlaneGeometry(0.034, 0.046, 3, 3)
      const pp = pg.attributes.position
      for (let i = 0; i < pp.count; i++) {
        const px = pp.getX(i)
        const py = pp.getY(i)
        pp.setZ(i, 0.0045 * ((px / 0.017) ** 2 + (py / 0.023) ** 2) * 0.5)
        pp.setX(i, px * (1 - 0.25 * Math.max(py, 0) / 0.023))
      }
      pg.computeVertexNormals()
      pg.rotateX(-Math.PI / 2)
      const keep = [[-1.38, 0.2, 0.26], [1.4, 0.2, 0.26], [-1.15, 0.74, 0.2], [-0.82, 0.82, 0.18], [0.95, 0.72, 0.16], [0.62, 0.38, 0.22], [0.12, 0.05, 0.3], [-0.5, 0.1, 0.38], [-0.95, 0, 0.2], [-1.3, -0.52, 0.2], [-1.02, -0.64, 0.1], [1.3, -0.6, 0.22], [1.32, 0.6, 0.2], [1.05, 0.84, 0.2], [0.12, 0.56, 0.14], [-0.7, -0.42, 0.1], [0.94, -0.42, 0.1], [0.88, -0.1, 0.1], [-0.62, -0.1, 0.1], [0.3, -0.72, 0.1], [0.52, -0.66, 0.1], [-0.2, -0.7, 0.1], [-0.8, 0.4, 0.3], [0.98, 0.3, 0.08], [0.88, 0.5, 0.08], [-1.18, 0.34, 0.08], [-1.16, 0.49, 0.08], [1.2, 0.34, 0.08], [1.18, 0.49, 0.08]]
      const N = tier === 'low' ? 14 : 30
      const petals = new THREE.InstancedMesh(pg, std(0xffffff, { roughness: 0.55, side: THREE.DoubleSide }), N)
      const pr = mulberry(404)
      const PC = [0xf1b6c4, 0xf4c7d1, 0xe9a3b6, 0xf8dbe0]
      let n = 0
      for (let tries = 0; tries < 500 && n < N; tries++) {
        const x = (pr() - 0.5) * 3.2
        const z = (pr() - 0.5) * 2.3
        if ((x / 1.55) ** 2 + (z / 1.18) ** 2 > 1) continue
        if (keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr)) continue
        _o.position.set(x, TOP + 0.003, z)
        _o.rotation.set((pr() - 0.5) * 0.3, pr() * 6.28, (pr() - 0.5) * 0.3)
        _o.scale.setScalar(0.8 + pr() * 0.5)
        _o.updateMatrix()
        petals.setMatrixAt(n, _o.matrix)
        petals.setColorAt(n, _c.setHex(PC[(pr() * 4) | 0]))
        n++
      }
      petals.count = n
      scene.add(petals)
    }
  }

  /* ---------- tighten the table: smaller cloth, props pulled in and slightly enlarged ---------- */
  {
    const K = 0.88 // table size + prop spacing
    const S = 1.1 // prop size
    const m4 = new THREE.Matrix4()
    const pp = new THREE.Vector3()
    const qq = new THREE.Quaternion()
    const ss = new THREE.Vector3()
    const onTable = (x, y, z) => (x / 1.75) ** 2 + (z / 1.35) ** 2 < 1 && y > TOP - 0.01 && y < TOP + 0.7
    scene.add = realAdd
    const flameScale = flames.filter((f) => f.s.parent === tableGroup && onTable(f.s.position.x, f.s.position.y, f.s.position.z))
    ;[...tableGroup.children].forEach((c) => {
      if (c.userData.table) {
        c.scale.x *= K
        c.scale.z *= K
      } else if (c.isInstancedMesh) {
        c.getMatrixAt(0, m4)
        m4.decompose(pp, qq, ss)
        if (onTable(pp.x, pp.y, pp.z)) {
          for (let i = 0; i < c.count; i++) {
            c.getMatrixAt(i, m4)
            m4.decompose(pp, qq, ss)
            pp.set(pp.x * K, TOP + (pp.y - TOP) * S, pp.z * K)
            ss.multiplyScalar(S)
            m4.compose(pp, qq, ss)
            c.setMatrixAt(i, m4)
          }
          c.instanceMatrix.needsUpdate = true
          c.frustumCulled = false
        }
      } else if (onTable(c.position.x, c.position.y, c.position.z)) {
        c.position.set(c.position.x * K, TOP + (c.position.y - TOP) * S, c.position.z * K)
        c.scale.multiplyScalar(S)
      }
      realAdd(c)
    })
    flameScale.forEach((f) => {
      f.w *= S
      f.h *= S
    })
  }

  /* ---------- confetti: white + pink paper that flutters down and lands on the cloth, the props or the floor ---------- */
  const confetti = (() => {
    const N = tier === 'low' ? 48 : tier === 'mid' ? 70 : 90
    const K = 0.88 // same K / S as the "tighten the table" block above
    const S = 1.1
    const AX = 1.13 * 1.5 * K // cloth half-axes
    const AZ = 1.13 * 1.15 * K
    const GRAV = 9.8
    const CN = 9 // drag across the paper face -> ~1 m/s when it falls flat
    const CT = 0.35 // light overall air drag
    const AL = 14 // torque that turns the face into the airflow (this is the flutter)
    const WD = 2.4 // angular damping
    const KICK = 7 // small random turbulence torque
    const view = { cx: 0.35, hw: 1.7, top: 2.6 } // visible area at the table, set on burst()
    let sizeK = 1 // piece size multiplier (bigger on phones)

    // colliders in the same pre-tighten table coords used to place the props: [x, z, radius, height above cloth, thin?]
    // thin = glass / candle / bottle: the paper slides off instead of resting on top
    const COL = [
      [0.12, 0.05, 0.24, 0.014], [0.12, 0.05, 0.16, 0.32], // cake board + cake
      [-0.6, -0.02, 0.27, 0.33], // bouquet
      [-0.78, -0.62, 0.17, 0.36], [0.74, -0.52, 0.17, 0.36], // vases
      [-1.08, -0.64, 0.04, 0.55, 1], [1.0, -0.64, 0.04, 0.55, 1], // candlesticks
      [-0.42, -0.65, 0.04, 0.33, 1], [-0.2, -0.7, 0.04, 0.33, 1], [-1.3, -0.68, 0.04, 0.33, 1], [0.3, -0.72, 0.06, 0.27, 1], // bottles + bucket
      [0.52, -0.66, 0.07, 0.03], // olive dish
      [0.98, 0.04, 0.045, 0.08, 1], [1.06, -0.06, 0.045, 0.08, 1], [1.04, 0.14, 0.045, 0.08, 1], // votives
      [-1.2, -0.12, 0.045, 0.08, 1], [-1.1, -0.22, 0.045, 0.08, 1], [-1.27, -0.24, 0.045, 0.08, 1],
      [-1.38, 0.2, 0.165, 0.03], [-1.38, 0.2, 0.11, 0.085], // steak plate + food
      [1.4, 0.2, 0.165, 0.03], [1.4, 0.2, 0.1, 0.09], // pasta plate + food
      [-1.15, 0.74, 0.13, 0.07], [-1.15, 0.74, 0.09, 0.09], // salad bowl
      [-0.82, 0.82, 0.13, 0.03], [-0.82, 0.82, 0.08, 0.06], // dessert plate
      [0.95, 0.72, 0.12, 0.03], [0.95, 0.72, 0.07, 0.07], // bread plate
      [0.62, 0.38, 0.18, 0.03], [0.62, 0.38, 0.12, 0.085], // strawberries
      [0.12, 0.56, 0.09, 0.07], [0.12, 0.56, 0.06, 0.1], // macarons
      [-1.18, 0.38, 0.05, 0.26, 1], [-1.2, 0.53, 0.05, 0.26, 1], [1.2, 0.38, 0.05, 0.26, 1], [1.22, 0.53, 0.05, 0.26, 1], // wine glasses
      [-1.5, -0.38, 0.11, 0.27], // gift boxes
      [1.4, -0.52, 0.15, 0.24], [1.14, -0.42, 0.1, 0.2], [1.52, -0.26, 0.13, 0.22], [1.3, -0.14, 0.11, 0.09], // bags + Dior box
    ].map(([x, z, r, h, thin]) => ({ x: x * K, z: z * K, r: r * S, top: TOP + h * S, thin: !!thin }))

    // same ripple as the cloth top geometry, so the paper rests ON the wrinkles
    const clothY = (X, Z) => {
      const x = X / K
      const z = Z / K
      const edge = Math.min(Math.hypot(x / 1.5, z / 1.15) / 1.13, 1)
      return TOP + (0.0035 * Math.sin(x * 9 + z * 4) + 0.0025 * Math.sin(z * 13 - x * 5 + 1.3)) * edge
    }
    // highest flat surface under (x, z): cloth -> prop top, else rug, else floor
    const supportAt = (x, z) => {
      let h = Math.hypot(x / AX, z / AZ) < 1 ? clothY(x, z) : Math.hypot(x / 2.9, z / 2.4) < 1 ? 0.004 : 0
      for (let i = 0; i < COL.length; i++) {
        const c = COL[i]
        if (!c.thin && (x - c.x) ** 2 + (z - c.z) ** 2 < c.r * c.r && c.top > h) h = c.top
      }
      return h
    }
    // side collisions: slide off props and down the table skirt
    const pushOut = (p) => {
      if (p.y > TOP + 0.01) {
        for (let i = 0; i < COL.length; i++) {
          const c = COL[i]
          if (p.y >= c.top - 0.004) continue
          const dx = p.x - c.x
          const dz = p.z - c.z
          const rr = c.r + 0.006
          const d2 = dx * dx + dz * dz
          if (d2 < rr * rr) {
            const d = Math.sqrt(d2) || 1e-4
            p.x = c.x + (dx / d) * rr
            p.z = c.z + (dz / d) * rr
          }
        }
      } else if (p.y < TOP - 0.004) {
        const s = 1 + 0.124 * Math.min((TOP - p.y) / 0.65, 1)
        const nrm = Math.hypot(p.x / AX, p.z / AZ)
        if (nrm < s) {
          const k = (s + 0.004) / Math.max(nrm, 1e-4)
          p.x *= k
          p.z *= k
        }
      }
    }

    // render
    const mat = std(0xffffff, { roughness: 0.55, side: THREE.DoubleSide, emissive: 0xffd6e0, emissiveIntensity: 0.22 })
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, N)
    im.frustumCulled = false
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    // deeper pinks so they still show up on the cream cloth; whites show up on the floor / wall
    const PAL = [0xffffff, 0xfff7f2, 0xfdeff3, 0xffffff, 0xf06f9b, 0xf49ab8, 0xf7b6cc, 0xee86a8, 0xf9c0d2, 0xf49ab8]
    const _m = new THREE.Matrix4()
    const _s = new THREE.Vector3()
    const _n = new THREE.Vector3()
    const _a = new THREE.Vector3()
    const _b = new THREE.Vector3()
    const _q = new THREE.Quaternion()
    const _e = new THREE.Euler()
    const P = Array.from({ length: N }, () => ({
      p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3(),
      q: new THREE.Quaternion(), qf: new THREE.Quaternion(),
      st: 3, delay: 0, t2: 0, sx: 0.03, sy: 0.018, ph: 0, lift: 0.0007,
    }))
    const hide = (i) => im.setMatrixAt(i, _m.makeScale(0, 0, 0))
    for (let i = 0; i < N; i++) {
      hide(i)
      im.setColorAt(i, _c.setHex(PAL[i % PAL.length])) // ~3/7 white, 4/7 pink
    }
    scene.add(im)

    const write = (i, c) => im.setMatrixAt(i, _m.compose(c.p, c.q, _s.set(c.sx, c.sy, 1)))
    const spawn = (c) => {
      const r = Math.random
      c.p.set(view.cx + (r() + r() - 1) * view.hw, view.top + 0.1 + r() * 0.9, (r() + r() - 1) * 1.2) // just above the visible frame
      c.v.set((r() - 0.5) * 0.7, -0.3 - r() * 0.8, (r() - 0.5) * 0.5)
      c.w.set((r() - 0.5) * 12, (r() - 0.5) * 12, (r() - 0.5) * 12)
      c.q.setFromEuler(_e.set(r() * 6.28, r() * 6.28, r() * 6.28))
      c.st = 1
    }
    const fly = (c, dt, t) => {
      const { p, v, w, q } = c
      v.y -= GRAV * dt
      v.x += Math.sin(t * 0.7 + c.ph) * 0.12 * dt // soft drifting air
      v.z += Math.cos(t * 0.53 + c.ph * 1.3) * 0.12 * dt
      _n.set(0, 0, 1).applyQuaternion(q)
      const vn = v.dot(_n)
      v.addScaledVector(_n, vn / (1 + CN * Math.abs(vn) * dt) - vn) // implicit drag along the face normal (stable at any dt)
      v.multiplyScalar(Math.exp(-CT * dt))
      const sp = v.length()
      if (sp > 0.05) {
        _a.copy(v).multiplyScalar((vn >= 0 ? 1 : -1) / sp)
        w.addScaledVector(_b.crossVectors(_n, _a), AL * sp * dt) // restoring torque -> pendulum flutter
      }
      w.multiplyScalar(Math.exp(-WD * dt))
      w.x += (Math.random() - 0.5) * KICK * dt
      w.y += (Math.random() - 0.5) * KICK * dt
      w.z += (Math.random() - 0.5) * KICK * dt
      p.addScaledVector(v, dt)
      const wl = w.length()
      if (wl > 1e-5) q.premultiply(_q.setFromAxisAngle(_a.copy(w).divideScalar(wl), wl * dt)).normalize()
      pushOut(p)
      const ground = supportAt(p.x, p.z)
      if (v.y <= 0 && p.y <= ground + c.lift) {
        p.y = ground + c.lift
        c.st = 2
        c.t2 = 0
        v.set(v.x * 0.25, 0, v.z * 0.25) // paper does not bounce, only a short slide
        _n.set(0, 0, 1).applyQuaternion(q)
        c.qf.copy(q).premultiply(_q.setFromUnitVectors(_n, _up)) // lie flat, keep its yaw
        const r = Math.random
        c.qf.premultiply(_q.setFromAxisAngle(_a.set(r() - 0.5, 0, r() - 0.5).normalize(), r() * 0.05)) // a hair of tilt
      }
    }
    const settle = (c, dt) => {
      c.t2 += dt
      const k = Math.exp(-14 * dt)
      c.v.x *= k
      c.v.z *= k
      c.p.x += c.v.x * dt
      c.p.z += c.v.z * dt
      c.p.y = supportAt(c.p.x, c.p.z) + c.lift
      c.q.slerp(c.qf, 1 - Math.exp(-16 * dt))
      if (c.t2 > 0.5) {
        c.q.copy(c.qf)
        c.st = 3
      }
    }

    let running = false
    let started = false
    let t0 = 0
    let last = 0
    const burst = (v) => {
      if (running) return
      if (v) {
        view.cx = v.cx
        view.hw = v.hw
        view.top = v.top
        sizeK = v.size
      }
      const r = Math.random
      P.forEach((c, i) => {
        c.st = 0
        c.t2 = 0
        c.delay = r() * 2.2 // staggered, so it feels like a soft shower and not one blast
        c.sx = (0.024 + r() * 0.012) * sizeK
        c.sy = c.sx * (0.5 + r() * 0.25)
        c.ph = r() * 6.28
        c.lift = 0.0006 + r() * 0.0012 // tiny offset so overlapping pieces do not z-fight
        hide(i)
      })
      im.instanceMatrix.needsUpdate = true
      started = false
      running = true
    }
    anims.push((t) => {
      if (!running) return
      if (!started) {
        started = true
        t0 = t
        last = t
      }
      const dt = Math.min(Math.max(t - last, 0), 0.05) // clamped, survives tab switches
      last = t
      if (dt === 0) return
      const el = t - t0
      let alive = 0
      for (let i = 0; i < N; i++) {
        const c = P[i]
        if (c.st === 3) continue
        alive++
        if (c.st === 0) {
          if (el < c.delay) continue
          spawn(c)
        }
        if (c.st === 1) fly(c, dt, t)
        else settle(c, dt)
        write(i, c)
      }
      im.instanceMatrix.needsUpdate = true
      if (!alive) running = false // all resting: no more per-frame work
    })
    return { burst }
  })()

  /* balloons (instanced, glossy) + foil hearts */
  const heartShape = (() => {
    const s = new THREE.Shape()
    s.moveTo(0, -0.55)
    s.bezierCurveTo(-0.15, -0.4, -0.62, -0.1, -0.5, 0.2)
    s.bezierCurveTo(-0.42, 0.5, -0.08, 0.52, 0, 0.25)
    s.bezierCurveTo(0.08, 0.52, 0.42, 0.5, 0.5, 0.2)
    s.bezierCurveTo(0.62, -0.1, 0.15, -0.4, 0, -0.55)
    return s
  })()
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
    curveSegments: 20,
  })
  heartGeo.center()

  const balloonCluster = (cx, cz, seed, count, hearts) => {
    const rnd = mulberry(seed)
    const g = new THREE.Group()
    g.position.set(cx, 0, cz) // pivot = the weight on the floor
    const AY = 0.16 // where all ribbons gather, just above the weight

    // weight that holds the bunch down
    const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.07, 20), M.foil)
    wt.position.y = 0.035
    g.add(wt)
    place(bow(0.07), 0, 0.1, 0, g)

    // balloons (+ tied knots), animated individually
    const im = new THREE.InstancedMesh(G.balloon, M.balloon, count)
    const knots = new THREE.InstancedMesh(G.sphere, M.balloon, count)
    im.frustumCulled = false
    knots.frustumCulled = false
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    knots.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    const data = []
    for (let i = 0; i < count; i++) {
      const row = i / count
      const spread = 0.15 + row * 0.3 // narrow at the bottom, fuller at the top
      data.push({
        x: (rnd() - 0.5) * 2 * spread,
        y: 1.5 + row * 1.2 + (rnd() - 0.5) * 0.15,
        z: (rnd() - 0.5) * spread * 1.4,
        s: 0.88 + rnd() * 0.24,
        ph: rnd() * 6.28,
      })
      im.setColorAt(i, _c.setHex(BALLOON_COLORS[(rnd() * BALLOON_COLORS.length) | 0]))
      knots.setColorAt(i, _c)
    }

    // live ribbons: knot -> slightly wavy midpoint -> weight
    const sp = new Float32Array(count * 12)
    const sattr = new THREE.BufferAttribute(sp, 3)
    sattr.setUsage(THREE.DynamicDrawUsage)
    const sgeo = new THREE.BufferGeometry()
    sgeo.setAttribute('position', sattr)
    const lines = new THREE.LineSegments(sgeo, M.string)
    lines.frustumCulled = false
    g.add(im, knots, lines)

    const step = (t) => {
      for (let i = 0; i < count; i++) {
        const d = data[i]
        const ox = Math.sin(t * 0.8 + d.ph) * 0.012
        const oz = Math.cos(t * 0.65 + d.ph * 1.7) * 0.012
        const oy = Math.sin(t * 1.1 + d.ph * 0.6) * 0.008
        const x = d.x + ox
        const y = d.y + oy
        const z = d.z + oz
        const ry = 0.175 * d.s
        _o.position.set(x, y, z)
        _o.rotation.set(oz * 3, 0, -ox * 3)
        _o.scale.set(0.15 * d.s, ry, 0.15 * d.s)
        _o.updateMatrix()
        im.setMatrixAt(i, _o.matrix)
        const ky = y - ry * 0.98
        _o.position.set(x, ky, z)
        _o.rotation.set(0, 0, 0)
        _o.scale.setScalar(0.011)
        _o.updateMatrix()
        knots.setMatrixAt(i, _o.matrix)
        const mx = x * 0.5 + Math.sin(t * 1.3 + d.ph) * 0.012
        const my = (ky + AY) * 0.5
        const mz = z * 0.5 + Math.cos(t * 1.1 + d.ph) * 0.012
        const o = i * 12
        sp[o] = x
        sp[o + 1] = ky
        sp[o + 2] = z
        sp[o + 3] = mx
        sp[o + 4] = my
        sp[o + 5] = mz
        sp[o + 6] = mx
        sp[o + 7] = my
        sp[o + 8] = mz
        sp[o + 9] = 0
        sp[o + 10] = AY
        sp[o + 11] = 0
      }
      im.instanceMatrix.needsUpdate = true
      knots.instanceMatrix.needsUpdate = true
      sattr.needsUpdate = true
    }
    step(0)
    anims.push(step)

    // clear confetti balloons + their ribbons (static)
    const fixed = []
    for (let b = 0; b < 2; b++) {
      const cx2 = -0.18 + b * 0.36
      const cy2 = 1.72 + b * 0.3
      const clear = new THREE.Mesh(G.balloon, M.balloonClear)
      clear.scale.set(0.15, 0.175, 0.15)
      clear.position.set(cx2, cy2, 0.24)
      g.add(clear)
      fixed.push(new THREE.Vector3(cx2, cy2 - 0.172, 0.24), new THREE.Vector3(0, AY, 0))
      const dots = new THREE.InstancedMesh(G.dot, M.confetti, 46)
      for (let d = 0; d < 46; d++) {
        _d.set(rnd() - 0.5, (rnd() - 0.5) * 1.1, rnd() - 0.5).normalize().multiplyScalar(0.115 + rnd() * 0.02)
        _o.position.set(cx2 + _d.x, cy2 + _d.y, 0.24 + _d.z)
        _o.rotation.set(rnd() * 3, rnd() * 3, 0)
        _o.scale.setScalar(0.007 + rnd() * 0.006)
        _o.updateMatrix()
        dots.setMatrixAt(d, _o.matrix)
      }
      g.add(dots)
    }

    // foil hearts: slow spin, ribbon to the weight
    const hs = []
    for (let i = 0; i < hearts; i++) {
      const h = new THREE.Mesh(heartGeo, M.heartFoil)
      h.scale.setScalar(0.3)
      h.position.set(-0.15 + i * 0.32, 2.05 + i * 0.28, 0.2 - i * 0.15)
      h.rotation.set(0, 0.4 - i * 0.4, 0.15 - i * 0.12)
      g.add(h)
      hs.push(h)
      fixed.push(new THREE.Vector3(h.position.x, h.position.y - 0.17, h.position.z), new THREE.Vector3(0, AY, 0))
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(fixed), M.string))
    anims.push((t) => {
      for (let i = 0; i < hs.length; i++) hs[i].rotation.y = Math.sin(t * 0.5 + i * 2 + seed) * 0.55
    })

    scene.add(g)
    sway.push({ o: g, a: 0.04, ph: seed, bob: 1 })
  }
  balloonCluster(-1.75, -1.6, 5, tier === 'low' ? 9 : 14, 2)
  balloonCluster(2.05, -1.5, 9, tier === 'low' ? 9 : 14, 1)

  // Arielle: standing photo cutout (replaces the 3D girl)
  const arielleTex = tex(new THREE.TextureLoader().load(arielleUrl))
  arielleTex.colorSpace = THREE.SRGBColorSpace
  arielleTex.anisotropy = 4
  const ARIELLE_H = 1.7
  const arielle = new THREE.Mesh(
    new THREE.PlaneGeometry(ARIELLE_H * 0.5129, ARIELLE_H), // photo aspect 159x310
    new THREE.MeshBasicMaterial({ map: arielleTex, transparent: true, alphaTest: 0.02, toneMapped: false, color: 0xf0e4de, side: THREE.DoubleSide }),
  )
  arielle.position.set(0.55, ARIELLE_H / 2, -1.95)
  arielle.rotation.y = -0.08
  scene.add(arielle)


  /* lights (3 total, no real-time shadows) */
  scene.add(new THREE.HemisphereLight(0xffe6d6, 0x3a2a2a, 0.28))
  const cakeLight = new THREE.PointLight(0xffb06a, 0.55, 5, 2)
  cakeLight.position.set(0.12, TOP + 0.7, 0.4)
  scene.add(cakeLight)
  const tealLight = new THREE.PointLight(0xffa860, 0.18, 3, 2)
  tealLight.position.set(-0.85, TOP + 0.25, 0.65)
  if (tier === 'high') scene.add(tealLight)
  const wallLight = new THREE.PointLight(0xffd2a0, 1.1, 7, 2)
  wallLight.position.set(0.3, 2.5, -0.3)
  scene.add(wallLight)

  const key = new THREE.SpotLight(0xffc48a, 10, 10, 0.6, 0.85, 2)
  key.position.set(1.4, 3.0, 2.2)
  key.target.position.set(0.1, 0.9, -0.2)
  scene.add(key, key.target)
  if (tier === 'high') {
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.near = 1
    key.shadow.camera.far = 9
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    key.shadow.radius = 4
  }

  if (tier === 'high') {
    scene.traverse((o) => {
      if (o.isMesh && o.material && !o.material.transparent && !o.material.isMeshBasicMaterial) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
  }
  floor.castShadow = false
  wall.castShadow = false

  const update = (t) => {
    winLight.intensity = 0.25 + city.update(t) * 1.4
    for (const f of flames) {
      const k = 1 + 0.13 * Math.sin(t * 13 + f.phase) + 0.07 * Math.sin(t * 23 + f.phase * 2.1)
      f.s.scale.set(f.w * (1 - (k - 1) * 0.4), f.h * k, 1)
      f.hl.material.opacity = 0.12
    }
    const fl = 1 + 0.08 * Math.sin(t * 11) + 0.05 * Math.sin(t * 19.3)
    cakeLight.intensity = 0.55 * fl
    tealLight.intensity = 0.18 * (1 + 0.06 * Math.sin(t * 9 + 1))
    for (const s of sway) {
      if (s.twinkle) s.twinkle.opacity = 0.8 + 0.15 * Math.sin(t * 2.2)
      else if (s.bob) {
        // bunch leans around the floor weight (no more hovering up/down)
        s.o.rotation.z = Math.sin(t * 0.5 + s.ph) * s.a
        s.o.rotation.x = Math.sin(t * 0.37 + s.ph * 1.3) * s.a * 0.7
      } else s.o.rotation.y = Math.sin(t * 0.6 + s.ph) * s.a
    }
    for (let i = 0; i < anims.length; i++) anims[i](t)

  }

  const redraw = () => redraws.forEach((fn) => fn())

  const dispose = () => {
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      if (o.geometry) o.geometry.dispose()
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []
      mats.forEach((m) => {
        Object.values(m).forEach((v) => v && v.isTexture && v.dispose())
        m.dispose()
      })
    })
    textures.forEach((t) => t.dispose())
    roseGeo.dispose()
    heartGeo.dispose()
    Object.values(G).forEach((g) => g.dispose())
  }

  return {
    update,
    redraw,
    dispose,
    burst: confetti.burst,
    gifts: { ...Object.fromEntries(['dyson', 'canon', 'basket', 'journey'].map((n) => [n, scene.getObjectByName(n)])), cake: scene.getObjectByName('birthdayCake') },
    glossy: [M.balloon, M.balloonClear],
  }
}

/* ---------- component ---------- */
export default function Scene() {
  const hostRef = useRef(null)
  const goRef = useRef(null)
  const [ready, setReady] = useState(false)
  const [stop, setStop] = useState(0)
  const [lite] = useState(() => detectTier() === 'low')
  const [lettersOpen, setLettersOpen] = useState(false)
  const [viewing, setViewing] = useState(false)
  const viewRef = useRef(null)
  const apiRef = useRef({})
  const pausedRef = useRef(false)
  useEffect(() => {
    pausedRef.current = lettersOpen
  }, [lettersOpen])

  useEffect(() => {
    const host = hostRef.current
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const tier = detectTier()
    const maxDpr = tier === 'high' ? 1.75 : tier === 'mid' ? 1.25 : 1

    let renderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: tier === 'mid', // high gets MSAA from the composer target; low uses no AA
        powerPreference: 'high-performance',
        stencil: false,
      })
    } catch {
      host.style.background = 'radial-gradient(ellipse at 50% 60%, #5a3a40, #120a0c 75%)'
      return undefined
    }

    let dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
    renderer.setPixelRatio(dpr)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.85
    renderer.shadowMap.enabled = tier === 'high'
    renderer.shadowMap.type = THREE.PCFShadowMap
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex
    scene.environmentIntensity = 0.24
    pmrem.dispose()

    const camera = new THREE.PerspectiveCamera(44, 1, 0.05, 40)
    const world = build(scene, tier)

    if (document.fonts && document.fonts.load) {
      document.fonts.load(`100px ${FONT}`).then(world.redraw).catch(() => {})
    }

    let composer = null
    let bloom = null
    if (tier === 'high') {
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 2 })
      composer = new EffectComposer(renderer, rt)
      composer.addPass(new RenderPass(scene, camera))
      bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.35, 1.0)
      composer.addPass(bloom)
      composer.addPass(new OutputPass())
    }

    // camera rig: one spline, one master tween
    const camCurve = new THREE.CatmullRomCurve3(CAM.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
    const tgtCurve = new THREE.CatmullRomCurve3(TGT.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
    const rig = { p: reduce ? 1 : 0 }
    const look = new THREE.Vector3(...TGT[0])
    const pointer = { x: 0, y: 0, sx: 0, sy: 0 }
    let aspect = 1

    const fovAt = (p) => {
      const f = Math.min(p, 0.9999) * (FOVS.length - 1)
      const i = Math.floor(f)
      const t = f - i
      return THREE.MathUtils.lerp(FOVS[i], FOVS[i + 1], t * t * (3 - 2 * t))
    }

    const resize = () => {
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      aspect = w / h
      renderer.setSize(w, h, false)
      if (composer) {
        composer.setPixelRatio(dpr)
        composer.setSize(w, h)
      }
      camera.aspect = aspect
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    const onMove = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    if (hover && !reduce) window.addEventListener('pointermove', onMove, { passive: true })

    const onLost = (e) => e.preventDefault()
    renderer.domElement.addEventListener('webglcontextlost', onLost)

    renderer.compile(scene, camera)

    const explore = { on: false }
    const shot = { px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0, w: 0.1, wp: 0.1, fov: 38, fovl: 38 }
    let cur = 0
    const fromIntro = () => {
      setReady(true) // nav + "Make a wish" / "View in 3D" ay lalabas lang pagkatapos (o kapag na-skip) ang intro
      if (explore.on) return
      if (tween) tween.kill()
      explore.on = true
      shot.px = camera.position.x
      shot.py = camera.position.y
      shot.pz = camera.position.z
      shot.tx = look.x
      shot.ty = look.y
      shot.tz = look.z
      shot.w = 0.1 // tiny so the first frame keeps the current fov (no jump)
      shot.wp = 0.1
      shot.fov = camera.fov
      shot.fovl = camera.fov
    }
    const goTo = (i) => {
      const n = STOPS.length
      cur = ((i % n) + n) % n
      setStop(cur)
      fromIntro()
      const s = STOPS[cur]
      gsap.to(shot, {
        px: s.p[0], py: s.p[1], pz: s.p[2],
        tx: s.t[0], ty: s.t[1], tz: s.t[2],
        w: s.w, wp: s.wp, fov: s.fov, fovl: s.fovl ?? s.fov,
        duration: reduce ? 0.01 : 2.2,
        ease: 'power2.inOut',
        overwrite: true,
      })
    }
    goRef.current = goTo

    // confetti kapag umaangat ang blindfold (event galing sa Blindfold.jsx); walang confetti sa reduced-motion
    const onBfOpen = () => {
      if (reduce) return
      // measure what the camera really sees at the table, so phones get bigger pieces in a narrower area
      const dist = Math.max(camera.position.z, 1.5)
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist
      const halfW = halfH * aspect
      const pxPerM = host.clientWidth / (2 * halfW)
      world.burst({
        cx: look.x,
        hw: Math.min(halfW * 0.9, 1.7),
        top: look.y + halfH,
        size: THREE.MathUtils.clamp(16 / (0.03 * pxPerM), 1, 2.6), // target ~16px pieces
      })
    }
    window.addEventListener('bf:open', onBfOpen)

    const openGift = (key) => {
      if (viewRef.current || !world.gifts[key]) return
      viewRef.current = createGiftViewer(world.gifts[key], envTex)
      setViewing(key)
    }
    const closeGift = () => {
      viewRef.current?.dispose()
      viewRef.current = null
      setViewing(false)
    }
    apiRef.current = { openGift, closeGift }

    // click sa basket (hindi swipe)
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    let downAt = null
    const onDown = (e) => (downAt = [e.clientX, e.clientY])
    const onUp = (e) => {
      if (!downAt || pausedRef.current || !explore.on) return
      if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return
      const r = host.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      const hit = Object.keys(world.gifts).find((key) => ray.intersectObject(world.gifts[key], true).length)
      if (hit) openGift(hit)
    }
    host.addEventListener('pointerdown', onDown)
    host.addEventListener('pointerup', onUp)

    // beats: close-up push-in -> pull back -> slide left -> sweep right -> settle sa Cake stop
    const E = 1 / (CAM.length - 1) // bawat key = E sa spline
    const tween = reduce
      ? null
      : gsap
          .timeline({ delay: 1.2, onComplete: fromIntro })
          .to(rig, { p: E * 1, duration: 4.0, ease: 'sine.inOut' }) // wide, bahagyang lapit
          .to(rig, { p: E * 2, duration: 3.5, ease: 'sine.inOut' }, '+=0.3') // glide sa couch side
          .to(rig, { p: E * 6, duration: 10, ease: 'sine.inOut' }, '+=0.5') // tour: kaliwa -> kanan
          .to(rig, { p: E * 11, duration: 15, ease: 'sine.inOut' }) // mabagal na tuloy-tuloy na pass sa gift table at gifts
          .to(rig, { p: 1, duration: 6.5, ease: 'sine.inOut' }) // pull-back, settle sa gitna ng mesa

    // reduced-motion: walang intro, kaya lalabas agad ang nav pagkatapos ng blindfold
    const readyT = reduce ? setTimeout(() => setReady(true), 4500) : null

    let tx0 = 0
    let ty0 = 0
    const onTS = (e) => {
      tx0 = e.touches[0].clientX
      ty0 = e.touches[0].clientY
    }
    const onTE = (e) => {
      const dx = e.changedTouches[0].clientX - tx0
      const dy = e.changedTouches[0].clientY - ty0
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) goTo(cur + (dx < 0 ? 1 : -1))
    }
    host.addEventListener('touchstart', onTS, { passive: true })
    host.addEventListener('touchend', onTE, { passive: true })

    const minDpr = tier === 'high' ? 1 : tier === 'mid' ? 0.7 : 0.6
    const fx = { on: true }
    let slow = 0
    let acc = 0
    let capMs = 0
    const tick = (time, deltaMS) => {
      if (document.hidden || pausedRef.current) return
      if (tier === 'low') {
        capMs += deltaMS
        if (capMs < 28) return // ~30fps cap
        deltaMS = capMs
        capMs = 0
      }
      const dt = Math.min(deltaMS / 1000, 0.05)
      const viewer = viewRef.current
      if (viewer) {
        viewer.update(dt, host.clientWidth, host.clientHeight)
        renderer.render(viewer.scene, viewer.camera)
        return
      }
      world.update(time)

      if (explore.on) {
        _camP.set(shot.px, shot.py, shot.pz)
        _tgtP.set(shot.tx, shot.ty, shot.tz)
      } else {
        camCurve.getPoint(rig.p, _camP)
        tgtCurve.getPoint(rig.p, _tgtP)
      }
      look.lerp(_tgtP, 1 - Math.exp(-dt * 3))
      pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt * 3))
      pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt * 3))
      const calm = reduce ? 0 : 1
      camera.position.set(
        _camP.x + pointer.sx * 0.05 + Math.sin(time * 0.6) * 0.012 * calm,
        _camP.y - pointer.sy * 0.03 + Math.sin(time * 0.9) * 0.01 * calm,
        _camP.z + Math.sin(time * 0.45) * 0.015 * calm,
      )
      camera.lookAt(look)

      // keep the horizontal framing in portrait / narrow screens
      if (explore.on) {
        const dist = Math.hypot(shot.px - shot.tx, shot.py - shot.ty, shot.pz - shot.tz)
        const k = THREE.MathUtils.clamp((aspect - 0.5) / 0.8, 0, 1) // 0 = phone portrait, 1 = landscape
        const wEff = THREE.MathUtils.lerp(shot.wp, shot.w, k)
        const fit = THREE.MathUtils.radToDeg(2 * Math.atan(wEff / (2 * dist * aspect)))
        camera.fov = Math.min(Math.max(THREE.MathUtils.lerp(shot.fov, shot.fovl, k), fit), 80)
      } else {
        // portrait: fit a fixed world width (no more 80deg fov that leaves the top of the wall empty)
        const widen = Math.min(Math.max(1, 1.3 / aspect), 2.2)
        const half = Math.tan(THREE.MathUtils.degToRad(fovAt(rig.p) / 2)) * widen
        const wideFov = THREE.MathUtils.radToDeg(Math.atan(half)) * 2
        const kf = Math.min(rig.p, 0.9999) * (INTRO_WP.length - 1)
        const ki = Math.floor(kf)
        const kt = kf - ki
        const wpI = THREE.MathUtils.lerp(INTRO_WP[ki], INTRO_WP[ki + 1], kt * kt * (3 - 2 * kt))
        const dI = _camP.distanceTo(look)
        const fitI = THREE.MathUtils.radToDeg(2 * Math.atan(wpI / (2 * dI * aspect)))
        const kp = THREE.MathUtils.clamp((aspect - 0.5) / 0.8, 0, 1)
        camera.fov = THREE.MathUtils.lerp(Math.min(Math.max(fovAt(rig.p), fitI), 80), wideFov, kp)
      }
      camera.updateProjectionMatrix()
      // (deleted: bokeh focus update)

      if (composer && fx.on) composer.render(dt)
      else renderer.render(scene, camera)

      // adaptive resolution
      acc += dt
      slow += dt > (tier === 'low' ? 1 / 24 : 1 / 40) ? 1 : -0.5
      slow = Math.max(slow, 0)
      if (acc > 1 && slow > 8) {
        if (dpr > minDpr) {
          dpr = Math.max(minDpr, dpr - 0.25)
          renderer.setPixelRatio(dpr)
          resize()
        } else if (composer && fx.on) {
          fx.on = false // last resort: drop post-processing
        }
        slow = 0
        acc = 0
      }
    }
    gsap.ticker.add(tick)

    return () => {
      gsap.ticker.remove(tick)
      if (tween) tween.kill()
      gsap.killTweensOf(shot)
      clearTimeout(readyT)
      host.removeEventListener('touchstart', onTS)
      host.removeEventListener('touchend', onTE)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('bf:open', onBfOpen)
      renderer.domElement.removeEventListener('webglcontextlost', onLost)
      host.removeEventListener('pointerdown', onDown)
      host.removeEventListener('pointerup', onUp)
      viewRef.current?.dispose()
      viewRef.current = null
      world.dispose()
      envTex.dispose()
      if (composer) composer.dispose()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return (
    <>
      <div
        ref={hostRef}
        className="scene"
        role="img"
        aria-label="A candle-lit birthday table with a cake, flowers, balloons and a happy birthday banner"
      />
      {ready && !lettersOpen && STOPS[stop].label === 'Letters' && (
        <button className="lt__open" onClick={() => setLettersOpen(true)}>
          open letters
        </button>
      )}
      {lettersOpen && <LetterOverlay onClose={() => setLettersOpen(false)} />}
      {ready && !viewing && !lettersOpen && GIFT_STOPS[STOPS[stop].label] && (
        <button className="gv__hint" onClick={() => apiRef.current.openGift(GIFT_STOPS[STOPS[stop].label])}>
          {GIFT_STOPS[STOPS[stop].label] === 'cake' ? (
            <StarFallIcon className="gv__cube" size={18} aria-hidden="true" />
          ) : (
            <HugeiconsIcon className="gv__cube" icon={CubeIcon} size={18} aria-hidden="true" />
          )}
          <span>{GIFT_STOPS[STOPS[stop].label] === 'cake' ? 'Make a wish' : 'View in 3D'}</span>
        </button>
      )}
      {viewing && <GiftViewer gift={viewing} viewRef={viewRef} onClose={() => apiRef.current.closeGift()} />}
      {ready && !lettersOpen && !viewing && (
        <nav className="tour" data-lite={lite} aria-label="Camera tour">
          <button className="tour__btn" aria-label="Previous view" onClick={() => goRef.current(stop - 1)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <div className="tour__mid">
            <span className="tour__label" key={stop}>{STOPS[stop].label}</span>
            <span className="tour__count">{stop + 1} / {STOPS.length}</span>
          </div>
          <button className="tour__btn" aria-label="Next view" onClick={() => goRef.current(stop + 1)}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </nav>
      )}
    </>
  )
}