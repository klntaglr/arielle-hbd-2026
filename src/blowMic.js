// Microphone "blow" detector (Web Audio, no dependencies).
// Needs HTTPS (or localhost) + the user's permission, and must be started from a tap.
const MIN_RMS = 0.05 // below this = not a blow (room noise / soft talking). Raise if it triggers too easily.
const FULL_RMS = 0.3 // at or above this = full-strength blow. Lower if you have to blow too hard.
const LOW_SHARE = 0.5 // blow noise is mostly low-frequency; speech has more highs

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
    an.getFloatTimeDomainData(time)
    let s = 0
    for (let i = 0; i < time.length; i++) s += time[i] * time[i]
    const rms = Math.sqrt(s / time.length)

    an.getByteFrequencyData(freq)
    let lo = 0
    let hi = 0
    for (let i = lo1; i <= lo2; i++) lo += freq[i]
    for (let i = hi1; i <= hi2; i++) hi += freq[i]
    lo /= lo2 - lo1 + 1
    hi /= hi2 - hi1 + 1
    const share = lo / (lo + hi + 1)

    // first half second: learn the room's noise floor
    if (performance.now() - t0 < 500) {
      ambient = Math.max(ambient, rms)
      return
    }
    const floor = Math.max(MIN_RMS, ambient * 2.5)
    const span = Math.max(FULL_RMS - floor, 0.1)
    let level = Math.min(Math.max((rms - floor) / span, 0), 1)
    if (share < LOW_SHARE) level *= 0.3
    smooth += (level - smooth) * 0.4
    onLevel(smooth)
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