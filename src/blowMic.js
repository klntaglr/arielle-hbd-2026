// Microphone "blow" detector (Web Audio, no dependencies).
// Needs HTTPS (or localhost) + the user's permission, and must be started from a tap.
const MIN_RMS = 0.02 // below this = not a blow (room noise / soft talking). Raise if it triggers too easily.
const FULL_RMS = 0.14 // at or above this = full-strength blow. Lower if you have to blow too hard.
const LOW_SHARE = 0.3 // only a mild penalty now; phone mics filter out most of the low frequencies

export async function startBlowMic(onLevel) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('mic-unsupported')

  // created synchronously inside the tap, otherwise iOS keeps it suspended
  const AC = window.AudioContext || window.webkitAudioContext
  const ctx = new AC()
  ctx.resume?.()

  let stream
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    })
  } catch (e) {
    ctx.close?.()
    throw e
  }

  await ctx.resume?.() // Safari can suspend the context while the permission prompt is open
  const src = ctx.createMediaStreamSource(stream)
  const an = ctx.createAnalyser()
  an.fftSize = 1024
  an.smoothingTimeConstant = 0.2
  src.connect(an) // not connected to the speakers, so no feedback

  const time = new Float32Array(an.fftSize)
  const freq = new Uint8Array(an.frequencyBinCount)
  const binHz = ctx.sampleRate / an.fftSize
  const lo1 = Math.max(1, Math.round(60 / binHz))
  const lo2 = Math.round(500 / binHz)
  const hi1 = Math.round(1500 / binHz)
  const hi2 = Math.min(freq.length - 1, Math.round(5000 / binHz))

  let raf = 0
  let smooth = 0
  let ambient = 0
  const t0 = performance.now()

  const tick = () => {
    raf = requestAnimationFrame(tick)
    if (ctx.state !== 'running') ctx.resume?.()
    an.getFloatTimeDomainData(time)
    let s = 0
    let pk = 0
    for (let i = 0; i < time.length; i++) {
      s += time[i] * time[i]
      const a = Math.abs(time[i])
      if (a > pk) pk = a
    }
    const rms = Math.max(Math.sqrt(s / time.length), pk * 0.35) // a hard blow clips: count the peak too

    an.getByteFrequencyData(freq)
    let lo = 0
    let hi = 0
    for (let i = lo1; i <= lo2; i++) lo += freq[i]
    for (let i = hi1; i <= hi2; i++) hi += freq[i]
    lo /= lo2 - lo1 + 1
    hi /= hi2 - hi1 + 1
    const share = lo / (lo + hi + 1)

    // first half second: learn the room's noise floor
    if (performance.now() - t0 < 400) {
      ambient = Math.max(ambient, Math.min(rms, 0.02)) // capped: a blow right after the tap must not raise the floor
      return
    }
    const floor = Math.max(MIN_RMS, Math.min(ambient * 2, 0.05))
    const span = Math.max(FULL_RMS - floor, 0.1)
    let level = Math.min(Math.max((rms - floor) / span, 0), 1)
    if (share < LOW_SHARE) level *= 0.6
    smooth += (level - smooth) * 0.4
    onLevel(smooth, rms)
  }
  raf = requestAnimationFrame(tick)

  return {
    stop() {
      cancelAnimationFrame(raf)
      stream.getTracks().forEach((t) => t.stop())
      src.disconnect()
      ctx.close?.()
    },
  }
}