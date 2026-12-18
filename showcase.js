// Line icons and a model-driven tour. The tour uses the same hinges, camera,
// exploded component offsets and wheel hard points as the manual inspector.
const icons = {
  cube: 'M12 2 3 7v10l9 5 9-5V7L12 2ZM3 7l9 5 9-5M12 12v10M8 5l9 5',
  track: 'M3 4h18v12H3ZM3 20V4M8 4v12m5-12v12m4-12v12M3 10h18M4 5l3 4m2 2 3 4m2-10 2 4m2 2 2 4',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  hide: 'M2 12Q12-2 22 12Q12 26 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM4 3l16 18',
  play: 'M6 4v16l14-8Z',
  pause: 'M8 5v14m8-14v14',
  orbit: 'M7 6a10 5 0 1 1-4 4M4 5l4 1-2 4m6-2v11m-3-6 3 2 3-2',
  explode: 'm2 8 10-5 10 5-10 5L2 8Zm0 5 10 5 10-5M2 17l10 5 10-5',
  ruler: 'M3 14 15 2l7 7L10 21l-7-7Zm4-4 3 3m0-6 2 2m1-5 3 3m-11 6 2 2',
  down: 'm5 9 7 7 7-7',
  exit: 'M5 5l14 14M5 19 19 5',
  next: 'm7 5 10 7-10 7ZM20 5v14',
  prev: 'm17 5-10 7 10 7ZM4 5v14',
  Paint: 'M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0C19 11 15 7 12 2ZM8 15q0 2 2 3',
  Grid: 'M3 3h18v18H3ZM9 3v18m6-18v18M3 9h18M3 15h18',
  Clay: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM7 9q1-3 5-3',
  Depth: 'M3 3h18v18H3ZM3 3l6 6m6 0 6-6M3 21l6-6m6 0 6 6M9 9h6v6H9Z',
  Normal: 'M12 2v10l8 6M12 12l-8 6M9 5l3-3 3 3M4 14v4h4m8 0h4v-4',
  Beams: 'M3 5h18v14H3ZM3 5l18 14M3 19 21 5M12 5v14',
  Hero: 'M3 8h4l2-3h6l2 3h4v12H3ZM16 14a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
  Side: 'M2 16v-5l5-1 4-4h6l4 5 1 5h-3m-4 0H9m-4 0H2m3 0a2 2 0 1 1 4 0 2 2 0 1 1-4 0Zm10 0a2 2 0 1 1 4 0 2 2 0 1 1-4 0ZM8 10h11',
  Front: 'M3 18v-6l3-7h12l3 7v6ZM4 11h16M6 14h2m8 0h2M4 18v2m16-2v2M2 10h2m16 0h2',
  Rear: 'M3 18v-7l2-6h14l2 6v7ZM5 11h14M4 13v2m16-2v2m-10 0h4M4 18v2m16-2v2',
  Quarter: 'M2 15v-5l7-4 10 1 3 6v4l-9 1Zm11 3v-6l-2-5m2 5 8-1m-9 1-9-2m12 5h4M5 16v2m13 0v2',
  Top: 'M6 4Q12 1 18 4v16Q12 23 6 20ZM7 7l2 3h6l2-3M7 18l2-3h6l2 3M4 9h2m12 0h2',
  Rim: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM12 10V4m0 10v6m2-8h6m-10 0H4',
  Cabin: 'M6 3h4v4H6ZM5 9h6l2 6h6q3 0 2 4L6 19ZM8 19v2m9-2v2',
  Driver: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM4 10h16m-16 2 6 3 1 5m9-8-6 3-1 5',
  Engine: 'M5 8h11l2 3h3v6h-3l-2 2H8v-2H5ZM2 10v5m0-3h3m5-4V5m-3 0h6M9 12h4',
  F8D: 'm5 4 12 3-2 6L3 10ZM9 13l-2 6 6 2 1-5m2-1 4 1M7 7l5 1',
}
function glyph(k) {
  const path = icons[k]
  return path
    ? '<svg class="icon" viewBox="0 0 24 24" fill="' +
        (k === 'play' ? 'currentColor' : 'none') +
        '" stroke="currentColor" stroke-width="' +
        (k === 'pause' ? 4 : 1.65) +
        '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
        path +
        '"/></svg>'
    : ''
}
const $ = (id) => document.getElementById(id)
const labels = [
  'Front three-quarter',
  'Side profile',
  'Front elevation',
  'Rear elevation',
  'Rear three-quarter',
  'Roof plan',
  'Steel wheel',
  'Cabin',
  'Driving position',
  'Engine bay',
  'F8D cutaway',
]
const slides = [
  ['Maruti Suzuki 800', 'Type 3 AC  ·  796 cc  ·  2,175 mm wheelbase', 'Hero'],
  ['Body construction', 'Doors, glass, closures and running gear separate from the shell.', 'assembly'],
  ['Headlamp assembly', 'Lens and sealing bead, reflector bowl, bulb and rear housing.', 'headL'],
  ['Fender and wheelhouse', 'The outer wing lifts away from the liner and mounting rail.', 'wingL'],
  [
    'MacPherson struts',
    'The hubs move through compression and rebound beneath fixed upper mounts.',
    'frontAxle',
  ],
  [
    'Crash structure',
    'Illustrative crush boxes connect the bumper beams to the longitudinal rails.',
    'structure',
  ],
  ['Right-hand drive', 'Instrument binnacle, steering column, pedals and manual gear lever.', 'Cabin'],
  ['Three-cylinder F8D', 'Transverse engine and transaxle with a top-mounted intake.', 'Engine'],
  ['Rear three-quarter', 'Tailgate, combination lamps and the wraparound rear bumper.', 'Quarter'],
]
export function mountShowcase({ c, size, draw }) {
  const body = document.body,
    nav = $('views'),
    buttons = [...nav.children]
  const icon = (id, k) => {
    const el = $(id)
    el.innerHTML = glyph(k) + (el.textContent ? '<span>' + el.textContent + '</span>' : '')
  }
  for (const [id, k] of Object.entries({
    reset: 'reset',
    hide: 'hide',
    showroom: 'cube',
    track: 'track',
    present: 'play',
    turn: 'orbit',
    explode: 'explode',
    inspector: 'cube',
    proving: 'track',
    measure: 'ruler',
    collapse: 'down',
    leave: 'exit',
    prev: 'prev',
    next: 'next',
  }))
    icon(id, k)
  for (const b of [...buttons, ...$('modes').children])
    b.insertAdjacentHTML('afterbegin', glyph(b.textContent))
  let touring = false,
    playing = false,
    spin = false,
    page = 0,
    elapsed = 0
  function auto(on) {
    spin = on
    $('turn').classList.toggle('on', on)
    $('turn').setAttribute('aria-pressed', on)
    draw()
  }
  $('turn').onclick = () => auto(!spin)
  const doors = [...$('parts').children]
  for (const [i, button] of doors.entries()) {
    const zone = $('d' + i)
    zone.onclick = () => button.click()
    zone.onmouseenter = () => button.classList.add('hovering')
    zone.onmouseleave = () => button.classList.remove('hovering')
    button.onmouseenter = () => zone.classList.add('hovering')
    button.onmouseleave = () => zone.classList.remove('hovering')
  }
  doors.push($('fuelFlap'))
  function sync() {
    const idx = buttons.findIndex((b) => b.classList.contains('on')),
      sel = $('component'),
      component = sel.value
    const hide = body.classList.contains('hide')
    $('hide').setAttribute('aria-label', hide ? 'Show UI' : 'Hide UI')
    $('hide').innerHTML = glyph('hide') + '<span>' + (hide ? 'Show UI' : 'Hide UI') + '</span>'
    $('hide').title = (hide ? 'Show' : 'Hide') + ' controls · H'
    $('viewnumber').textContent = component
      ? 'COMPONENT  /  ' + String(sel.selectedIndex).padStart(2, '0')
      : 'CAMERA   ' + String(idx + 1).padStart(2, '0') + ' / 11'
    $('viewname').textContent = component ? sel.selectedOptions[0].textContent : labels[idx]
    body.dataset.view = !component && idx > 6 ? 'detail' : 'exterior'
    $('explode').classList.toggle('on', component === 'assembly')
    for (let i = 0; i < 6; i++) $('d' + i).classList.toggle('active', doors[i].classList.contains('on'))
    $('openall').textContent = doors.some((b) => b.classList.contains('on')) ? 'Close all' : 'Open all'
    $('paintName').textContent =
      document.querySelector('#paint button.on')?.title || $('color').value.toUpperCase()
    for (const input of document.querySelectorAll('input[type=range]')) {
      const ratio =
        (input.valueAsNumber - Number(input.min || 0)) / (Number(input.max || 100) - Number(input.min || 0))
      input.style.setProperty('--value', 100 * ratio + '%')
    }
    for (const b of document.querySelectorAll(
      '#parts button,#modes button,#views button,#light button,#windows,#fuelFlap,#lamps,#strips,#finish,#nav button,#rails,#beams',
    ))
      b.setAttribute('aria-pressed', b.classList.contains('on'))
  }
  function choose(key) {
    $('component').value = key
    $('component').onchange()
    sync()
  }
  $('explode').onclick = () => choose($('component').value === 'assembly' ? '' : 'assembly')
  $('openall').onclick = () => {
    const close = doors.some((b) => b.classList.contains('on'))
    for (const b of doors) if (b.classList.contains('on') === close) b.click()
  }
  $('collapse').onclick = () => {
    const small = $('tools').classList.toggle('compact')
    $('collapse').title = small ? 'Expand inspector' : 'Collapse inspector'
    $('collapse').setAttribute('aria-label', $('collapse').title)
    $('collapse').setAttribute('aria-expanded', !small)
  }
  function pause(on) {
    playing = !on
    $('play').innerHTML = glyph(playing ? 'pause' : 'play')
    $('play').setAttribute('aria-label', playing ? 'Pause presentation' : 'Resume presentation')
  }
  function progress(t) {
    for (const [i, b] of [...$('timeline').children].entries())
      b.style.setProperty('--progress', i < page ? '100%' : i > page ? '0%' : 100 * t + '%')
  }
  function step(n) {
    page = (n + slides.length) % slides.length
    const [name, description, key] = slides[page]
    elapsed = 0
    $('chapter').textContent = 'MARUTI 800    /    ' + String(page + 1).padStart(2, '0') + '  OF  09'
    $('headline').textContent = name
    $('copy').textContent = description
    if (['Hero', 'Quarter', 'Cabin', 'Engine'].includes(key)) {
      const b = buttons.find((b) => b.textContent === key)
      b.click()
    } else {
      choose(key)
      if (!$('space-wrap').hidden) {
        $('spread').value = 0
        $('spread').oninput()
      }
    }
    progress(0)
    draw()
  }
  for (let i = 0; i < slides.length; i++) {
    const b = document.createElement('button')
    b.title = slides[i][0]
    b.setAttribute('aria-label', 'Chapter ' + (i + 1) + ' ' + b.title)
    b.onclick = () => step(i)
    $('timeline').append(b)
  }
  $('present').setAttribute('aria-label', 'Present')
  $('present').onclick = () => {
    auto(false)
    touring = true
    body.classList.add('tour')
    $('showcase').hidden = false
    $('showroom').click()
    size()
    step(0)
    pause(false)
  }
  $('leave').onclick = () => {
    touring = false
    pause(true)
    body.classList.remove('tour')
    $('showcase').hidden = true
    $('showroom').click()
    size()
    sync()
  }
  $('prev').onclick = () => step(page - 1)
  $('next').onclick = () => step(page + 1)
  $('play').onclick = () => {
    if (!playing && page === slides.length - 1 && elapsed === 0) step(0)
    pause(playing)
  }
  window.addEventListener(
    'keydown',
    (e) => {
      if (!touring) return
      const action = { Escape: 'leave', Space: 'play', ArrowRight: 'next', ArrowLeft: 'prev' }[e.code]
      if (action || e.code === 'KeyH') {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (action && !e.repeat) $(action).click()
      }
    },
    true,
  )
  c.addEventListener('start', () => {
    auto(false)
    if (touring) pause(true)
  })
  document.addEventListener('click', (e) => {
    if (e.target.closest('#views,#nav,#reset,#measure,#explode,#restore')) auto(false)
    sync()
  })
  document.addEventListener('input', sync)
  $('component').addEventListener('change', () => {
    auto(false)
    sync()
  })
  sync()
  return (dt) => {
    if (touring && !playing) return
    let rate = spin ? 0.24 : 0
    if (touring) {
      elapsed += dt
      let t = Math.min(1, elapsed / 8.5)
      progress(t)
      const key = slides[page][2]
      rate = key === 'Hero' || key === 'Quarter' ? 0.119 : key === 'structure' ? 0.079 : 0
      if (key === 'frontAxle') {
        $('travel').value = 68 * Math.sin(4 * Math.PI * t) * Math.sin(Math.PI * t)
        $('travel').oninput()
      }
      if (['assembly', 'headL', 'wingL'].includes(key)) {
        const f = Math.max(0, Math.min(1, (t - 0.08) * 2.1, (1 - t) * 4))
        const value = Math.round(96 * f * f * (3 - 2 * f))
        if (+$('spread').value !== value) {
          $('spread').value = value
          $('spread').oninput()
        }
        rate = 0.049
      }
      if (t >= 1) {
        if (page === slides.length - 1) {
          pause(true)
          elapsed = 0
        } else step(page + 1)
        return
      }
    }
    if (rate) {
      const cam = c.object,
        off = cam.position.clone().sub(c.target)
      off.applyAxisAngle(cam.up, -dt * rate)
      cam.position.copy(c.target).add(off)
      c.update()
      draw()
    }
  }
}
