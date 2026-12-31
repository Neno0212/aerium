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
const { catalog, airports, diorama, diagram, makeGlobe, earth } = new Function(renderers +
  '\nreturn { catalog: AeriumCatalog, airports: AeriumAirfields, earth: AeriumEarth, diorama, diagram, makeGlobe }')()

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

// Exercise the production event handlers without a browser or network.
function viewer({ width = 720, hash = '', reduce = false, saved = null, blocked = false } = {}) {
  const nodes = new Map()
  const paints = []
  const timers = new Map()
  const images = []
  let next = 0
  let now = 0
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
      this.offsetWidth = width < 560 ? 42 : 80
      this.offsetHeight = 38
    }
    addEventListener(type, fn) { this.events[type] = fn }
    emit(type = 'click', options = {}) {
      this.events[type]({ type, target: this, preventDefault() {}, ...options })
      while (paints.length) paints.shift()()
    }
    appendChild(child) { this.children.push(child) }
    contains(child) { return this === child }
    querySelector(key) {
      if (key === 'a') return new Element('link')
      assert.ok(nodes.has(key), 'Missing element ' + key)
      return nodes.get(key)
    }
    getContext() {
      return { putImageData: image => { this.image = image } }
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
  const document = Object.assign(new Element(), {
    body: new Element('body'),
    getElementById: key => nodes.get('#' + key),
    createElement: () => new Element()
  })
  const window = Object.assign(new Element(), {
    location: { hash },
    matchMedia: () => ({ matches: reduce }),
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
  const run = new Function('document', 'window', 'requestAnimationFrame', 'ImageData',
    'setInterval', 'clearInterval', 'performance', source)
  run(document, window, fn => paints.push(fn), ImageData,
    fn => { timers.set(++next, fn); return next },
    id => timers.delete(id), { now: () => now })
  while (paints.length) paints.shift()()
  return {
    el, root, window, timers, images,
    saved: () => saved,
    click: name => el(name).emit(),
    key: key => document.emit('keydown', { key, target: document.body }),
    tick() {
      now += 150
      for (const fn of timers.values()) fn()
    }
  }
}

test('the CTS journal handles swipe, keys, direct access and safe source links', () => {
  const { el, click, key, images, saved } = viewer({ width: 360 })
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
  const again = viewer({ saved: saved() })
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

test('the close-up globe rotates, pauses, switches region and respects reduced motion', () => {
  const { el, root, timers, tick, click, key, window } = viewer({ hash: '#earth' })
  assert.equal(root.wide, true)
  assert.equal(timers.size, 1)
  const before = el('earth').image.bytes.slice()
  tick()
  assert.ok(el('earth').image.bytes.some((v, i) => v !== before[i]))
  window.emit('pagehide')
  assert.equal(timers.size, 0)
  window.emit('pageshow', { persisted: true })
  assert.equal(timers.size, 1)
  key('Escape')
  assert.equal(root.wide, false)
  for (const region of ['asia', 'eu', 'us']) {
    click(region)
    assert.ok(el('leaders').innerHTML.includes('<circle'))
    assert.equal(timers.size, 0)
  }
  click('roll')
  assert.equal(timers.size, 1)
  click('wide')
  el('pins').children[2].children[0].emit()
  assert.equal(el('code').textContent, 'ORD')
  assert.equal(timers.size, 0)
  assert.equal(root.wide, false)
  const still = viewer({ width: 320, reduce: true, hash: '#earth' })
  assert.equal(still.timers.size, 0)
  still.click('roll')
  assert.equal(still.timers.size, 1)
  still.click('exit-map')
  assert.equal(still.timers.size, 0)
})
