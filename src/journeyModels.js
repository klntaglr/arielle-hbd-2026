import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const HP = Math.PI / 2
const NAME = 'Arielle' // palitan kung kailangan
const NAME_JP = 'アリエル'
const GRAD_DATE = 'November 2026'
const PATS_DATE = 'November 2026'

const MIN = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP","MS Mincho",serif'
const HAND = '"Yomogi","Klee One","Hiragino Maru Gothic ProN","Yu Gothic","Meiryo",sans-serif'
const SER = '"Cormorant Garamond","Times New Roman",serif'

const std = (color, roughness = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra })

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
  t.userData.run = run
  redraws?.push(run)
  return t
}

// draws an <img> (kahit SVG na walang intrinsic size) sa loob ng box
function fit(x, im, bx, by, bw, bh, cover) {
  if (!im.src) return
  const iw = im.naturalWidth || bw
  const ih = im.naturalHeight || bh
  const s = (cover ? Math.max : Math.min)(bw / iw, bh / ih)
  const dw = iw * s
  const dh = ih * s
  x.save()
  x.beginPath()
  x.rect(bx, by, bw, bh)
  x.clip()
  try {
    x.drawImage(im, bx + (bw - dw) / 2, by + (bh - dh) / 2, dw, dh)
  } catch {
    /* image not ready */
  }
  x.restore()
}

// SVG -> texture (buong canvas), tapos ibabalik ang aspect ratio ng SVG kapag alam na
function imgTex(w, h, url, redraws, onAspect) {
  const im = new Image()
  const t = canvasTex(w, h, (x) => {
    if (!im.src) return
    try {
      x.drawImage(im, 0, 0, w, h)
    } catch {
      /* image not ready */
    }
  }, redraws)
  im.onload = () => {
    t.userData.run()
    if (im.naturalWidth && im.naturalHeight) onAspect?.(im.naturalWidth / im.naturalHeight)
  }
  im.src = url
  return t
}

/* ---------- Japanese exam paper ---------- */
const examTex = (redraws) =>
  canvasTex(420, 594, (x, w, h) => {
    x.fillStyle = '#fffdf8'
    x.fillRect(0, 0, w, h)
    // pinong grid
    x.strokeStyle = 'rgba(120,160,200,0.18)'
    x.lineWidth = 1
    for (let gx = 20; gx < w; gx += 20) {
      x.beginPath()
      x.moveTo(gx, 100)
      x.lineTo(gx, h - 20)
      x.stroke()
    }
    for (let gy = 100; gy < h; gy += 20) {
      x.beginPath()
      x.moveTo(20, gy)
      x.lineTo(w - 20, gy)
      x.stroke()
    }
    x.textAlign = 'left'
    x.fillStyle = '#222'
    x.font = `700 36px ${MIN}`
    x.fillText('国語テスト', 26, 48)
    x.font = `16px ${MIN}`
    x.fillText('漢字の読み方', 30, 78)
    // name box
    x.strokeStyle = '#222'
    x.lineWidth = 1.5
    x.strokeRect(w - 188, 24, 166, 30)
    x.font = `14px ${MIN}`
    x.fillText('名前', w - 182, 40)
    x.fillStyle = '#2f4e9a'
    x.font = `20px ${HAND}`
    x.fillText(NAME_JP, w - 142, 41)
    // red score
    x.fillStyle = '#d33a4a'
    x.strokeStyle = '#d33a4a'
    x.font = `800 58px ${HAND}`
    x.fillText('100', w - 178, 98)
    x.font = `700 24px ${HAND}`
    x.fillText('点', w - 62, 100)
    x.lineWidth = 3.5
    x.beginPath()
    x.ellipse(w - 120, 88, 62, 30, -0.05, 0, 6.2832)
    x.stroke()
    // mga tanong
    const Q = [['桜', 'さくら'], ['旅', 'たび'], ['空港', 'くうこう'], ['夢', 'ゆめ'], ['誕生日', 'たんじょうび'], ['東京', 'とうきょう']]
    Q.forEach(([k, a], i) => {
      const y = 146 + i * 58
      x.fillStyle = '#222'
      x.font = `15px ${MIN}`
      x.fillText(`${i + 1}`, 26, y)
      x.font = `500 34px ${MIN}`
      x.fillText(k, 52, y)
      x.strokeStyle = '#555'
      x.lineWidth = 1.2
      x.strokeRect(190, y - 24, 150, 44)
      x.fillStyle = '#2f4e9a'
      x.font = `24px ${HAND}`
      x.fillText(a, 200, y - 1)
      // pulang 〇
      x.strokeStyle = '#d33a4a'
      x.lineWidth = 3.5
      x.beginPath()
      x.ellipse(w - 46, y - 2, 19, 17, 0.2, 0, 6.2832)
      x.stroke()
    })
    // 合格 hanko
    x.save()
    x.translate(w * 0.7, h * 0.9)
    x.rotate(-0.2)
    x.strokeStyle = '#d33a4a'
    x.lineWidth = 5
    x.strokeRect(-46, -46, 92, 92)
    x.fillStyle = '#d33a4a'
    x.textAlign = 'center'
    x.font = `800 40px ${MIN}`
    x.fillText('合', 0, -20)
    x.fillText('格', 0, 22)
    x.restore()
  }, redraws)

