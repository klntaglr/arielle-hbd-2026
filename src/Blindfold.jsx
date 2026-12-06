import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'

const SEG_X = 64
const SEG_Y = 96
const FOV = 30
const DIST = 4
const R = 0.13 // roll radius of the cloth bend
const THETA_MAX = 2.4
const COS_T = Math.cos(THETA_MAX)
const SIN_T = Math.sin(THETA_MAX)
const ARC_END_Y = -R * SIN_T
const ARC_END_Z = R * (1 - COS_T)
const SLOPE = 0.2 // one side lifts first (hands pull at an angle)
const BG = '#050304'

const smooth = (t) => t * t * (3 - 2 * t)

const wrinkle = (x, y) =>
  0.01 * Math.sin(x * 7 + y * 2) +
  0.006 * Math.sin(x * 19 - y * 5 + 1.7) +
  0.004 * Math.sin(y * 13 + x * 3)

// procedural plain-weave normal map (128px tile, 16 threads)
function makeWeaveNormalMap() {
  const size = 128
  const tile = 8
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(size, size)
  const h = new Float32Array(size * size)

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = (x % tile) / tile
      const v = (y % tile) / tile
      const over = (Math.floor(x / tile) + Math.floor(y / tile)) & 1
      const thread = over ? Math.sin(Math.PI * u) : Math.sin(Math.PI * v)
      const fuzz = (((x * 73856093) ^ (y * 19349663)) & 255) / 255
      h[y * size + x] = thread * 0.9 + fuzz * 0.1
    }
  }

  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = at(x + 1, y) - at(x - 1, y)
      const dy = at(x, y + 1) - at(x, y - 1)
      const nx = -dx * 2.2
      const ny = -dy * 2.2
      const l = Math.hypot(nx, ny, 1)
      const o = (y * size + x) * 4
      img.data[o] = (nx / l * 0.5 + 0.5) * 255
      img.data[o + 1] = (ny / l * 0.5 + 0.5) * 255
      img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255
      img.data[o + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

export default function Blindfold({ sceneRef, onDone }) {
  const hostRef = useRef(null)
  const leakRef = useRef(null)
  const vigRef = useRef(null)
  const doneRef = useRef(onDone)

  useEffect(() => {
    doneRef.current = onDone
  }, [onDone])

  useLayoutEffect(() => {
    const host = hostRef.current
    const leak = leakRef.current
    const vig = vigRef.current
    const sceneEl = sceneRef.current
    const lowEnd = (navigator.hardwareConcurrency || 4) < 6 || (navigator.deviceMemory || 4) < 4
    let finished = false

    // the scene behind starts dark + blurred, then "comes into focus"
    const proxy = { blur: lowEnd ? 0 : 6, bright: 0.35 }
    const applyFocus = () => {
      sceneEl.style.filter =
        proxy.blur < 0.05 && proxy.bright > 0.995
          ? 'none'
          : `blur(${proxy.blur.toFixed(2)}px) brightness(${proxy.bright.toFixed(3)})`
    }
    applyFocus()

    const finish = () => {
      if (finished) return
      finished = true
      sceneEl.style.filter = 'none'
      doneRef.current()
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let renderer = null
    if (!reduce) {
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !lowEnd,
          alpha: true,
          stencil: false,
          powerPreference: 'high-performance',
        })
      } catch {
        renderer = null
      }
    }

    // reduced motion / no WebGL: calm crossfade instead of the cloth
    if (!renderer) {
      host.style.background = BG
      leak.style.display = 'none'
      vig.style.display = 'none'
      const calm = gsap.timeline({ onComplete: finish })
      calm
        .to(proxy, { blur: 0, bright: 1, duration: 1.8, ease: 'power1.out', onUpdate: applyFocus }, 0)
        .to(host, { opacity: 0, duration: 1.4, ease: 'power1.inOut' }, 0.4)
      return () => {
        calm.kill()
        sceneEl.style.filter = 'none'
      }
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowEnd ? 1 : 1.25))
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20)
    camera.position.set(0, 0, DIST)

    scene.add(new THREE.HemisphereLight(0xfff1f6, 0x2a1a22, 1.1))
    const key = new THREE.DirectionalLight(0xffe9f0, 2.4)
    key.position.set(-1.6, 2.2, 3)
    scene.add(key)

    const normalMap = makeWeaveNormalMap()
    const geometry = new THREE.PlaneGeometry(1, 1, lowEnd ? 32 : SEG_X, lowEnd ? 48 : SEG_Y)
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x1b1418,
      roughness: 0.9,
      metalness: 0,
      sheen: 1,
      sheenColor: new THREE.Color(0x6d4a58),
      sheenRoughness: 0.6,
      normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      side: THREE.DoubleSide,
    })
    const cloth = new THREE.Mesh(geometry, material)
    cloth.frustumCulled = false
    scene.add(cloth)

    const pos = geometry.attributes.position
    const grid = Float32Array.from(pos.array) // unit-plane coords (-0.5..0.5)
    const dims = { w: 1, h: 1 }
    const state = { pull: 0, tug: 0 }

    const deform = () => {
      const { w, h } = dims
      const top = h * 0.5
      const slope = SLOPE * smooth(Math.min(state.pull * 6, 1))
      const bStart = -h * 0.5 - SLOPE * w * 0.5
      const bEnd = top + 2 * R + SLOPE * w * 0.5 + 0.1
      const b0 = bStart + (bEnd - bStart) * state.pull
      const wrAmp = 1 + state.tug * 2.4 + state.pull * 1.5
      const tugY = state.tug * 0.045
      const arr = pos.array

      for (let i = 0; i < pos.count; i++) {
        const gx = grid[i * 3]
        const gy = grid[i * 3 + 1]
        const x0 = gx * w
        const y0 = gy * h
        const bl = b0 + x0 * slope
        const wr = wrinkle(x0, y0) * wrAmp
        let x = x0
        let y
        let z

        if (y0 >= bl) {
          y = y0 + tugY
          z = wr + state.tug * 0.05 * (0.5 - gy)
        } else {
          const s = bl - y0
          const th = s / R
          if (th <= THETA_MAX) {
            y = bl - R * Math.sin(th)
            z = R * (1 - Math.cos(th))
          } else {
            const rest = s - R * THETA_MAX
            y = bl + ARC_END_Y - rest * COS_T
            z = ARC_END_Z + rest * SIN_T
          }
          z += wr * 0.6
          x = x0 * (1 - 0.1 * Math.min(th / THETA_MAX, 1)) // cloth bunches up
        }
        arr[i * 3] = x
        arr[i * 3 + 1] = y
        arr[i * 3 + 2] = z
      }
      pos.needsUpdate = true
      geometry.computeVertexNormals()
    }

    const resize = () => {
      const w = host.clientWidth || 1
      const h = host.clientHeight || 1
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      const vh = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * DIST
      dims.h = vh * 1.16
      dims.w = vh * (w / h) * 1.16
      normalMap.repeat.set(14 * (dims.w / dims.h), 14)
      deform()
      renderer.render(scene, camera)
    }

    let lastPull = -1
    let lastTug = -1
    const tick = (time) => {
      const calm = 1 - state.pull
      camera.position.z = DIST + Math.sin(time * 1.5) * 0.02 * calm // breathing
      camera.position.y = Math.sin(time * 0.9) * 0.01 * calm
      camera.lookAt(0, 0, 0)
      if (state.pull !== lastPull || state.tug !== lastTug) {
        lastPull = state.pull
        lastTug = state.tug
        deform()
      }
      renderer.render(scene, camera)
    }

    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    const onLost = (e) => e.preventDefault()
    renderer.domElement.addEventListener('webglcontextlost', onLost)
    gsap.ticker.add(tick)

    gsap.set(leak, { opacity: 0 })
    gsap.set(vig, { opacity: 1 })

    const tl = gsap.timeline({ delay: 0.1, onComplete: finish })
    tl.to(leak, { opacity: 0.55, duration: 0.7, ease: 'sine.inOut' }, 0)
      // one quick tug (anticipation), then release
      .to(state, { tug: 1, duration: 0.35, ease: 'power2.out' }, 0.5)
      .to(state, { tug: 0.4, duration: 0.3, ease: 'sine.inOut' })
      // firm tug right into the lift
      .to(state, { tug: 1, duration: 0.3, ease: 'power2.out' }, '+=0.1')
      .addLabel('lift')
      .to(state, { pull: 1, duration: 1.9, ease: 'power2.inOut' }, 'lift-=0.05')
      .to(state, { tug: 0, duration: 0.4, ease: 'power2.out' }, 'lift')
      .to(proxy, { blur: 0, bright: 1, duration: 2.0, ease: 'power2.out', onUpdate: applyFocus }, 'lift+=0.2')
      .to(leak, { opacity: 0.9, duration: 0.7, ease: 'power1.in' }, 'lift')
      .to(leak, { opacity: 0, duration: 1.0, ease: 'power1.out' }, 'lift+=1.3')
      .to(vig, { opacity: 0, duration: 1.3, ease: 'sine.inOut' }, 'lift+=1.0')
      .call(() => window.dispatchEvent(new Event('bf:open')), null, 'lift+=1.1')

    return () => {
      tl.kill()
      gsap.ticker.remove(tick)
      ro.disconnect()
      renderer.domElement.removeEventListener('webglcontextlost', onLost)
      geometry.dispose()
      material.dispose()
      normalMap.dispose()
      renderer.dispose()
      renderer.domElement.remove()
      sceneEl.style.filter = 'none'
    }
  }, [sceneRef])

  return (
    <div className="bf" aria-hidden="true">
      <div className="bf__gl" ref={hostRef} />
      <div className="bf__leak" ref={leakRef} />
      <div className="bf__vignette" ref={vigRef} />
    </div>
  )
}