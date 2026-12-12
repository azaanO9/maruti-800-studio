// Audio is built in the browser. No network requests, recording or uploads.
// A four-stroke inline three emits three exhaust pulses per two revolutions.
const clamp = (x, low = 0, high = 1) => Math.min(high, Math.max(low, x))
const tau = 2 * Math.PI

function motorBuffer(ctx, rpm) {
  const cycles = 21,
    period = 120 / rpm,
    sr = ctx.sampleRate
  const buf = ctx.createBuffer(1, Math.round(sr * period * cycles), sr),
    samples = buf.getChannelData(0)
  const noise = () => Math.random() * 2 - 1
  const ring = (at, f, gain, decay, texture = 0) => {
    const k = Math.round(at * sr)
    for (let j = 0; j < sr * decay * 6; j++) {
      const t = j / sr
      samples[(k + j) % samples.length] +=
        gain *
        (1 - Math.exp(-t * 4800)) *
        Math.exp(-t / decay) *
        (Math.sin(tau * f * t - 0.13 * Math.exp(-t * 370)) + texture * noise())
    }
  }
  for (let cycle = 0; cycle < cycles; cycle++) {
    for (let cylinder = 0; cylinder < 3; cylinder++) {
      const gain = [1, 0.94, 1.04][cylinder] * (1 + 0.055 * noise())
      const t = period * (cycle + cylinder / 3 + 0.0018 * (1 + noise()))
      // Slightly unequal exhaust runners, intake flutter and valve train.
      ring(t, [96, 104, 98][cylinder], 0.57 * gain, 0.01, 0.035)
      ring(t + 0.001, 184, 0.33 * gain, 0.006, 0.16)
      ring(t + 0.0004, 431, 0.21 * gain, 0.004, 0.29)
      ring(t + 0.0005, 947, 0.09 * gain, 0.002, 0.39)
      ring(t + period * 0.118, 259, 0.092 * gain, 0.012, 0.36)
      ring(t + period * 0.204, 2020, 0.034 * gain, 0.0018, 0.8)
      ring(t + period * 0.236, 3260, 0.022 * gain, 0.0014, 0.65)
    }
  }
  for (let i = 0; i < samples.length; i++) samples[i] = Math.tanh(1.7 * samples[i])
  return buf
}

function trim(ctx, buf, start, end) {
  const sr = buf.sampleRate,
    from = Math.round(start * sr),
    n = Math.min(buf.length - from, Math.round((end - start) * sr))
  const fade = Math.floor(Math.min(sr * 0.045, n * 0.16)),
    length = n - fade
  const clip = ctx.createBuffer(1, length, sr),
    out = clip.getChannelData(0)
  // Crossfade the last fraction of the loop into its first samples, then
  // normalise to a moderate playback level without lifting a silent clip.
  let sum = 0,
    peak = 0
  for (let k = 0; k < buf.numberOfChannels; k++) {
    const p = buf.getChannelData(k)
    for (let i = 0; i < length; i++) {
      const t = Math.min(i / fade, 1)
      out[i] +=
        (p[from + i] * Math.sin(t * 1.5707963) +
          (i < fade ? p[from + length + i] * Math.cos(t * 1.5707963) : 0)) /
        buf.numberOfChannels
    }
  }
  for (const v of out) {
    sum += v * v
    peak = Math.max(peak, Math.abs(v))
  }
  if (peak < 0.0001) throw Error('The selected section is silent.')
  const boost = Math.min(0.91 / peak, 0.19 / Math.sqrt(sum / length), 12)
  for (let i = 0; i < length; i++) out[i] *= boost
  return clip
}