/* ---------- certificate (ornate layout, parang sa ref) ---------- */
function certTex(o, redraws) {
  const im = new Image()
  const t = canvasTex(880, 622, (x, w, h) => {
    x.fillStyle = '#fdfcf7'
    x.fillRect(0, 0, w, h)
    x.strokeStyle = '#c4c4c9'
    x.lineWidth = 2
    x.strokeRect(24, 24, w - 48, h - 48)
    // corner flourishes
    const corner = (cx, cy, sx, sy) => {
      x.save()
      x.translate(cx, cy)
      x.scale(sx, sy)
      x.strokeStyle = '#a9a9b0'
      x.lineWidth = 2.4
      x.lineCap = 'round'
      x.beginPath(); x.moveTo(0, 74); x.bezierCurveTo(0, 30, 30, 0, 74, 0); x.stroke()
      x.beginPath(); x.moveTo(12, 74); x.bezierCurveTo(12, 40, 40, 12, 74, 12); x.stroke()
      x.beginPath(); x.arc(26, 26, 9, 0, 6.2832); x.stroke()
      x.beginPath(); x.moveTo(26, 35); x.bezierCurveTo(26, 62, 42, 64, 50, 54); x.stroke()
      x.beginPath(); x.moveTo(35, 26); x.bezierCurveTo(62, 26, 64, 42, 54, 50); x.stroke()
      x.restore()
    }
    corner(24, 24, 1, 1)
    corner(w - 24, 24, -1, 1)
    corner(24, h - 24, 1, -1)
    corner(w - 24, h - 24, -1, -1)
    // top ornament
    x.strokeStyle = '#a9a9b0'
    x.lineWidth = 2
    ;[-1, 1].forEach((s) => {
      x.beginPath()
      x.moveTo(w / 2 + s * 40, 36)
      x.bezierCurveTo(w / 2 + s * 90, 20, w / 2 + s * 130, 52, w / 2 + s * 190, 36)
      x.stroke()
    })
    // seal o logo
    if (o.logo) {
      x.fillStyle = '#fff'
      x.beginPath(); x.arc(w / 2, 108, 54, 0, 6.2832); x.fill()
      x.strokeStyle = '#d4d4d8'
      x.lineWidth = 2
      x.stroke()
      fit(x, im, w / 2 - 44, 64, 88, 88, false)
    } else {
      x.fillStyle = '#7a1a24'
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * 6.2832
        x.beginPath(); x.arc(w / 2 + Math.cos(a) * 42, 108 + Math.sin(a) * 42, 9, 0, 6.2832); x.fill()
      }
      const rg = x.createRadialGradient(w / 2 - 10, 96, 4, w / 2, 108, 46)
      rg.addColorStop(0, '#a52a38')
      rg.addColorStop(1, '#6a1520')
      x.fillStyle = rg
      x.beginPath(); x.arc(w / 2, 108, 42, 0, 6.2832); x.fill()
      x.strokeStyle = 'rgba(255,200,200,0.35)'
      x.lineWidth = 2
      x.beginPath(); x.arc(w / 2, 108, 31, 0, 6.2832); x.stroke()
      x.fillStyle = '#e8b4b8'
      x.font = '44px "Great Vibes", cursive'
      x.fillText(NAME[0], w / 2, 110)
    }
    // titles
    x.fillStyle = '#1a2150'
    x.font = `700 92px ${SER}`
    x.fillText('CERTIFICATE', w / 2, 236)
    x.font = `600 42px ${SER}`
    try { x.letterSpacing = '4px' } catch { /* old browsers */ }
    x.fillText('OF ACHIEVEMENT', w / 2, 300)
    x.font = `500 20px ${SER}`
    x.fillStyle = '#2b3f7a'
    x.fillText('THIS CERTIFICATE IS PRESENTED TO', w / 2, 352)
    try { x.letterSpacing = '0px' } catch { /* old browsers */ }
    // pangalan
    x.fillStyle = '#1a2150'
    x.font = '76px "Great Vibes", cursive'
    x.fillText(NAME, w / 2, 418)
    x.strokeStyle = '#8a8a90'
    x.lineWidth = 1.5
    x.beginPath(); x.moveTo(190, 450); x.lineTo(w - 190, 450); x.stroke()
    x.fillStyle = '#2b3f7a'
    x.font = `500 18px ${SER}`
    x.fillText(o.line, w / 2, 490)
    // date + signature
    x.fillStyle = '#1a2150'
    x.font = '28px "Great Vibes", cursive'
    x.fillText(o.date, w * 0.3, 538)
    x.strokeStyle = '#8a8a90'
    x.beginPath(); x.moveTo(w * 0.3 - 110, 556); x.lineTo(w * 0.3 + 110, 556); x.stroke()
    x.beginPath(); x.moveTo(w * 0.7 - 110, 556); x.lineTo(w * 0.7 + 110, 556); x.stroke()
    x.strokeStyle = '#1a2150'
    x.lineWidth = 2
    x.beginPath()
    x.moveTo(w * 0.7 - 50, 540)
    x.bezierCurveTo(w * 0.7 - 30, 505, w * 0.7 - 20, 545, w * 0.7 - 5, 520)
    x.bezierCurveTo(w * 0.7 + 8, 505, w * 0.7 + 10, 545, w * 0.7 + 50, 530)
    x.stroke()
    x.fillStyle = '#2b3f7a'
    x.font = `500 17px ${SER}`
    x.fillText('Date', w * 0.3, 580)
    x.fillText('Signature', w * 0.7, 580)
    // PASSED badge (PATS lang)
    if (o.passed) {
      x.fillStyle = '#3f8f55'
      x.beginPath(); x.roundRect(w / 2 - 78, 516, 156, 46, 23); x.fill()
      x.strokeStyle = '#fff'
      x.lineWidth = 5
      x.lineCap = 'round'
      x.lineJoin = 'round'
      x.beginPath(); x.moveTo(w / 2 - 56, 540); x.lineTo(w / 2 - 46, 551); x.lineTo(w / 2 - 28, 528); x.stroke()
      x.fillStyle = '#fff'
      x.font = '800 26px Arial, sans-serif'
      x.fillText('PASSED', w / 2 + 16, 541)
    }
  }, redraws)
  if (o.logo) {
    im.onload = t.userData.run
    im.src = o.logo
  }
  return t
}
/* ---------- modern acrylic L-stand (jp.svg / jp1.svg) ---------- */
export function buildFrame(url, redraws) {
  const W = 0.13
  const H = 0.17
  const T = 0.003
  const LEAN = 0.2
  const PW = 0.116
  const PH = 0.15
  const g = new THREE.Group()

  const acrylic = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.04,
    metalness: 0,
    transparent: true,
    opacity: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    envMapIntensity: 2.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const edgeMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
  const edged = (geo, mesh) => {
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat))
    return mesh
  }

  // base na nakausli sa harap
  const baseGeo = new THREE.BoxGeometry(W, 0.003, 0.085)
  const base = edged(baseGeo, new THREE.Mesh(baseGeo, acrylic))
  base.position.set(0, 0.0015, 0.0325)
  g.add(base)

  // bilugang bend
  const bend = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, W, 16), acrylic)
  bend.rotation.z = Math.PI / 2
  bend.position.set(0, 0.0035, -0.01)
  g.add(bend)

  // nakasandal na sheet + litrato (pivot = bend)
  const lean = new THREE.Group()
  lean.position.set(0, 0.0035, -0.01)
  lean.rotation.x = -LEAN
  g.add(lean)

  const panelGeo = new THREE.BoxGeometry(W, H, T)
  const panel = edged(panelGeo, new THREE.Mesh(panelGeo, acrylic))
  panel.position.y = H / 2
  lean.add(panel)

  const im = new Image()
  const tex = canvasTex(512, Math.round(512 * (PH / PW)), (x, w, h) => {
    x.fillStyle = '#fff'
    x.fillRect(0, 0, w, h)
    const m = Math.round(w * 0.045)
    fit(x, im, m, m, w - 2 * m, h - 2 * m, true)
  }, redraws)
  im.onload = tex.userData.run
  im.src = url
  const photo = new THREE.Mesh(
    new THREE.PlaneGeometry(PW, PH),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.16 }),
  )
  photo.position.set(0, 0.007 + PH / 2, T / 2 + 0.0008)
  lean.add(photo)

  return g
}
/* ---------- journey set ---------- */
// urls = { pats, ticket, passport }
export function buildJourney(tier, redraws, urls) {
  const root = new THREE.Group()
  root.name = 'journey'
  const brass = std(0xc9a24a, 0.3, { metalness: 1, emissive: 0x3a2a10, emissiveIntensity: 0.3 })
  const black = std(0x16110f, 0.5)
  const paper = std(0xfffdf8, 0.85)

  const node = (x, y, z, ry, intro) => {
    const g = new THREE.Group()
    g.position.set(x, y, z)
    g.rotation.y = ry
    g.userData.intro = intro
    root.add(g)
    return g
  }

  // nakatayong card na nakasandal paatras, may brass ledge
  const card = (w, h, tex, { depth = 0.004, lean = -0.22, base = 0xfff3e2 } = {}) => {
    const g = new THREE.Group()
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, depth, 2, 0.0008), std(base, 0.5))
    body.position.y = h / 2
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.0008, h - 0.0008),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.12 }),
    )
    face.position.set(0, h / 2, depth / 2 + 0.0004)
    g.add(body, face)
    g.rotation.x = lean
    const wrap = new THREE.Group()
    wrap.add(g)
    const l = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.008, 0.012), brass)
    l.position.set(0, 0.004, depth / 2 + 0.01)
    wrap.add(l)
    return wrap
  }

  // nakalapag na slab, SVG ang nasa ibabaw. inaayos ang lapad kapag nabasa ang aspect ng SVG
  const lying = (w, h, d, url, texSize, mat) => {
    const baseA = w / h
    const wrap = new THREE.Group()
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, d, h, 3, Math.min(0.0018, d / 2.2)), mat)
    body.position.y = d / 2
    const tex = imgTex(texSize[0], texSize[1], url, redraws, (a) => {
      wrap.scale.x = a / baseA
    })
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.0006, h - 0.0006),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.55,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.1,
      }),
    )
    face.rotation.x = -HP
    face.position.y = d + 0.0004
    wrap.add(body, face)
    return wrap
  }

  // 1) Japanese exam papers
  {
    const g = node(-0.09, 0, 0.1, 0.15, { delay: 0.1, y: 0.12 })
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.0012, 0.12), paper)
      s.position.y = 0.0006 + i * 0.0013
      s.rotation.y = (i - 1) * 0.09
      g.add(s)
    }
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.12), new THREE.MeshStandardMaterial({ map: examTex(redraws), roughness: 0.85 }))
    top.rotation.x = -HP
    top.rotation.z = 0.05
    top.position.y = 3 * 0.0013 + 0.0004
    g.add(top)
  }

  // 2) passport (nakahiga)
  {
    const g = node(-0.01, 0.0052, 0.115, 0.35, { delay: 0.25, y: 0.14 })
    g.add(
      lying(
        0.076, 0.106, 0.008, urls.passport, [400, 558],
        new THREE.MeshPhysicalMaterial({ color: 0xf4bcc9, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0xffe3ea), sheenRoughness: 0.5 }),
      ),
    )
  }

  // 3) Tokyo ticket (nakahiga)
  {
    const g = node(0.03, 0.0136, 0.12, -0.25, { delay: 0.4, y: 0.14 })
    g.add(lying(0.062, 0.13, 0.0018, urls.ticket, [400, 838], std(0xffffff, 0.5)))
  }

  // 4) certificate (graduate + PATS passed)
  {
    const g = node(0.0, 0, -0.04, 0, { delay: 0.55, y: 0.14 })
    g.add(
      card(0.15, 0.106, certTex({ logo: urls.pats, line: 'HAS GRADUATED AND PASSED THE PATS EXAMINATION IN EXCELLENCE.', date: GRAD_DATE }, redraws)),
    )
  }

  // 6) graduation cap
  {
    const g = node(0.13, 0, 0.03, -0.4, { delay: 0.85, y: 0.16, ry: 0.8 })
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.006, 0.09), black)
    board.position.y = 0.04
    board.rotation.y = Math.PI / 4
    g.add(board)
    const skull = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.034, 28), black)
    skull.position.y = 0.021
    g.add(skull)
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.004, 12, 8), brass)
    btn.position.y = 0.0445
    g.add(btn)
    const cordPts = [[0, 0.0445, 0], [0.03, 0.046, 0.005], [0.058, 0.042, 0.002], [0.064, 0.03, 0], [0.064, 0.016, 0]].map((p) => new THREE.Vector3(...p))
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cordPts), 24, 0.0012, 6), brass))
    const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0055, 0.024, 10), brass)
    tassel.position.set(0.064, 0.008, 0)
    g.add(tassel)
  }

  // 7) dalawang acrylic L-stand frames sa likod (kasama sa 3D view)
  ;[[-0.075, 0.05, urls.jp, 0.05], [0.075, -0.05, urls.jp1, 0.15]].forEach(([fx, ry, url, delay]) => {
    const g = node(fx, 0, -0.15, ry, { delay, y: 0.1 })
    g.add(buildFrame(url, redraws))
  })

  return root
}