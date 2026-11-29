import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const HP = Math.PI / 2
const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y))
const V3 = (x, y, z) => new THREE.Vector3(x, y, z)

/* ---------- helpers ---------- */
function canvasTex(w, h, draw, redraws) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  const run = () => {
    const x = c.getContext('2d')
    x.clearRect(0, 0, w, h)
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    draw(x, w, h)
    t.needsUpdate = true
  }
  run()
  redraws?.push(run)
  return t
}

const decal = (map, w, h, opts = {}) =>
  new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.4, depthWrite: false, ...opts }),
  )

// merges all parts that share a material into one mesh
function kit() {
  const lists = new Map()
  const tmp = new THREE.Object3D()
  return {
    add(mat, geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
      const g = geo.index ? geo.toNonIndexed() : geo.clone()
      tmp.position.set(...p)
      tmp.rotation.set(...r)
      tmp.scale.set(...s)
      tmp.updateMatrix()
      g.applyMatrix4(tmp.matrix)
      if (!lists.has(mat)) lists.set(mat, [])
      lists.get(mat).push(g)
    },
    into(parent) {
      lists.forEach((l, mat) => {
        parent.add(new THREE.Mesh(mergeGeometries(l), mat))
        l.forEach((g) => g.dispose())
      })
      return parent
    },
  }
}

const sub = (parent, x, y, z, intro) => {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  if (intro) g.userData.intro = intro
  parent.add(g)
  return g
}

const std = (color, roughness, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })

function stadium(w, d, h, bevel) {
  const W = w - bevel * 2
  const D = d - bevel * 2
  const r = D / 2
  const s = new THREE.Shape()
  s.absarc(W / 2 - r, 0, r, -HP, HP, false)
  s.absarc(-W / 2 + r, 0, r, HP, HP * 3, false)
  const g = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 })
  g.rotateX(-HP)
  g.translate(0, bevel, 0)
  return g
}

const cyl = (rt, rb, h, seg = 32) => new THREE.CylinderGeometry(rt, rb, h, seg)