function engineControls(button) {
  const panel = document.createElement('details')
  panel.style.cssText = 'font-size:12px;line-height:1.45;color:#dde4eb;margin:6px 0'
  panel.innerHTML = `
    <summary style="cursor:pointer">Engine sound · <span data-mode>Synth</span></summary>
    <label>Volume<input type="range" min="0" max="100" value="58" data-volume style="width:58%"></label>
    <div>Import your own steady engine recording. Audio stays on this device for this session.</div>
    <input data-clip type=file accept="audio/*,video/*" aria-label="Load engine recording" style="width:100%;margin:6px 0">
    <div data-segment hidden>
      <label>Start (s)<input data-start type=number min=0 step=.01 value=0></label>
      <label>End (s)<input data-end type=number min=0 step=.01></label>
      <label>Source rpm<input data-rpm type=number min=600 max=7000 step=50 value=900></label>
      <div class="row"><button type=button data-preview>Listen</button><button type=button data-apply>Use loop</button><button type=button data-synth>Synth</button></div>
    </div>
    <div role="status" data-status style="overflow-wrap:anywhere"></div>
    <a style="color:#cdf077" href="https://www.youtube.com/watch?v=ZDW1rQMD6eA" target="_blank" rel="noopener noreferrer">2002 Maruti 800 recording ↗</a>`
  button.parentElement.after(panel)
  for (const el of panel.querySelectorAll('input[type=number]'))
    el.style.cssText =
      'width:43%;font:inherit;color:inherit;background:#35424d;border:1px solid #687582;padding:4px;border-radius:5px'
  panel.addEventListener('keydown', (e) => e.stopPropagation())
  return (name) => panel.querySelector('[data-' + name + ']')
}

