'use strict'

const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const read = file => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8')
const html = read('index.html')
const files = [...html.matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1])
const source = files.map(read).join('\n;\n')
const renderers = files.filter(file => file !== 'src/atlas.js').map(read).join('\n;\n')
const { catalog, airports, diorama, diagram, makeGlobe, earth, globeCamera, placeLabels, routeTraces } = new Function(renderers +
  '\nreturn { catalog: AeriumCatalog, airports: AeriumAirfields, earth: AeriumEarth, diorama, diagram, makeGlobe, globeCamera, placeLabels, routeTraces }')()

function frame(bytes, w, h) {
  assert.ok(bytes instanceof Uint8ClampedArray)
  assert.equal(bytes.length, w * h * 4)
  const sample = new Set()
  for (let k = 0; k < bytes.length; k += 4 * 29) {
    if (bytes[k + 3] !== 255) throw Error('Unexpected transparent pixel')
    sample.add(bytes[k] * 65536 + bytes[k + 1] * 256 + bytes[k + 2])
  }
  assert.ok(sample.size > 15, 'Frame should have visible detail')
}

test('the static viewer resolves its files locally and distributes one WebP', () => {
  assert.equal(files.length, 7)
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1])
  assert.equal(new Set(ids).size, ids.length)
  for (const entry of html.matchAll(/<(?:link|script) [^>]*(?:src|href)="([^"]+)"/g)) {
    assert.ok(!entry[1].includes(':'))
    assert.ok(read(entry[1]).length)
  }
  assert.ok(html.includes('id="airbook" data-view="globe"'))
  assert.ok(/id="ae-model"[^>]+hidden/.test(html))
  assert.ok(!/id="ae-globe"[^>]+hidden/.test(html))
  assert.ok(!/src="\//.test(html))
  assert.ok(read('styles/site.css').includes('100dvh'))
  assert.ok(read('assets/fonts/OFL.txt').includes('SIL OPEN FONT LICENSE'))
  assert.equal((html.match(/<img\b/g) || []).length, 1)
  assert.ok(!/data:image|<img[^>]*src="https?:/i.test(html + source))
  assert.equal(Object.keys(catalog.imagePaths).join(), 'wing')
  const file = catalog.imagePaths.wing
  const bytes = fs.readFileSync(path.resolve(__dirname, '..', file))
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  assert.ok(read('CREDITS.md').includes(file))
  assert.ok(read('CREDITS.md').includes('CC BY-NC-SA 4.0'))
  assert.equal(catalog.shots.length, 5)
  for (const shot of catalog.shots.slice(1)) {
    assert.ok(shot[6].startsWith('https://commons.wikimedia.org/wiki/File:'))
    assert.ok(read('CREDITS.md').includes(shot[6]))
  }
})

test('all nine airports render by day and night with plans and runway diagrams', () => {
  assert.equal(airports.length, 9)
  assert.equal(new Set(airports.map(a => a.id)).size, 9)
  assert.equal(catalog.info.length, airports.length)
  assert.equal(catalog.photos.length, airports.length)
  for (const [i, airport] of airports.entries()) {
    const info = catalog.info[i]
    assert.ok(info[8].trim().length > 0, 'Each entry has a travel note')
    assert.equal(info[9].length, info[10].length)
    assert.ok(info[10].every(j => airport.lines[j]))
    assert.ok(airport.run.length && airport.taxi[4].length)
    for (const args of [[], [true], [false, true], [false, true, true]]) {
      const svg = diagram(airport, info, ...args)
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'))
      assert.ok(!/undefined|NaN|Infinity/.test(svg))
    }
    const draw = night => diorama(airport, info[4], info[5], 320, 180, false, night)
    const day = draw(false)
    const night = draw(true)
    frame(day, 320, 180)
    frame(night, 320, 180)
    assert.ok(day.some((value, j) => value !== night[j]))
  }
})

test('16:9 projection covers every pixel, wraps at 360° and places the airport pins', () => {
  const globe = makeGlobe(earth, 320, 180)
  const first = globe.draw(133).slice()
  frame(first, 320, 180)
  const next = globe.draw(134)
  assert.ok(first.some((v, i) => v !== next[i]))
  assert.ok(globe.draw(133 + 360).every((v, i) => first[i] === v))
  for (const [i, { center }] of airports.entries()) {
    const meridian = i === 2 ? -88 : [1, 5].includes(i) ? 20 : 133
    const [x, y, shown] = globe.point(...center, meridian)
    assert.ok(shown && x > 0 && y > 0 && x < 320 && y < 180)
  }
})