/* ---------- Dyson Airwrap ---------- */
export function buildDyson(tier) {
  const low = tier === 'low'
  const root = new THREE.Group()
  const rose = std(0xcf9486, 0.26, { metalness: 0.85, emissive: 0x4a221c, emissiveIntensity: 0.3 }) // rose-gold metal
  const pink = std(0xf2d2d2, 0.36, { emissive: 0x3a2224, emissiveIntensity: 0.18 }) // light blush (lid)
  const blush = std(0xf0d3d0, 0.38, { emissive: 0x3a2224, emissiveIntensity: 0.2 }) // wand body
  const wine = std(0xf7e9e9, 0.5, { emissive: 0x3a3032, emissiveIntensity: 0.2 }) // case base, near-white
  const black = std(0xe2b2a8, 0.36, { metalness: 0.35, emissive: 0x4a221c, emissiveIntensity: 0.15 }) // blush-rose parts
  const gloss = std(0xf0d0cc, 0.3, { metalness: 0.1, emissive: 0x3a2224, emissiveIntensity: 0.15 }) // brush heads
  const bristle = std(0x151214, 0.4) // real black bristles + cord
  const blue = new THREE.MeshBasicMaterial({ color: 0x8fe0ff })

  // case
  const box = sub(root, 0, 0, -0.1, { delay: 0.1, y: 0.12 })
  const k = kit()
  k.add(wine, stadium(0.34, 0.15, 0.088, 0.008))
  k.add(black, stadium(0.336, 0.146, 0.006, 0.001), [0, 0.087, 0])
  k.add(pink, stadium(0.342, 0.152, 0.044, 0.01), [0, 0.092, 0])
  k.into(box)
  const logo = decal(
    canvasTex(256, 80, (x) => {
      x.fillStyle = '#b07a7e'
      x.font = '500 54px "Helvetica Neue", Arial, sans-serif'
      x.fillText('dyson', 128, 40)
    }),
    0.074, 0.023,
  )
  logo.rotation.x = -HP
  logo.position.set(0, 0.1368, 0.012)
  box.add(logo)

  // bristle brush
  const bristleGeo = cyl(0.00035, 0.0007, 0.012, 5)
  const brush = (g, r, h, y0) => {
    const around = low ? 18 : 30
    const rows = low ? 11 : 17
    const im = new THREE.InstancedMesh(bristleGeo, bristle, around * rows)
    const o = new THREE.Object3D()
    const dir = V3(0, 0, 0)
    const up = V3(0, 1, 0)
    let n = 0
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < around; i++) {
        const a = ((i + (j % 2) * 0.5) / around) * Math.PI * 2
        dir.set(Math.cos(a), 0.12, Math.sin(a)).normalize()
        o.position.set(Math.cos(a) * (r + 0.004), y0 + (j / (rows - 1)) * h, Math.sin(a) * (r + 0.004))
        o.quaternion.setFromUnitVectors(up, dir)
        o.updateMatrix()
        im.setMatrixAt(n++, o.matrix)
      }
    g.add(im)
  }
  const stand = (a, r) => {
    a.add(gloss, cyl(r * 0.92, r, 0.026), [0, 0.013, 0])
    a.add(black, cyl(r * 0.8, r * 0.8, 0.006), [0, 0.029, 0])
  }

  // 1 curling barrel
  let g = sub(root, -0.118, 0, 0.026, { delay: 0.3, y: 0.18 })
  let a = kit()
  stand(a, 0.021)
  a.add(black, cyl(0.0135, 0.0155, 0.09), [0, 0.075, 0])
  a.add(gloss, new THREE.BoxGeometry(0.0025, 0.088, 0.002), [0.006, 0.075, 0.0135])
  a.add(rose, cyl(0.0115, 0.0138, 0.008), [0, 0.124, 0])
  a.add(rose, cyl(0.006, 0.006, 0.008), [0, 0.132, 0])
  a.into(g)
  g.rotation.z = 0.08

  // 2 oval ring
  g = sub(root, -0.062, 0, 0.026, { delay: 0.4, y: 0.18 })
  a = kit()
  stand(a, 0.021)
  a.add(black, cyl(0.011, 0.015, 0.014), [0, 0.039, 0])
  a.add(rose, new THREE.TorusGeometry(0.0185, 0.0068, 16, 48), [0, 0.087, 0], [0, 0, 0], [1, 1.75, 1.15])
  a.into(g)

  // 3 large round brush, 4 small round brush
  ;[[0.002, 0.026, 0.078, false, 0.5], [0.068, 0.02, 0.07, true, 0.6]].forEach(([bx, r, h, knob, delay]) => {
    g = sub(root, bx, 0, 0.026, { delay, y: 0.18 })
    a = kit()
    stand(a, r * 0.78)
    a.add(black, cyl(r * 0.6, r * 0.7, 0.012), [0, 0.038, 0])
    a.add(gloss, cyl(r, r, h), [0, 0.046 + h / 2, 0])
    a.add(gloss, cyl(r * 1.2, r * 1.28, 0.012), [0, 0.052 + h, 0])
    if (knob) {
      a.add(rose, cyl(0.0095, 0.0105, 0.016), [0, 0.065 + h, 0])
      a.add(rose, cyl(0.006, 0.0095, 0.004), [0, 0.075 + h, 0])
    }
    a.into(g)
    brush(g, r, h - 0.006, 0.05)
  })

  // 5 flat smoothing attachment
  g = sub(root, 0.13, 0, 0.026, { delay: 0.7, y: 0.18 })
  a = kit()
  a.add(black, cyl(0.011, 0.013, 0.022), [0, 0.011, 0])
  a.add(gloss, new RoundedBoxGeometry(0.03, 0.026, 0.027, 3, 0.006), [0, 0.032, 0])
  ;[-1, 1].forEach((s) => {
    a.add(black, new RoundedBoxGeometry(0.013, 0.082, 0.026, 3, 0.005), [s * 0.0095, 0.082, 0], [0, 0, -s * 0.075])
    a.add(gloss, new RoundedBoxGeometry(0.013, 0.018, 0.025, 3, 0.005), [s * 0.016, 0.127, 0], [0, 0, -s * 0.42])
  })
  a.add(rose, new THREE.BoxGeometry(0.0028, 0.07, 0.002), [0.0015, 0.08, 0.0138], [0, 0, -0.04])
  a.into(g)

  // main wand, lying diagonally
  g = sub(root, -0.012, 0.0225, 0.112, { delay: 0.9, y: 0.09 })
  g.rotation.y = -0.23
  a = kit()
  const along = (mat, r1, r2, len, x) => a.add(mat, cyl(r2, r1, len), [x, 0, 0], [0, 0, -HP])
  along(rose, 0.006, 0.009, 0.008, -0.176)
  along(rose, 0.0105, 0.0105, 0.006, -0.169)
  along(black, 0.0148, 0.016, 0.116, -0.108)
  a.add(gloss, new THREE.BoxGeometry(0.114, 0.002, 0.003), [-0.108, 0.0158, 0.004])
  along(black, 0.019, 0.019, 0.008, -0.046)
  along(rose, 0.022, 0.022, 0.022, -0.031)
  along(blush, 0.0208, 0.0192, 0.132, 0.046)
  along(rose, 0.0205, 0.0205, 0.004, 0.114)
  along(black, 0.019, 0.01, 0.014, 0.17)
  along(black, 0.008, 0.006, 0.026, 0.188)
  for (let i = 0; i < 4; i++) along(gloss, 0.0088, 0.0088, 0.002, 0.181 + i * 0.005)
  a.add(rose, cyl(0.0062, 0.0062, 0.003), [-0.002, 0.0207, 0.002])
  a.add(blue, new THREE.BoxGeometry(0.011, 0.0012, 0.0028), [0.022, 0.0207, 0.002])
  a.add(rose, new THREE.SphereGeometry(0.0028, 10, 8), [0.082, 0.0197, 0.002], [0, 0, 0], [1, 0.5, 1])
  a.add(bristle, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0.198, 0, 0), V3(0.222, -0.012, 0.004), V3(0.238, -0.018, 0.026), V3(0.236, -0.018, 0.058)]), 32, 0.0045, 8), [0, 0, 0])
  a.into(g)
  const mesh = canvasTex(256, 64, (x, w, h) => {
    x.fillStyle = '#c0867a'
    x.fillRect(0, 0, w, h)
    x.fillStyle = '#3a1a16'
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 44; c++) {
        x.beginPath()
        x.arc(c * 6 + (r % 2) * 3, r * 7 + 4, 1.9, 0, 6.2832)
        x.fill()
      }
  })
  const filter = new THREE.Mesh(cyl(0.0222, 0.0222, 0.048), std(0xffffff, 0.3, { map: mesh, metalness: 0.7, emissive: 0x2a1410, emissiveIntensity: 0.4 }))
  filter.rotation.z = -HP
  filter.position.x = 0.139
  g.add(filter)

  return root
}