export function createAudio(button) {
  const ui = engineControls(button)
  let ctx, mix, engine, road, wind, slip, whistle, air, engineTone, preview
  let enabled = false,
    lastVehicle,
    lastHit = -1,
    lastGear,
    lastBump = -1,
    glassAt = -1,
    active = false
  let recording,
    recorded,
    recordedRpm = 900,
    request = 0,
    noiseBuffer
  const layers = []
  const smooth = (p, value, t = 0.038) => p.setTargetAtTime(value, ctx.currentTime, t)
  const gain = (dest, level = 0) => {
    const a = ctx.createGain()
    a.gain.value = level
    a.connect(dest)
    return a
  }
  const filter = (type, hz, q, dest) => {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = hz
    f.Q.value = q
    f.connect(dest)
    return f
  }
  const loop = (buffer, dest) => {
    const source = ctx.createBufferSource(),
      level = gain(dest)
    source.buffer = buffer
    source.loop = true
    source.connect(level)
    source.start()
    return { source, level: level.gain }
  }
  function open() {
    if (ctx) {
      ctx.resume()
      return
    }
    ctx = new AudioContext()
    const compressor = ctx.createDynamicsCompressor()
    compressor.threshold.value = -11
    compressor.knee.value = 8
    compressor.ratio.value = 7
    compressor.attack.value = 0.003
    compressor.release.value = 0.15
    compressor.connect(ctx.destination)
    mix = gain(compressor)
    engineTone = filter('lowpass', 4300, 0.35, mix)
    engine = gain(engineTone, 0.6)
    for (const rpm of [900, 1700, 3100, 5000]) {
      layers.push({ ...loop(motorBuffer(ctx, rpm), engine), rpm })
    }
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
    const samples = noiseBuffer.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    function noise(hz, q) {
      const eq = filter('bandpass', hz, q, mix)
      return { ...loop(noiseBuffer, eq), frequency: eq.frequency }
    }
    road = noise(370, 0.86)
    wind = noise(1340, 0.67)
    air = noise(2200, 1.4)
    slip = noise(1430, 4.3)
    const osc = ctx.createOscillator(),
      amp = gain(mix)
    osc.connect(amp)
    osc.start()
    whistle = { level: amp.gain, frequency: osc.frequency }
  }
  function stopPreview() {
    if (preview) {
      preview.stop()
      preview = null
    }
    ui('preview').textContent = 'Listen'
  }
  function volume() {
    if (ctx) smooth(mix.gain, enabled && active && !preview ? Number(ui('volume').value) / 100 : 0, 0.025)
  }
  function enable(on) {
    if (on) open()
    enabled = on
    button.classList.toggle('on', on)
    button.setAttribute('aria-pressed', String(on))
    volume()
  }
  button.onclick = () => {
    stopPreview()
    enable(!enabled)
  }
  ui('volume').oninput = () => {
    volume()
    if (preview) preview.amp.gain.value = Number(ui('volume').value) / 100
  }
  ui('clip').onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    stopPreview()
    open()
    const current = ++request
    ui('segment').hidden = true
    ui('status').textContent = 'Reading recording…'
    try {
      if (file.size > 128 * 1024 * 1024) throw Error()
      const decoded = await ctx.decodeAudioData(await file.arrayBuffer())
      if (request !== current) return
      if (decoded.duration < 0.25) throw Error()
      recording = decoded
      ui('segment').hidden = false
      const duration = Math.floor(decoded.duration * 100) / 100
      ui('start').value = 0
      ui('end').value = Math.min(duration, 4)
      ui('start').max = ui('end').max = duration
      ui('status').textContent =
        file.name + ' · ' + duration.toFixed(2) + ' s. Set the rpm for your clip, then choose Use loop.'
    } catch {
      if (request === current)
        ui('status').textContent =
          'Try WAV or MP3, at least 0.25 s and under 128 MB. Some video codecs are unsupported.'
    }
  }
  function choose() {
    let a = +ui('start').value,
      b = +ui('end').value,
      rpm = +ui('rpm').value
    if (!(a >= 0 && b - a >= 0.24 && b <= recording.duration && b - a <= 30 && rpm >= 600 && rpm <= 7000)) {
      ui('status').textContent = 'Choose 0.25–30 seconds within the clip and enter 600–7000 rpm.'
      return
    }
    try {
      return trim(ctx, recording, a, b)
    } catch {
      ui('status').textContent = 'Choose a section with audible engine sound.'
    }
  }
  ui('preview').onclick = () => {
    if (preview) {
      stopPreview()
      volume()
      return
    }
    open()
    const selected = choose()
    if (!selected) return
    preview = ctx.createBufferSource()
    preview.amp = gain(ctx.destination, Number(ui('volume').value) / 100)
    preview.buffer = selected
    preview.loop = true
    preview.connect(preview.amp)
    preview.start()
    ui('preview').textContent = 'Stop'
    volume()
  }
  ui('apply').onclick = () => {
    stopPreview()
    volume()
    open()
    const selected = choose()
    if (!selected) return
    if (recorded) recorded.source.stop()
    recorded = loop(selected, engine)
    recordedRpm = Number(ui('rpm').value)
    ui('mode').textContent = 'Recording'
    ui('status').textContent = 'Using your loop at ' + recordedRpm + ' rpm.'
    enable(true)
  }
  ui('synth').onclick = () => {
    stopPreview()
    volume()
    if (recorded) recorded.source.stop()
    recorded = null
    ui('mode').textContent = 'Synth'
    ui('status').textContent = 'Using procedural engine audio.'
  }
  ui('mode').closest('details').ontoggle = (e) => {
    if (!e.target.open) {
      stopPreview()
      volume()
    }
  }
  window.addEventListener('blur', () => {
    stopPreview()
    volume()
  })
  function transient(type, hz, strength, duration, delay = 0) {
    if (!enabled || !active || !ctx) return
    const when = ctx.currentTime + delay
    const node = type == 'tone' ? ctx.createOscillator() : ctx.createBufferSource(),
      a = gain(mix)
    if (type == 'tone') {
      node.frequency.setValueAtTime(hz, when)
      node.frequency.exponentialRampToValueAtTime(hz * 0.65, when + duration)
      node.connect(a)
    } else {
      node.buffer = noiseBuffer
      node.connect(filter('bandpass', hz, type == 'glass' ? 9 : 0.8, a))
    }
    a.gain.setValueAtTime(0.001, when)
    a.gain.linearRampToValueAtTime(Math.max(0.002, strength), when + 0.004)
    a.gain.exponentialRampToValueAtTime(0.0001, when + duration)
    node.start(when)
    node.stop(when + duration + 0.01)
    node.onended = () => {
      node.disconnect()
      a.disconnect()
    }
  }
  function breakGlass(strength = 1) {
    if (!ctx || ctx.currentTime - glassAt < 0.08) return
    glassAt = ctx.currentTime
    const a = clamp(strength, 0.2, 1)
    transient('glass', 4400, 0.91 * a, 0.18)
    for (let i = 0; i < 16; i++) {
      let d = Math.random() ** 2
      transient(
        'tone',
        2400 + Math.random() * 5300,
        (1 - d) * a * 0.086,
        0.035 + Math.random() * 0.16,
        d * 0.55,
      )
    }
  }
  function update(v, state = {}) {
    if (!state.active && !document.body.classList.contains('driving') && preview) stopPreview()
    if (active !== !!state.active) {
      active = !!state.active
      volume()
    }
    if (!enabled || !active) return
    if (lastVehicle !== v) {
      lastVehicle = v
      lastHit = -1
      lastGear = v.gear
      lastBump = -1
    }
    const mul = state.slow ? 0.47 : 1,
      speed = Math.hypot(v.u, v.v),
      rpm = clamp(v.rpm, 670, 7200)
    const throttle = v.throttle ?? +(state.throttle || v.gear < 0),
      load = v.shift > 0 ? 0.08 : 0.17 + 0.83 * throttle
    const powered = clamp(1 - v.fault)
    const wobble =
      1 + 0.003 * Math.sin(v.clock * 7.31) + 0.009 * Math.sin(v.clock * 14.37) * clamp((1800 - rpm) / 920)
    smooth(engine.gain, (0.45 + 0.47 * load + 0.16 * clamp(rpm / 5000)) * powered)
    smooth(engineTone.frequency, (state.inside ? 1060 : 2160) + (state.inside ? 880 : 2300) * load)
    const pos = Math.log2(rpm)
    let blend = layers.findIndex((l) => l.rpm >= rpm)
    if (blend < 0) blend = layers.length - 1
    blend = Math.max(1, blend)
    const x0 = Math.log2(layers[blend - 1].rpm),
      t = clamp((pos - x0) / (Math.log2(layers[blend].rpm) - x0))
    for (let [i, l] of layers.entries()) {
      smooth(l.source.playbackRate, clamp((wobble * mul * rpm) / l.rpm, 0.18, 3.1))
      smooth(
        l.level,
        recorded ? 0 : i == blend ? Math.sin(t * 1.57) : i == blend - 1 ? Math.cos(t * 1.57) : 0,
      )
    }
    if (recorded) {
      smooth(recorded.source.playbackRate, clamp((wobble * mul * rpm) / recordedRpm, 0.16, 8))
      smooth(recorded.level, 1.08)
    }
    const motion = clamp(speed / 30)
    smooth(air.frequency, 800 + 0.34 * rpm)
    smooth(air.level, load * (0.023 + 0.06 * motion) * powered)
    smooth(road.level, 0.176 * Math.sqrt(motion))
    smooth(road.frequency, 145 + speed * 13)
    smooth(wind.level, (state.inside ? 0.047 : 0.131) * motion ** 2)
    const sliding = clamp(
      Math.max(0, Math.max(...(v.slips || [0])) - 0.75) * 0.28 +
        Math.max(0, Math.abs(v.v) - 0.52) * 0.46 +
        (state.hand ? 1 : 0) +
        Math.max(0, Math.abs(v.ay) - 6) * 0.27,
    )
    smooth(slip.level, 0.44 * sliding * clamp(speed / 4))
    smooth(slip.frequency, 1450 + speed * 11 + Math.sin(v.clock * 31) * 125)
    smooth(whistle.level, (0.027 * sliding + 0.022 * (v.gear < 0)) * clamp(speed / 4))
    smooth(
      whistle.frequency,
      (v.gear < 0 ? rpm / 4 : 1110 + 125 * sliding + 56 * Math.sin(v.clock * 21)) * mul,
    )
    if (v.lastHit > lastHit && v.clock - v.lastHit < 0.25) {
      lastHit = v.lastHit
      const a = clamp((v.contacts?.at(-1)?.speed ?? v.impact / 3.6) / 16, 0.1, 1)
      transient('tone', 85, 0.95 * a, 0.47)
      transient('noise', 328, 1.97 * a, 0.51)
      transient('noise', 1690, a, 0.35, 0.015)
      for (let i = 0; i < 6; i++)
        transient(
          'noise',
          330 + Math.random() * 3100,
          a * (0.42 - i * 0.052),
          0.12 + i * 0.017,
          0.025 + i * 0.033,
        )
    }
    if (lastGear != v.gear) {
      transient('noise', 290, 0.32, 0.12)
      lastGear = v.gear
    }
    const compression = Math.max(...v.compressions)
    if (compression > 0.035 && v.clock > lastBump + 0.21 && speed > 0.9) {
      lastBump = v.clock
      transient('tone', 110, clamp(compression * 2), 0.18)
      transient('noise', 210, 0.51, 0.14)
    }
  }
  return { update, breakGlass }
}
