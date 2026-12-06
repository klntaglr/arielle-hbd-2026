import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

/* Dior Saddle bag (medium): white grained calfskin + antique-gold hardware.
   Matched to the product photo: rounded lower-left belly, diagonal lower-right edge, wavy flap,
   TWO tongues (long one with the "D" charm, short one leaning right), C-hooks + flat strap.
   Real size ~ 25.5 x 19 x 6.5 cm, so 1 unit = 1 metre like the rest of the scene.
   Local space: x = width, y = up (y 0 = lowest point of the body), z = front. */

const W = 0.255
const H = 0.19
const D = 0.062
const FLAP_T = 0.002 // how far the flap sits proud of the body
const DOME = 0.04 // soft pillow on the front / back faces
const CX = 0.5
const CY = 0.5 // centre of the outline (normalised 0..1)
const LIFT = 0.048 // body sits on a small plinth so the hanging "D" clears the table
const DH = 0.047 // charm height

// silhouette, normalised 0..1 (x right, y up), counter-clockwise from the lowest point.
// traced from the reference: flat-ish wavy top, big round lower-left belly, diagonal lower-right edge
const OUTLINE = [
  [0.3, 0], [0.4, 0.012], [0.5, 0.045], [0.6, 0.09], [0.7, 0.145], [0.79, 0.205], [0.87, 0.295], [0.93, 0.42],
  [0.965, 0.56], [0.985, 0.69], [0.995, 0.8], [0.985, 0.86], [0.95, 0.89], [0.87, 0.918], [0.78, 0.915], [0.68, 0.912],
  [0.58, 0.93], [0.5, 0.955], [0.4, 0.975], [0.31, 0.988], [0.22, 0.985], [0.155, 0.963], [0.1, 0.93], [0.065, 0.88],
  [0.04, 0.79], [0.022, 0.65], [0.006, 0.5], [0, 0.38], [0.006, 0.27], [0.022, 0.16], [0.06, 0.075], [0.12, 0.028],
  [0.2, 0.005],
]

// lower edge of the flap (normalised): dips on the left, rises toward the right shoulder
const FLAP_KEYS = [
  [-0.1, 0.72], [0, 0.66], [0.05, 0.62], [0.1, 0.55], [0.18, 0.5], [0.26, 0.485], [0.34, 0.51], [0.42, 0.567],
  [0.51, 0.612], [0.64, 0.615], [0.81, 0.605], [0.9, 0.64], [0.97, 0.73], [1, 0.79], [1.1, 0.9],
]
const FLAP_LUT = (() => {
  const c = new THREE.CatmullRomCurve3(FLAP_KEYS.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal')
  const pts = c.getSpacedPoints(400)
  const lut = new Float32Array(257)
  let j = 0
  for (let i = 0; i <= 256; i++) {
    const x = i / 256
    while (j < pts.length - 2 && pts[j + 1].x < x) j++
    const a = pts[j]
    const b = pts[j + 1]
    const t = Math.min(Math.max((x - a.x) / Math.max(b.x - a.x, 1e-6), 0), 1)
    lut[i] = a.y + (b.y - a.y) * t
  }
  return lut
})()
const flapY = (x) => {
  const f = Math.min(Math.max(x, 0), 1) * 256
  const i = Math.min(Math.floor(f), 255)
  return FLAP_LUT[i] + (FLAP_LUT[i + 1] - FLAP_LUT[i]) * (f - i)
}

// seam on the lower-left panel (the quarter-circle line in the photo)
const SEAM = [[0.004, 0.565], [0.039, 0.563], [0.096, 0.53], [0.177, 0.415], [0.231, 0.243], [0.247, 0.123], [0.25, 0.04]]   

const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1)
  return t * t * (3 - 2 * t)
}