/* ---------- Canon G7X + gift box ---------- */
export function buildCanon(tier, redraws) {
  const root = new THREE.Group()
  const leather = std(0x121113, 0.72)
  const plastic = std(0x0b0a0c, 0.24, { metalness: 0.3 })
  const rim = std(0x2c2b30, 0.22, { metalness: 0.8 })
  const silver = std(0xd6d6da, 0.2, { metalness: 1, emissive: 0x333338, emissiveIntensity: 0.4 })
  const satin = new THREE.MeshPhysicalMaterial({ color: 0xf4b6bd, roughness: 0.3, sheen: 1, sheenColor: new THREE.Color(0xffffff), sheenRoughness: 0.3, emissive: 0x8a4a50, emissiveIntensity: 0.22 })

  /* box */
  const bx = sub(root, 0, 0, -0.12, { delay: 0.1, y: 0.14 })
  const face = canvasTex(1024, 864, (x) => {
    const T = '"Times New Roman", serif'
    const rr = (px, py, w, h, r, fill) => {
      x.fillStyle = fill
      x.beginPath()
      x.roundRect(px, py, w, h, r)
      x.fill()
    }

    // navy lid band + near-black product window
    const bg = x.createLinearGradient(0, 0, 0, 864)
    bg.addColorStop(0, '#141a45')
    bg.addColorStop(0.27, '#0c1131')
    bg.addColorStop(0.29, '#07080f')
    bg.addColorStop(1, '#04050a')
    x.fillStyle = bg
    x.fillRect(0, 0, 1024, 864)
    x.fillStyle = 'rgba(120,130,190,0.35)'
    x.fillRect(0, 248, 1024, 3)

    x.textBaseline = 'alphabetic'
    x.textAlign = 'left'
    x.fillStyle = '#fff'
    x.font = `italic 700 104px ${T}`
    x.fillText('Canon', 58, 128)

    // product picture (procedural stand-in): body, grip, dial, lens
    const camBody = x.createLinearGradient(0, 300, 0, 640)
    camBody.addColorStop(0, '#26262c')
    camBody.addColorStop(0.08, '#141418')
    camBody.addColorStop(1, '#08080a')
    rr(70, 300, 650, 335, 34, camBody)
    rr(84, 470, 150, 150, 26, '#0c0c0f')
    rr(130, 280, 110, 28, 8, '#1c1c20')
    x.fillStyle = '#d8d8de'
    x.font = `italic 700 46px ${T}`
    x.fillText('Canon', 130, 392)

    const lx = 560
    const ly = 470
    const disc = (r, c0, c1) => {
      const g = x.createRadialGradient(lx - r * 0.3, ly - r * 0.3, r * 0.1, lx, ly, r)
      g.addColorStop(0, c0)
      g.addColorStop(1, c1)
      x.fillStyle = g
      x.beginPath()
      x.arc(lx, ly, r, 0, 6.2832)
      x.fill()
    }
    disc(185, '#2a2a30', '#050506') // outer barrel
    disc(150, '#3a3a42', '#0e0e12') // zoom ring
    rr(lx - 105, ly - 92, 210, 184, 16, '#0a0a0e') // square front housing
    disc(86, '#3c4b9a', '#0a0c24') // glass
    disc(56, '#5a3a8a', '#0b0818')
    disc(24, '#0a0a14', '#000')
    x.fillStyle = 'rgba(255,255,255,0.28)'
    x.beginPath()
    x.ellipse(lx - 38, ly - 44, 22, 11, -0.7, 0, 6.2832)
    x.fill()

    // spec icon row
    rr(120, 672, 52, 42, 8, '#2f56c8')
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.fillStyle = '#fff'
    x.font = '700 20px Arial, sans-serif'
    x.fillText('20.3', 146, 694)
    x.strokeStyle = '#b8bcd0'
    x.lineWidth = 2
    x.beginPath()
    x.roundRect(240, 672, 56, 42, 6)
    x.stroke()
    x.fillStyle = '#b8bcd0'
    x.fillText('4K', 268, 694)
    x.fillText('24mm', 360, 694)

    // Wi-Fi CERTIFIED + Bluetooth
    x.textAlign = 'left'
    x.textBaseline = 'alphabetic'
    x.fillStyle = '#fff'
    x.font = '800 50px Arial, sans-serif'
    x.fillText('Wi-Fi', 125, 796)
    x.font = '700 15px Arial, sans-serif'
    x.fillText('CERTIFIED', 130, 820)
    rr(300, 768, 36, 36, 8, '#1a4fc4')
    x.textAlign = 'center'
    x.textBaseline = 'middle'
    x.font = '800 24px Arial, sans-serif'
    x.fillText('B', 318, 787)
    x.textAlign = 'left'
    x.textBaseline = 'alphabetic'
    x.font = '600 26px Arial, sans-serif'
    x.fillText('Bluetooth', 346, 797)

    // model name
    x.textAlign = 'right'
    x.fillStyle = '#fff'
    x.font = 'italic 700 58px Arial, sans-serif'
    x.fillText('PowerShot', 985, 612, 232)
    x.font = 'italic 800 84px Arial, sans-serif'
    x.fillText('SX740 HS', 985, 735, 360)
  }, redraws)
  const W = 0.22
  const H = 0.186
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, 0.07, 3, 0.003), std(0x0c1030, 0.55))
  body.position.y = H / 2
  bx.add(body)
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.005, H - 0.005), std(0xffffff, 0.35, { map: face, emissive: 0xffffff, emissiveMap: face, emissiveIntensity: 0.18 }))
  front.position.set(0, H / 2, 0.0353)
  bx.add(front)

  // ribbon + bow
  const rib = sub(bx, 0, H * 0.5, 0, { delay: 0.75, y: 0.1 })
  const r = kit()
  r.add(satin, new THREE.BoxGeometry(W + 0.002, 0.016, 0.073))
  const loop = new THREE.Shape()
  loop.moveTo(0, 0.003)
  loop.bezierCurveTo(0.016, 0.022, 0.052, 0.03, 0.056, 0.012)
  loop.bezierCurveTo(0.06, -0.008, 0.026, -0.016, 0, -0.005)
  const hole = new THREE.Path()
  hole.moveTo(0.012, 0.003)
  hole.bezierCurveTo(0.022, 0.012, 0.038, 0.015, 0.04, 0.008)
  hole.bezierCurveTo(0.036, 0.002, 0.022, 0.001, 0.012, 0.003)
  loop.holes.push(hole)
  const tailS = new THREE.Shape()
  tailS.moveTo(-0.002, 0)
  tailS.lineTo(0.008, 0)
  tailS.bezierCurveTo(0.018, -0.02, 0.032, -0.038, 0.048, -0.05)
  tailS.lineTo(0.032, -0.049)
  tailS.lineTo(0.026, -0.064)
  tailS.bezierCurveTo(0.014, -0.046, 0.004, -0.026, -0.002, 0)
  const ex = (s) => new THREE.ExtrudeGeometry(s, { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0014, bevelSize: 0.001, bevelSegments: 3, curveSegments: 24 })
  const lg = ex(loop)
  const tg = ex(tailS)
  ;[0, Math.PI].forEach((ry) => {
    r.add(satin, lg, [0, 0, 0.0395], [0, ry === 0 ? 0 : Math.PI, 0], [1, 1, ry === 0 ? 1 : -1])
    r.add(satin, tg, [0, -0.002, 0.0378], [0, ry === 0 ? 0 : Math.PI, 0], [1, 1, ry === 0 ? 1 : -1])
  })
  r.add(satin, new RoundedBoxGeometry(0.016, 0.019, 0.012, 3, 0.005), [0, 0, 0.042])
  r.into(rib)

  /* camera: Canon PowerShot SX740 HS, standing and facing the viewer
     reference scale: 700px body width = 0.152m, so 1px = 0.000217m */
  const cam = sub(root, 0.012, 0.004, 0.08, { delay: 0.4, y: 0.16, ry: -1.2 })
  cam.rotation.set(-0.1, 0.12, 0)
  const BH = 0.085
  const c = kit()
  // body + slim lighter top plate
  c.add(leather, new RoundedBoxGeometry(0.152, BH, 0.042, 4, 0.005), [0, BH / 2, 0])
  c.add(plastic, new RoundedBoxGeometry(0.1524, 0.006, 0.0424, 3, 0.002), [0, BH - 0.003, 0])
  // grip bulge (left side of the front view)
  c.add(leather, new RoundedBoxGeometry(0.042, 0.074, 0.012, 4, 0.006), [-0.053, 0.033, 0.019])
  // lens barrel: outer ring, rounded-square housing, glass barrel
  const L = [0.0104, 0.0375]
  const ring = (mat, rad, depth, z) => c.add(mat, cyl(rad, rad, depth, 64), [L[0], L[1], z], [HP, 0, 0])
  ring(plastic, 0.0404, 0.012, 0.027)
  c.add(rim, new THREE.TorusGeometry(0.0402, 0.001, 8, 96), [L[0], L[1], 0.033])
  c.add(plastic, new RoundedBoxGeometry(0.0427, 0.037, 0.0024, 3, 0.0012), [L[0], L[1], 0.0342])
  ring(plastic, 0.0205, 0.003, 0.0358)
  c.add(rim, new THREE.TorusGeometry(0.0205, 0.0008, 8, 64), [L[0], L[1], 0.0372])
  // knurled mode dial, top-left
  const dial = [-0.0428, BH + 0.0022, 0.004]
  c.add(plastic, cyl(0.0092, 0.0108, 0.0045, 32), dial)
  for (let i = 0; i < 28; i++) {
    const an = (i / 28) * Math.PI * 2
    c.add(rim, new THREE.BoxGeometry(0.0007, 0.0036, 0.0007), [dial[0] + Math.cos(an) * 0.0101, dial[1], dial[2] + Math.sin(an) * 0.0101], [0, -an, 0])
  }
  // AF-assist lamp
  c.add(rim, new THREE.SphereGeometry(0.0022, 12, 8), [-0.0247, 0.071, 0.0213], [0, 0, 0], [1, 1, 0.4])
  c.into(cam)

  // lens face: 512 canvas px = 0.0404m (186px in the reference)
  const lensTex = canvasTex(1024, 1024, (x) => {
    x.translate(512, 512)
    const disc = (r, fill) => {
      x.fillStyle = fill
      x.beginPath()
      x.arc(0, 0, r, 0, 6.2832)
      x.fill()
    }
    disc(512, '#08080a') // outer black barrel
    const rg = x.createRadialGradient(0, 0, 330, 0, 0, 454)
    rg.addColorStop(0, '#1c1c20')
    rg.addColorStop(0.5, '#34343a')
    rg.addColorStop(1, '#1a1a1e')
    disc(454, rg) // grey zoom-text ring
    disc(330, '#0b0b0d') // dark inner
    x.lineWidth = 4
    x.strokeStyle = 'rgba(160,160,170,0.35)'
    x.beginPath()
    x.arc(0, 0, 454, 0, 6.2832)
    x.stroke()
    x.strokeStyle = 'rgba(255,255,255,0.18)' // edge highlight, upper-left
    x.lineWidth = 10
    x.beginPath()
    x.arc(0, 0, 490, 3.4, 4.4)
    x.stroke()
    x.fillStyle = '#9a9aa2'
    x.font = '600 46px Arial, sans-serif'
    const arcText = (s, mid, flip) => {
      const step = 0.073
      for (let i = 0; i < s.length; i++) {
        const an = mid + (i - (s.length - 1) / 2) * step * (flip ? -1 : 1)
        x.save()
        x.rotate(an)
        x.translate(0, -413)
        if (flip) x.rotate(Math.PI)
        x.fillText(s[i], 0, 0)
        x.restore()
      }
    }
    arcText('CANON ZOOM LENS 40× IS', -0.2, false)
    arcText('4.3-172.0mm 1:3.3-6.9', Math.PI, true)
  }, redraws)
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.0404, 96), std(0xffffff, 0.35, { map: lensTex, metalness: 0.2, emissive: 0xffffff, emissiveMap: lensTex, emissiveIntensity: 0.14 }))
  lens.position.set(L[0], L[1], 0.0332)
  cam.add(lens)

  // front glass: 256 canvas px = 0.0196m (87px in the reference)
  const glassTex = canvasTex(512, 512, (x) => {
    x.translate(256, 256)
    const disc = (r, fill) => {
      x.fillStyle = fill
      x.beginPath()
      x.arc(0, 0, r, 0, 6.2832)
      x.fill()
    }
    disc(256, '#040405')
    const g = x.createRadialGradient(-30, -34, 10, 0, 0, 232)
    g.addColorStop(0, '#3a2a5e')
    g.addColorStop(0.3, '#1a1030')
    g.addColorStop(0.62, '#241038')
    g.addColorStop(0.88, '#10201a')
    g.addColorStop(1, '#050506')
    disc(232, g)
    x.lineCap = 'round'
    x.lineWidth = 22
    x.strokeStyle = 'rgba(80,190,130,0.45)' // green fringe, lower-left
    x.beginPath()
    x.arc(0, 0, 190, 2.2, 3.4)
    x.stroke()
    x.strokeStyle = 'rgba(150,90,220,0.35)' // violet fringe, upper-right
    x.beginPath()
    x.arc(0, 0, 170, -1.2, -0.2)
    x.stroke()
    x.lineWidth = 8
    x.strokeStyle = 'rgba(200,90,170,0.6)' // pink ring
    x.beginPath()
    x.arc(0, 0, 100, 0, 6.2832)
    x.stroke()
    disc(78, '#0a0f1c') // dark centre element
    x.lineWidth = 3
    x.strokeStyle = 'rgba(150,150,170,0.4)'
    x.beginPath()
    x.arc(0, 0, 78, 0, 6.2832)
    x.stroke()
    x.fillStyle = 'rgba(255,255,255,0.3)'
    x.beginPath()
    x.ellipse(-70, -80, 34, 16, -0.7, 0, 6.2832)
    x.fill()
    x.fillStyle = 'rgba(255,255,255,0.5)'
    x.beginPath()
    x.arc(-22, -26, 5, 0, 6.2832)
    x.fill()
  }, redraws)
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.0196, 64), std(0xffffff, 0.08, { map: glassTex, metalness: 0.2, emissive: 0xffffff, emissiveMap: glassTex, emissiveIntensity: 0.22 }))
  glass.position.set(L[0], L[1], 0.0375)
  cam.add(glass)

  const word = (text, font, w, h, x, y, color = '#f4f4f6') => {
    const m = decal(
      canvasTex(256, 80, (cx) => {
        cx.fillStyle = color
        cx.font = font
        cx.fillText(text, 128, 42)
      }, redraws),
      w, h, { emissive: 0x777777 },
    )
    m.position.set(x, y, 0.0221)
    cam.add(m)
  }
  word('Canon', '700 68px "Times New Roman", serif', 0.043, 0.0134, -0.0525, 0.0733, '#c4c4ca')
  word('SX740 HS', '700 50px Arial, sans-serif', 0.025, 0.0078, 0.056, 0.0054, '#cfcfd4')

  // "40x OPTICAL ZOOM" badge (68x60px in the reference)
  const zoomBadge = decal(
    canvasTex(256, 226, (cx) => {
      cx.fillStyle = '#f2f2f4'
      cx.font = '700 118px Arial, sans-serif'
      cx.fillText('40×', 128, 72)
      cx.font = '700 38px Arial, sans-serif'
      cx.letterSpacing = '3px'
      cx.fillText('OPTICAL', 128, 152)
      cx.fillText('ZOOM', 128, 202)
    }, redraws),
    0.0148, 0.01307, { emissive: 0x555555 },
  )
  zoomBadge.position.set(0.0586, 0.0677, 0.0221)
  cam.add(zoomBadge)

  // rubber grip pad with diagonal texture (flip moveTo/lineTo to mirror the direction)
  const gripTex = canvasTex(128, 256, (x, w, h) => {
    x.beginPath()
    x.roundRect(0, 0, w, h, 18)
    x.clip()
    x.fillStyle = '#0d0d0f'
    x.fillRect(0, 0, w, h)
    x.strokeStyle = '#232327'
    x.lineWidth = 7
    for (let i = -h; i < w + h; i += 18) {
      x.beginPath()
      x.moveTo(i, h)
      x.lineTo(i + h, 0)
      x.stroke()
    }
  }, redraws)
  const grip = decal(gripTex, 0.0276, 0.0597, { roughness: 0.85 })
  grip.position.set(-0.053, 0.03, 0.0253)
  cam.add(grip)

  // pop-up flash, raised on a scissor linkage (head 177px wide, window 112px in the reference)
  const flash = sub(cam, 0.0512, BH, -0.003, { delay: 1.35, y: -0.034 })
  const f = kit()
  const glow = std(0xeef0f4, 0.3, { emissive: 0x9a9ca4, emissiveIntensity: 0.5 })
  ;[-1, 1].forEach((s) => {
    f.add(plastic, new THREE.BoxGeometry(0.0028, 0.0137, 0.006), [s * 0.0135, 0.00685, 0])
    f.add(rim, new THREE.BoxGeometry(0.0009, 0.0155, 0.0012), [0, 0.00685, 0.003], [0, 0, s * 0.62])
  })
  f.add(silver, cyl(0.0013, 0.0013, 0.011, 10), [0.0045, 0.0069, 0.0035])
  f.add(plastic, new RoundedBoxGeometry(0.0384, 0.0113, 0.014, 3, 0.0018), [0, 0.0194, 0])
  f.add(glow, new THREE.BoxGeometry(0.0243, 0.0052, 0.0008), [0, 0.0198, 0.0072])
  for (let i = 0; i < 13; i++) f.add(rim, new THREE.BoxGeometry(0.0003, 0.0052, 0.0006), [-0.0108 + i * 0.0018, 0.0198, 0.0077])
  f.into(flash)

  return root
}