// Use the production scripts and event handlers. These DOM doubles cover
// navigation and drawing commands, not a browser's font metrics or CSS layout.
function viewer({ width = 480, height = 320, hash = '', reduce = false, saved = null,
  blocked = false, loseGPU = false } = {}) {
  const nodes = new Map()
  const paints = new Map()
  const timers = new Map()
  const images = []
  const addresses = []
  let next = 0
  let now = 0
  let arcCount = 0
  function tick() {
    now += 150
    const queue = [...paints.values()]
    paints.clear()
    for (const fn of queue) fn(now)
  }
  class Element {
    constructor(id) {
      this.id = id
      this.children = []
      this.classList = { toggle: (k, v) => { this[k] = v } }
      this.events = {}
      this.dataset = {}
      this.style = {}
      this.isConnected = true
      this.clientWidth = width
      this.clientHeight = height
      this.offsetWidth = width <= 600 ? 92 : 180
      this.offsetHeight = 44
    }
    addEventListener(type, fn) { this.events[type] = fn }
    emit(type = 'click', options = {}) {
      assert.ok(this.events[type], 'Missing ' + type + ' listener on ' + this.id)
      this.events[type]({ type, target: this, preventDefault() {}, ...options })
      tick()
    }
    appendChild(child) { this.children.push(child) }
    contains(child) { return this === child }
    querySelector(key) {
      if (key === 'a') return new Element('link')
      assert.ok(nodes.has(key), 'Missing element ' + key)
      return nodes.get(key)
    }
    getBoundingClientRect() { return { left: 0, top: 0 } }
    getContext(type) {
      if (type === 'webgl') return null
      assert.equal(type, '2d')
      return {
        putImageData: image => { this.image = image },
        setTransform() {}, clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
        fill() {}, stroke() {}, arc() { arcCount++ }
      }
    }
    setPointerCapture() {}
    setAttribute(key, value) { this[key] = value }
    getAttribute(key) { return this[key] }
    focus() { document.activeElement = this }
    set src(value) { this.url = value; images.push(value) }
    get src() { return this.url }
  }

  for (const m of html.matchAll(/\bid="([^"]+)"/g)) nodes.set('#' + m[1], new Element(m[1]))
  const root = nodes.get('#airbook')
  const el = key => root.querySelector('#ae-' + key)
  const document = Object.assign(new Element('document'), {
    body: new Element('body'),
    getElementById: id => nodes.get('#' + id),
    createElement: tag => new Element(tag)
  })
  const location = { hash }
  const window = Object.assign(new Element('window'), {
    location, innerHeight: height, innerWidth: width,
    history: {
      pushState(state, title, url) { addresses.push(url); location.hash = url },
      replaceState(state, title, url) { addresses[Math.max(0, addresses.length - 1)] = url; location.hash = url }
    },
    WebGLRenderingContext: loseGPU,
    matchMedia: () => ({ matches: reduce }),
    requestAnimationFrame(fn) { paints.set(++next, fn); return next },
    cancelAnimationFrame: id => paints.delete(id),
    setInterval(fn) { timers.set(++next, fn); return next },
    clearInterval: id => timers.delete(id),
    sessionStorage: {
      getItem() {
        if (blocked) throw Error('Storage denied')
        return saved
      },
      setItem(key, value) {
        if (blocked) throw Error('Storage denied')
        saved = value
      }
    }
  })
  class ImageData {
    constructor(bytes, w, h) {
      assert.equal(bytes.length, w * h * 4)
      this.bytes = bytes
    }
  }
  const run = new Function('document', 'window', 'ImageData', 'performance', source)
  run(document, window, ImageData, { now: () => now })
  tick()
  return {
    el, root, window, document, timers, paints, images, tick, addresses,
    saved: () => saved, arcs: () => arcCount,
    click: name => el(name).emit(),
    key: key => document.emit('keydown', { key, target: document.body }),
    navigate(nextHash) {
      location.hash = nextHash
      window.emit('hashchange')
    }
  }
}