const rng = (seed) => {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function sampleOutline(S) {
  const c = new THREE.CatmullRomCurve3(OUTLINE.map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal')
  return c.getSpacedPoints(S).slice(0, S)
}

/* ---------- textures: leather colour map with edge paint + fine grain bump ---------- */
function makeMaps(outline, redraws) {
  const PW = 1024
  const PH = Math.round((PW * H) / W)
  const px = (x) => x * PW
  const py = (y) => (1 - y) * PH

  const outlinePath = (x, k = 1) => {
    x.beginPath()
    outline.forEach((p, i) => {
      const X = px(CX + (p.x - CX) * k)
      const Y = py(CY + (p.y - CY) * k)
      if (i) x.lineTo(X, Y)
      else x.moveTo(X, Y)
    })
    x.closePath()
  }
  const flapPath = (x, dy = 0) => {
    x.beginPath()
    for (let i = 0; i <= 90; i++) {
      const xn = i / 90
      const X = px(xn)
      const Y = py(flapY(xn) + dy)
      if (i) x.lineTo(X, Y)
      else x.moveTo(X, Y)
    }
  }
  const seamPts = new THREE.CatmullRomCurve3(SEAM.map(([a, b]) => new THREE.Vector3(a, b, 0)), false, 'centripetal').getPoints(40)
  const seamPath = (x) => {
    x.beginPath()
    seamPts.forEach((p, i) => {
      if (i) x.lineTo(px(p.x), py(p.y))
      else x.moveTo(px(p.x), py(p.y))
    })
  }
  // solid piping line: a soft highlight offset below it, then the dark line (no dashes, the reference has none)
  const stitch = (x, path) => {
    x.save()
    x.lineCap = 'round'
    x.translate(1.5, 1.5)
    x.lineWidth = 2
    x.strokeStyle = 'rgba(255,255,255,0.55)'
    path()
    x.stroke()
    x.translate(-1.5, -1.5)
    x.lineWidth = 2.4
    x.strokeStyle = 'rgba(70,56,46,0.75)'
    path()
    x.stroke()
    x.restore()
  }
  const base = (x) => {
    x.fillStyle = '#f5f1e8'
    x.fillRect(0, 0, PW, PH)
    const r = rng(7)
    for (let i = 0; i < 9000; i++) {
      const a = (0.02 + r() * 0.04).toFixed(3)
      x.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(130,108,76,${a})`
      x.fillRect(r() * PW, r() * PH, 2, 2)
    }
    const g = x.createRadialGradient(PW * 0.5, PH * 0.5, PW * 0.25, PW * 0.5, PH * 0.5, PW * 0.62)
    g.addColorStop(0, 'rgba(120,98,66,0)')
    g.addColorStop(1, 'rgba(120,98,66,0.18)')
    x.fillStyle = g
    x.fillRect(0, 0, PW, PH)
  }
  // thin painted edge around the whole bag (half of the stroke is clipped away)
  const edgePaint = (x) => {
    const g = x.createLinearGradient(0, 0, PW, 0) // darker piping on the left, softer toward the right
    g.addColorStop(0, 'rgba(40,30,26,0.9)')
    g.addColorStop(0.3, 'rgba(60,48,40,0.75)')
    g.addColorStop(1, 'rgba(96,84,72,0.45)')
    outlinePath(x, 0.985) // painted just inside the rim so it faces the camera
    x.lineWidth = 3.6
    x.strokeStyle = g
    x.stroke()
  }

  const mk = (draw) => {
    const c = document.createElement('canvas')
    c.width = PW
    c.height = PH
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 8
    const run = () => {
      const x = c.getContext('2d')
      x.clearRect(0, 0, PW, PH)
      draw(x)
      t.needsUpdate = true
    }
    run()
    redraws?.push(run)
    return t
  }

  const front = mk((x) => {
    base(x)
    x.save()
    outlinePath(x)
    x.clip()
    // flap edge: soft shadow groove below it, then the thin dark edge paint
    x.save()
    x.shadowColor = 'rgba(105,82,52,0.45)'
    x.shadowBlur = 12
    x.shadowOffsetY = 5
    x.lineWidth = 3
    x.strokeStyle = 'rgba(150,128,96,0.45)'
    flapPath(x)
    x.stroke()
    x.restore()
    x.lineWidth = 2.2
    x.strokeStyle = 'rgba(70,58,48,0.75)'
    flapPath(x)
    x.stroke()
    stitch(x, () => seamPath(x)) // lower-left panel seam
    edgePaint(x)
    x.restore()
  })
  const back = mk((x) => {
    base(x)
    x.save()
    outlinePath(x)
    x.clip()
    edgePaint(x)
    x.restore()
  })

  const gc = document.createElement('canvas')
  gc.width = gc.height = 512
  const gx = gc.getContext('2d')
  gx.fillStyle = '#808080'
  gx.fillRect(0, 0, 512, 512)
  const r = rng(21)
  for (let i = 0; i < 14000; i++) {
    const v = (105 + r() * 75) | 0
    gx.fillStyle = `rgb(${v},${v},${v})`
    gx.beginPath()
    gx.arc(r() * 512, r() * 512, 1 + r() * 1.8, 0, 6.2832)
    gx.fill()
  }
  const grain = new THREE.CanvasTexture(gc)
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping
  grain.repeat.set(3, (3 * H) / W)
  grain.anisotropy = 8
  return { front, back, grain }
}

/* ---------- body: pillowed shell lofted from the outline (front, rim, back) ---------- */
function buildBody(outline, low) {
  const S = outline.length
  const Rf = low ? 20 : 34
  const Rr = low ? 7 : 12
  const a = 0.965
  const rings = [] // front rings centre -> rim
  for (let i = 1; i <= Rf; i++) {
    const s = (a * i) / Rf
    rings.push({ s, f: 1 + DOME * (1 - (s / a) * (s / a)), side: 1 })
  }
  for (let i = 1; i <= Rr; i++) {
    const t = (i / Rr) * (Math.PI / 2)
    rings.push({ s: a + (1 - a) * Math.sin(t), f: i === Rr ? 0 : Math.cos(t), side: 1 })
  }
  const R1 = rings.length // rim ring (1-based)
  for (let i = R1 - 2; i >= 0; i--) rings.push({ ...rings[i], side: -1 }) // back, rim -> centre
  const N = rings.length

  const pos = new Float32Array((N * S + 2) * 3)
  const uv = new Float32Array((N * S + 2) * 2)
  const zHalf = (yn) => 0.5 * D * (0.46 + 0.54 * Math.pow(Math.max(1 - yn, 0), 1.1))
  const put = (i, x, y, z, u, v) => {
    pos[i * 3] = x
    pos[i * 3 + 1] = y
    pos[i * 3 + 2] = z
    uv[i * 2] = u
    uv[i * 2 + 1] = v
  }
  put(0, 0, CY * H, zHalf(CY) * (1 + DOME) + FLAP_T * smooth(-0.002, 0.003, (CY - flapY(CX)) * H), CX, CY)
  const back0 = 1 + N * S
  put(back0, 0, CY * H, -zHalf(CY) * (1 + DOME), CX, CY)
  for (let k = 0; k < N; k++) {
    const { s, f, side } = rings[k]
    for (let j = 0; j < S; j++) {
      const xn = CX + s * (outline[j].x - CX)
      const yn = CY + s * (outline[j].y - CY)
      let z = zHalf(yn) * f
      if (side > 0) z += FLAP_T * smooth(-0.002, 0.003, (yn - flapY(xn)) * H) * (1 - smooth(0.95, 1, s))
      put(1 + k * S + j, (xn - 0.5) * W, yn * H, side * z, xn, yn)
    }
  }

  const front = []
  const rear = []
  const ring = (k) => 1 + k * S
  for (let j = 0; j < S; j++) {
    const j1 = (j + 1) % S
    front.push(0, ring(0) + j, ring(0) + j1) // front fan (CCW seen from +z)
  }
  for (let k = 0; k < N - 1; k++) {
    const out = k < R1 - 1 ? front : rear
    for (let j = 0; j < S; j++) {
      const j1 = (j + 1) % S
      const A = ring(k) + j
      const B = ring(k + 1) + j
      const C = ring(k) + j1
      const Dd = ring(k + 1) + j1
      out.push(A, B, C, B, Dd, C)
    }
  }
  for (let j = 0; j < S; j++) {
    const j1 = (j + 1) % S
    rear.push(ring(N - 1) + j, back0, ring(N - 1) + j1) // back fan
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  g.setIndex(front.concat(rear))
  g.addGroup(0, front.length, 0)
  g.addGroup(front.length, rear.length, 1)
  g.computeVertexNormals()
  return g
}

/* ---------- Dior "D" charm ---------- */
function buildD(height) {
  const o = new THREE.Shape()
  o.moveTo(-0.08, 0)
  o.lineTo(0.38, 0)
  o.bezierCurveTo(0.66, 0, 0.8, 0.24, 0.8, 0.5)
  o.bezierCurveTo(0.8, 0.76, 0.66, 1, 0.38, 1)
  o.lineTo(-0.08, 1)
  o.lineTo(-0.08, 0.92)
  o.lineTo(0.03, 0.9)
  o.lineTo(0.03, 0.1)
  o.lineTo(-0.08, 0.08)
  o.closePath()
  const h = new THREE.Path()
  h.moveTo(0.22, 0.16)
  h.lineTo(0.36, 0.16)
  h.bezierCurveTo(0.56, 0.16, 0.6, 0.3, 0.6, 0.5)
  h.bezierCurveTo(0.6, 0.7, 0.56, 0.84, 0.36, 0.84)
  h.lineTo(0.22, 0.84)
  h.closePath()
  o.holes.push(h)
  const g = new THREE.ExtrudeGeometry(o, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.022, bevelSegments: 3, curveSegments: 24 })
  g.center()
  g.scale(height, height, height)
  return g
}

const makeShadowTex = () => {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d')
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(60,40,30,0.55)')
  g.addColorStop(1, 'rgba(60,40,30,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

/* ---------- the gift ---------- */
// same signature as before so Scene.jsx only changes its import
export function buildSaddleBag(tier, redraws) {
  const low = tier === 'low'
  const root = new THREE.Group()
  root.name = 'journey' // (kept: Scene.jsx / GiftViewer look the gift up by this name)

  // everything that belongs to the bag is lifted together, the plinth + shadow stay on the table
  const bagG = new THREE.Group()
  bagG.position.y = LIFT
  root.add(bagG)

  const outline = sampleOutline(low ? 120 : 192)
  const maps = makeMaps(outline, redraws)

  const leatherProps = { color: 0xffffff, roughness: 0.55, bumpMap: maps.grain, bumpScale: 0.5 }
  const mkLeather = (map) =>
    low
      ? new THREE.MeshStandardMaterial({ ...leatherProps, map })
      : new THREE.MeshPhysicalMaterial({ ...leatherProps, map, clearcoat: 0.1, clearcoatRoughness: 0.5, sheen: 0.5, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.55 })
  const frontMat = mkLeather(maps.front)
  const backMat = mkLeather(maps.back)
  const strapMat = new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.55 })
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0x7a7064, roughness: 0.7 }) // soft edge line around tongues
  const gold = new THREE.MeshStandardMaterial({ color: 0xb98f45, metalness: 1, roughness: 0.42, emissive: 0x3a2a0c, emissiveIntensity: 0.25 })
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xf5f1e8, roughness: 0.55, side: THREE.DoubleSide })
  const ribbonEdge = new THREE.MeshStandardMaterial({ color: 0x8f8578, roughness: 0.7, side: THREE.DoubleSide })

  // body
  const body = new THREE.Mesh(buildBody(outline, low), [frontMat, backMat])
  bagG.add(body)
  root.updateMatrixWorld(true) // root has no rotation yet, so local == world for the raycasts below

  // surface z at (x, y) on the front, so the tongues + charm sit exactly on the leather
  const ray = new THREE.Raycaster()
  const _o = new THREE.Vector3()
  const _d = new THREE.Vector3(0, 0, -1)
  const _up = new THREE.Vector3(0, 1, 0)
  const zAt = (x, y) => {
    ray.set(_o.set(x, y + LIFT, 0.3), _d)
    const hit = ray.intersectObject(body, false)[0]
    return hit ? hit.point.z : 0.02
  }

  // front surface z at (x, y), or null when the point is off the body (below the bottom edge)
  const surfZ = (x, y) => {
    ray.set(_o.set(x, y + LIFT, 0.3), _d)
    const hit = ray.intersectObject(body, false)[0]
    return hit ? hit.point.z : null
  }

  // tongue: leather strap DRAPED over the curved front (it follows the surface, so it never sinks into the body).
  // (x0,y0) = top, (x1,y1) = rounded bottom end. Below the bottom edge it just hangs straight down.
  // returns the z of the tongue's front face at its end (the D charm hangs from there)
  const makeTongue = (x0, y0, x1, y1, tw) => {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const dx = (x1 - x0) / len
    const dy = (y1 - y0) / len
    const nx = -dy
    const ny = dx
    const RS = low ? 12 : 20 // rows on the straight part
    const RR = low ? 4 : 8 // rows on the rounded end
    const COLS = 4
    const rows = []
    for (let i = 0; i <= RS; i++) rows.push({ s: ((len - tw) * i) / RS, hw: 1 })
    for (let i = 1; i <= RR; i++) {
      const f = ((Math.PI / 2) * i) / RR
      rows.push({ s: len - tw + tw * Math.sin(f), hw: Math.max(Math.cos(f), 0.001) })
    }
    let lastZ = 0.02
    rows.forEach((r) => {
      const z = surfZ(x0 + dx * r.s, y0 + dy * r.s)
      if (z !== null) lastZ = z // below the edge: keep the last z so it hangs straight
      r.z = lastZ
    })

    const build = (grow, zOff) => {
      const pos = new Float32Array(rows.length * (COLS + 1) * 3)
      const idx = []
      rows.forEach((r, i) => {
        const s = (r.s * (len + grow)) / len // grows only toward the bottom end
        const hw = tw * r.hw + grow
        const lift = zOff * smooth(0, 0.012, r.s) // top starts flush with the body so the flap overlaps it
        for (let c = 0; c <= COLS; c++) {
          const u = -1 + (2 * c) / COLS
          pos.set([x0 + dx * s + nx * u * hw, y0 + dy * s + ny * u * hw, r.z + lift], (i * (COLS + 1) + c) * 3)
        }
      })
      for (let i = 0; i < rows.length - 1; i++) {
        for (let c = 0; c < COLS; c++) {
          const a = i * (COLS + 1) + c
          const d = a + COLS + 1
          idx.push(a, d, a + 1, a + 1, d, d + 1)
        }
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      return g
    }

    bagG.add(new THREE.Mesh(build(0.0011, 0.0013), edgeMat)) // soft outline, a hair behind and wider
    bagG.add(new THREE.Mesh(build(0, 0.0021), strapMat))
    return lastZ + 0.0021
  }

  // long tongue (carries the D) + short one leaning to the right, as in the photo
  const T1X = 0.0079
  const T1X2 = 0.0075
  const T1Y = flapY(0.531) * H - 0.0006 // top sits right at the flap line, as if tucked under it
  const T1B = 0.002 // long tongue reaches the bottom edge, the D hangs from its end
  const T1Z = makeTongue(T1X, T1Y, T1X2, T1B, 0.0086) // returns the z of the tongue's front face at its end
  makeTongue(0.0255, flapY(0.6) * H - 0.0006, 0.0475, 0.031, 0.0068)

  // gold side hardware + flat strap (own group so it can lift in during the 3D view)
  const strapG = new THREE.Group()
  strapG.userData.intro = { delay: 0.35, y: 0.12 }
  bagG.add(strapG)

  // flat ribbon: width lies in the XY plane (the face the camera sees), thickness along z
  const ribbon = (curve, n, w, t) => {
    const P = curve.getSpacedPoints(n)
    const pos = new Float32Array((n + 1) * 4 * 3)
    const idx = []
    const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let i = 0; i <= n; i++) {
      const a = P[Math.max(i - 1, 0)]
      const b = P[Math.min(i + 1, n)]
      const l = Math.hypot(b.x - a.x, b.y - a.y) || 1
      const nx = -(b.y - a.y) / l
      const ny = (b.x - a.x) / l
      for (let k = 0; k < 4; k++) {
        pos.set([P[i].x + (nx * K[k][0] * w) / 2, P[i].y + (ny * K[k][0] * w) / 2, (K[k][1] * t) / 2], (i * 4 + k) * 3)
      }
    }
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < 4; k++) {
        const k1 = (k + 1) % 4
        const a = i * 4 + k
        const b = i * 4 + k1
        const c = (i + 1) * 4 + k
        const d = (i + 1) * 4 + k1
        idx.push(a, c, b, b, c, d)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }

  // plate lies along the shoulder corner, hook tube rises from its upper end and curls inward
  const addHardware = (cx, cy, rot, rel) => {
    const plate = new THREE.Mesh(new RoundedBoxGeometry(0.036, 0.0078, 0.012, 4, 0.003), gold)
    plate.position.set(cx, cy, 0)
    plate.rotation.z = rot
    strapG.add(plate)
    const up = Math.sin(rot) > 0 ? 1 : -1
    const ex = cx + up * Math.cos(rot) * 0.018
    const ey = cy + up * Math.sin(rot) * 0.018
    const pts = rel.map(([x, y]) => new THREE.Vector3(ex + x, ey + y, 0))
    strapG.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 36, 0.0021, 10, false), gold))
    const cap = new THREE.SphereGeometry(0.0021, 10, 8)
    ;[pts[0], pts[pts.length - 1]].forEach((p) => {
      const c = new THREE.Mesh(cap, gold)
      c.position.copy(p)
      strapG.add(c)
    })
    return [ex, ey]
  }
  // S-neck hook: rises from the plate, leans toward the centre, ends in a small curl the strap passes through
  const HOOK_L = [[0, 0], [0.005, 0.011], [0.0115, 0.023], [0.0165, 0.036], [0.017, 0.047], [0.0125, 0.052], [0.008, 0.0475], [0.01, 0.042]]
  const HOOK_R = HOOK_L.map(([x, y]) => [-x * 1.3, y])
  const [exL, eyL] = addHardware(-0.108, 0.176, 0.98, HOOK_L) // left shoulder corner, plate leans up-right
  const [exR, eyR] = addHardware(0.1186, 0.165, -1.12, HOOK_R) // right shoulder corner, plate leans down-right

  // strap: starts inside the left hook, teardrop arch (apex a little right of centre), ends inside the right hook
  const sp = [
    [exL + 0.0125, eyL + 0.0455], [-0.07, 0.265], [-0.048, 0.305], [-0.026, 0.339], [-0.009, 0.359], [0.004, 0.366],
    [0.022, 0.361], [0.04, 0.347], [0.059, 0.316], [0.074, 0.28], [exR - 0.01625, eyR + 0.0455],
  ].map(([x, y]) => new THREE.Vector3(x, y, 0))
  const path = new THREE.CatmullRomCurve3(sp, false, 'centripetal')
  const SN = low ? 60 : 120
  strapG.add(new THREE.Mesh(ribbon(path, SN, 0.0058, 0.0024), ribbonMat))
  strapG.add(new THREE.Mesh(ribbon(path, SN, 0.0072, 0.0016), ribbonEdge)) // soft edge line on both sides  

  // D charm, hanging from the end of the long tongue on a small ring
  const charm = new THREE.Group()
  charm.userData.intro = { delay: 0.75, y: 0.1, ry: 1.4 }
  const cy = T1B + 0.004 - DH * 0.5 // D's top overlaps the tongue's rounded end by ~4mm
  charm.position.set(T1X2, cy, T1Z + 0.0045)
  charm.rotation.y = 0.05
  charm.add(new THREE.Mesh(buildD(DH), gold))
  const jump = new THREE.Mesh(new THREE.TorusGeometry(0.0048, 0.0013, 8, 24), gold)
  jump.position.set(0.001, DH * 0.5, 0)
  jump.rotation.y = 0.9
  charm.add(jump)
  bagG.add(charm)

  // small plinth under the belly (keeps the hanging D off the table) + soft contact shadow
  const plinth = new THREE.Mesh(
    new RoundedBoxGeometry(0.115, LIFT, 0.05, 3, 0.004),
    new THREE.MeshStandardMaterial({ color: 0xe9e1d3, roughness: 0.45 }),
  )
  plinth.position.set(-0.012, LIFT / 2, 0)
  root.add(plinth)
  const sh2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.14),
    new THREE.MeshBasicMaterial({ map: makeShadowTex(), transparent: true, depthWrite: false, opacity: 0.7 }),
  )
  sh2.rotation.x = -Math.PI / 2
  sh2.position.y = 0.0004
  root.add(sh2)

  root.rotation.y = 0.12 // set last, after the raycasts
  return root
}