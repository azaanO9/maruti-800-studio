const { chromium } = require('playwright-core'),
  assert = require('assert')
;(async () => {
  const js = require('esbuild').buildSync({
    entryPoints: ['audio.js'],
    bundle: true,
    format: 'iife',
    globalName: 'audioLib',
    write: false,
  }).outputFiles[0].text
  const b = await chromium.launch({ channel: 'chrome' })
  try {
    let p = await b.newPage(),
      errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    await p.setContent('<body class="driving"><div><button id="sound">Audio</button></div></body>')
    await p.addScriptTag({ content: js })
    await p.evaluate(() => {
      window.audio = audioLib.createAudio(document.querySelector('#sound'))
      window.v = {
        u: 0,
        v: 0,
        steer: 0,
        rpm: 890,
        fault: 0,
        clock: 0,
        gear: 1,
        lastHit: -1,
        compressions: [0, 0, 0, 0],
        slips: [0, 0, 0, 0],
        impact: 0,
        ay: 0,
      }
    })
    await p.click('#sound')
    await p.evaluate(() => {
      audio.update(v, { active: true })
      v.u = 15
      v.rpm = 3500
      v.lastHit = 0.1
      v.clock = 0.2
      v.impact = 45
      v.compressions[0] = 0.12
      audio.update(v, { active: true, inside: true, hand: true })
      audio.breakGlass()
      audio.update(v, { active: false })
      audio.update(v, { active: true })
    })
    await p.click('summary')
    let wav = Buffer.alloc(96044)
    wav.write('RIFF', 0)
    wav.writeUInt32LE(wav.length - 8, 4)
    wav.write('WAVEfmt ', 8)
    wav.writeUInt32LE(16, 16)
    wav.writeUInt16LE(1, 20)
    wav.writeUInt16LE(1, 22)
    wav.writeUInt32LE(48000, 24)
    wav.writeUInt32LE(96000, 28)
    wav.writeUInt16LE(2, 32)
    wav.writeUInt16LE(16, 34)
    wav.write('data', 36)
    wav.writeUInt32LE(wav.length - 44, 40)
    for (let i = 0; i < 48000; i++) wav.writeInt16LE(Math.round(3500 * Math.sin(i * 0.088)), 44 + 2 * i)
    await p.locator('[data-clip]').setInputFiles({ name: 'QA.wav', mimeType: 'audio/wav', buffer: wav })
    await p.locator('[data-segment]').waitFor({ state: 'visible' })
    await p.click('[data-preview]')
    await p.click('[data-apply]')
    await p.evaluate(() => audio.update(v, { active: true }))
    assert.equal(await p.locator('[data-mode]').innerText(), 'Recording')
    await p.click('[data-synth]')
    assert.equal(await p.locator('[data-mode]').innerText(), 'Synth')
    console.log('Browser audio, crash, suspension, mute, preview and import checked. Errors:', errors)
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})()