test('the CTS journal handles swipe, keys, direct access and safe source links', () => {
  const { el, click, key, images, saved } = viewer({ width: 360, height: 720, hash: '#CTS' })
  assert.equal(el('code').textContent, 'CTS')
  assert.equal(images.length, 0)
  click('open')
  assert.equal(el('wing').hidden, false)
  click('fit')
  assert.equal(el('folio').full, true)
  key('Escape')
  assert.equal(el('folio').full, false)
  for (let i = 1; i < 5; i++) {
    key('ArrowRight')
    assert.equal(el('headline').textContent, catalog.shots[i][2])
    assert.equal(el('reference').href, catalog.shots[i][6])
    assert.equal(el('reference').hidden, false)
    assert.equal(el('wing').hidden, true)
    assert.equal(el('fit').hidden, true)
  }
  const event = { button: 0, pointerId: 7, clientY: 12 }
  el('folio').emit('pointerdown', { ...event, clientX: 190 })
  el('folio').emit('pointerup', { ...event, clientX: 28 })
  assert.equal(el('headline').textContent, catalog.shots[0][2])
  click('inside')
  assert.equal(el('folio').dataset.shot, 'station')
  click('smile')
  assert.equal(el('folio').dataset.shot, 'choco')
  assert.equal(images.join(), catalog.imagePaths.wing)
  const again = viewer({ hash: '#CTS/album', saved: saved() })
  assert.equal(again.el('folio').dataset.shot, 'choco')
  click('smile')
  el('wing').emit('error')
  assert.equal(el('reference').href, catalog.shots[0][6])
  assert.equal(el('reference').hidden, false)
})

test('directory, comparison scale, travel notes and airport-to-airport browsing', () => {
  const { el, click, saved } = viewer({ blocked: true })
  click('index')
  assert.equal(el('catalog').children.length, 9)
  el('equal').checked = true
  el('equal').emit('change')
  assert.ok(el('units').textContent.includes('6.9'))
  el('catalog').children[1].emit()
  assert.equal(el('code').textContent, 'HAM')
  click('night')
  assert.equal(el('night')['aria-pressed'], 'true')
  click('open')
  for (let index = 1; index <= 9; index++) {
    const i = index % 9
    assert.equal(el('memory').textContent, catalog.info[i][8])
    assert.equal(el('feature').hidden, i !== 0)
    assert.ok(el('map').innerHTML.includes('<svg'))
    assert.ok(el('run').innerHTML.includes('<svg'))
    click('next')
  }
  assert.equal(saved(), null)
})


test('home opens on a moving map despite a saved album, and links keep their airport', () => {
  const saved = JSON.stringify({ mode: 'album', airport: 'EDDH', spread: 2, spin: false })
  const v = viewer({ saved, width: 390, height: 844, loseGPU: true })
  const { root, el, click, tick, paints, window, images, document, timers } = v
  assert.equal(root.dataset.view, 'globe')
  assert.equal(el('model').hidden, true)
  assert.equal(el('journal').hidden, true)
  assert.equal(el('browse').hidden, true)
  assert.equal(images.length, 0)
  assert.equal(el('surface').hidden, true)
  assert.equal(paints.size, 1)
  assert.ok(v.arcs() > 0)
  const before = el('earth').image.bytes.slice()
  tick()
  assert.ok(el('earth').image.bytes.some((value, i) => value !== before[i]))
  click('roll')
  assert.equal(paints.size, 0)
  click('roll')
  assert.equal(paints.size, 1)
  el('pins').emit('pointerover', { pointerType: 'mouse' })
  assert.equal(paints.size, 0)
  el('pins').emit('pointerout')
  assert.equal(paints.size, 1)
  document.hidden = true
  document.emit('visibilitychange')
  assert.equal(paints.size, 0)
  document.hidden = false
  document.emit('visibilitychange')
  assert.equal(paints.size, 1)
  window.emit('pagehide')
  assert.equal(timers.size + paints.size, 0)
  window.emit('pageshow', { persisted: true })
  assert.equal(paints.size, 1)
  assert.equal(timers.size, 1)
  click('index')
  assert.equal(paints.size, 0)
  click('close')
  assert.equal(root.dataset.view, 'globe')
  click('asia')
  el('pins').children[0].children[0].emit()
  assert.equal(root.dataset.view, 'model')
  assert.equal(el('code').textContent, 'CTS')
  assert.equal(window.location.hash, '#CTS')
  assert.equal(paints.size, 0)
  click('open')
  assert.equal(window.location.hash, '#CTS/album')
  v.navigate('#CTS')
  assert.equal(root.dataset.view, 'model')
  v.navigate('')
  assert.equal(root.dataset.view, 'globe')
  assert.equal(paints.size, 1)
  v.navigate('#not-an-airport')
  assert.equal(root.dataset.view, 'globe')
})

test('each airport sign opens the right terminal including Tokyo and Shanghai pairs', () => {
  const { el, root, click, paints, key } = viewer({ width: 640, height: 360, hash: '#earth', reduce: true })
  assert.equal(paints.size, 0)
  click('roll')
  assert.equal(paints.size, 1)
  const groups = [[0], [1], [2], [3, 4], [5], [6], [7, 8]]
  for (const [g, indices] of groups.entries()) {
    for (const [slot, index] of indices.entries()) {
      click(index === 2 ? 'us' : [1, 5].includes(index) ? 'eu' : 'asia')
      assert.equal(paints.size, 0)
      const label = el('pins').children[g]
      assert.equal(label.hidden, false)
      label.children[slot].emit()
      assert.equal(root.dataset.view, 'model')
      assert.equal(el('code').textContent, catalog.info[index][0])
      assert.equal(el('memory').textContent, catalog.info[index][8])
      assert.ok(/^\d\d:\d\d$/.test(el('local').textContent))
      assert.equal(el('journal').hidden, index !== 0)
      assert.equal(paints.size, 0)
      if (slot === 1) key('Escape')
      else click('world')
      assert.equal(root.dataset.view, 'globe')
      assert.equal(paints.size, 0)
    }
  }
})

test('map drag pauses the globe and tapping the marker opens the airport', () => {
  const { el, root, click, paints } = viewer({ width: 480, height: 320 })
  const pointer = { pointerId: 2, button: 0, clientX: 300, clientY: 200 }
  el('earth').emit('pointerdown', pointer)
  el('earth').emit('pointermove', { ...pointer, clientX: 120 })
  el('earth').emit('pointerup', { ...pointer, clientX: 120 })
  assert.equal(root.dataset.view, 'globe')
  assert.equal(paints.size, 0)
  click('us')
  const [x, y] = globeCamera(480, 320).point(...airports[2].center, -88)
  const tap = { ...pointer, clientX: x, clientY: y }
  el('earth').emit('pointerdown', tap)
  el('earth').emit('pointerup', tap)
  assert.equal(root.dataset.view, 'model')
  assert.equal(el('code').textContent, 'ORD')
})

test('camera and sign positions remain usable in portrait and landscape', () => {
  assert.ok(routeTraces(airports).flat(2).every(Number.isFinite))
  for (const [width, height] of [[320, 568], [390, 844], [844, 390], [1440, 810], [2560, 1080]]) {
    const cam = globeCamera(width, height)
    assert.ok(cam.radius > Math.hypot(width, height) / 2)
    for (const lon of [132, 19, -88]) {
      const points = []
      for (const k of [0, 1, 2, 3, 5, 6, 7]) {
        const [x, y, visible] = cam.point(...airports[k].center, lon)
        if (!visible || x < 6 || x > width - 6 || y < 5 || y > height - 5) continue
        const pair = k === 3 || k === 7
        const compact = width < 356 || height < 416
        const bw = compact ? pair ? 90 : 46 : width < 600 ? 102 : 196
        points.push({ k, x, y, bw, bh: pair && !compact ? 90 : 46 })
      }
      const bounds = { top: height < 500 ? 56 : 90, bottom: height < 500 ? 55 : 130 }
      const { marks } = placeLabels(points, width, height, bounds)
      assert.equal(marks.length, points.length)
      const rects = []
      for (const [k, x, cy] of marks) {
        const { bw, bh } = points.find(p => p.k === k)
        const y = cy - bh / 2
        assert.ok(x >= 0 && x + bw <= width)
        assert.ok(y >= bounds.top && y + bh <= height - bounds.bottom)
        for (const r of rects) {
          assert.ok(x + bw <= r.x || x >= r.x + r.bw || y + bh <= r.y || y >= r.y + r.bh)
        }
        rects.push({ x, y, bw, bh })
      }
    }
  }
})
