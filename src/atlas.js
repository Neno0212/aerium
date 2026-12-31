'use strict';

(() => {
const airports = AeriumAirfields
const world = AeriumEarth
const { info, photos, sources, shots, imagePaths } = AeriumCatalog
const storageKey = 'aerium.atlas.v1'
const root = document.getElementById('airbook')
const el = id => root.querySelector('#ae-' + id)
const cv = el('c'), ball = el('earth'), picker = el('select')
const photo = el('wing'), folio = el('folio'), reference = el('reference')
const n2 = i => String(i).padStart(2, '0')
const bind = (id, fn) => el(id).addEventListener('click', fn)
const clamp = (v, low, high) => Math.min(high, Math.max(low, v))
const wrapped = v => ((v + 180) % 360 + 360) % 360 - 180
const textAt = (id, v) => { el(id).textContent = v }
const pressed = (node, flag) => node.setAttribute('aria-pressed', String(flag))
const motionPreference = window.matchMedia?.('(prefers-reduced-motion: reduce)')
const ext = (url, label, cls = '') =>
  '<a target="_blank" rel="noreferrer noopener" href="' + url + '" class="' + cls + '">' + label + '</a>'

const regions = { asia: 132, eu: 19, us: -88 }
const regionOf = i => i === 2 ? 'us' : [1, 5].includes(i) ? 'eu' : 'asia'
let mode = 'globe', previous = 'globe', idx = 0, equal = false
let night = false, az = 0, pitch = 33, queued = false
let lon = regions.asia, spin = !motionPreference?.matches
let spread = 0, full = false, swipe = null, failed = false

function loadView() {
  try {
    return JSON.parse(window.sessionStorage.getItem(storageKey)) || {}
  } catch {
    return {}
  }
}

// Only the arrival photo is distributed. The other four spreads open their source
// pages on request and never make an image request, even when paging by touch.
function showPhoto() {
  const [key, chapter, title, line, author, name, url, lic, path, note] = shots[spread]
  const linked = !Object.prototype.hasOwnProperty.call(imagePaths, key)
  const unavailable = linked || failed
  if (!linked && !photo.getAttribute('src')) photo.src = imagePaths[key]
  photo.hidden = unavailable
  reference.hidden = !unavailable
  folio.dataset.shot = key
  folio.classList.toggle('linked', unavailable)
  folio.classList.toggle('full', full && !unavailable)
  if (unavailable) {
    reference.href = url
    reference.textContent = linked ? '在 Wikimedia Commons 看原作　↗' : '照片未载入，打开作者原文　↗'
    reference.setAttribute('aria-label', title + ' · ' + author + '，在新标签页查看原作')
  }
  textAt('chapter', n2(spread + 1) + '   /   ' + chapter)
  textAt('headline', title)
  textAt('words', line)
  textAt('which', n2(spread + 1) + ' / ' + n2(shots.length))
  el('fit').hidden = unavailable
  textAt('fit', full ? '杂志版' : '看全图')
  pressed(el('fit'), full && !unavailable)
  textAt('inside', key === 'station' ? '↶　回到扉页' : 'B1F　JR 机场站')
  textAt('smile', key === 'choco' ? '↶　回到扉页' : '3F　巧克力世界')
  el('attribution').innerHTML = '© ' + ext(url,author) + '　' +
    ext('https://creativecommons.org/licenses/' + path + '/', 'CC ' + lic) + '<br>' +
    note
  el('attribution').querySelector('a')?.setAttribute('aria-label', author + ' · ' + name + '，打开出处')
}

photo.addEventListener('error', () => {
  failed = true
  if (mode === 'album' && idx === 0) showPhoto()
})

function turn(delta) {
  if (mode !== 'album' || idx !== 0) return
  spread = (spread + shots.length + delta) % shots.length
  showPhoto()
  save()
}

for (const [button, place] of [['inside', 'station'], ['smile', 'choco']]) {
  bind(button, () => {
    if (idx !== 0 || mode !== 'album') return
    full = false
    spread = shots[spread][0] === place ? 0 : shots.findIndex(row => row[0] === place)
    showPhoto()
    save()
  })
}
bind('earlier',()=>turn(-1))
bind('later',()=>turn(1))
bind('fit',()=>{full=!full;showPhoto();save()})
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || e.target === picker) return
  if (e.key === 'Escape') {
    if (mode === 'tiles') closeDirectory()
    else if (mode === 'album' && full && !el('fit').hidden) {
      full = false
      showPhoto()
      save()
    } else if (mode === 'album') backToModel()
    else if (mode === 'model') home()
    return
  }
  if (e.target !== document.body && !el('album').contains(e.target)) return
  if (idx !== 0 || mode !== 'album') return
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    turn(e.key === 'ArrowRight' ? 1 : -1)
  }
})
el('folio').addEventListener('pointerdown',e=>{
 if(e.target === reference || e.button!==0||e.isPrimary===false){swipe=null;return}
 swipe=[e.pointerId,e.clientX,e.clientY]
 folio.setPointerCapture(e.pointerId)
})
el('folio').addEventListener('pointercancel',()=>{swipe=null})
el('folio').addEventListener('pointerup',e=>{
 if(!swipe||swipe[0]!==e.pointerId)return
 let x=e.clientX-swipe[1],y=e.clientY-swipe[2];swipe=null
 if(Math.abs(x)>Math.max(38,Math.abs(y)*1.45))turn(x<0?1:-1)
})

function save(){
 try {
   const state = { airport: airports[idx].id, mode, night, az, pitch, lon, spin, equal, spread, full }
   window.sessionStorage.setItem(storageKey, JSON.stringify(state))
 } catch {
   // The viewer also works when storage is disabled for local files.
 }
}


function put(canvas,w,h,bytes){
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 canvas.getContext('2d').putImageData(new ImageData(bytes,w,h),0,0)
}
let quality=false
function draw(quick=false){
 quality=quick
 if(queued)return
 queued=true
 window.requestAnimationFrame(()=>{
    queued=false
    if(mode!=='model')return
    let w=quality?448:clamp(16*Math.ceil(((cv.clientWidth||730)*1.9)/16),928,1360)
    put(cv,w,w*9/16,diorama(airports[idx],az,pitch,w,w*9/16,quality,night))
 })
}

function album(){
 const d=airports[idx],m=info[idx]
 el('feature').hidden=el('folios').hidden=idx!==0
 if(idx===0)showPhoto()
 textAt('fig',idx===0?'CTS  /  新千岁机场':m[0]+'  /  '+d.id+'  ·  '+m[2])
 textAt('title',m[1]+' · '+m[6]);textAt('text',m[7])
 el('map').innerHTML=diagram(d,m)
 el('run').innerHTML=diagram(d,m,true)
 el('list').innerHTML=m[9].map((l,j)=>'<span><b>'+'ABCD'[j]+'</b> '+l+'</span>').join('')
 el('links').innerHTML=photos[idx].map(([label,key,who,lic])=>ext('https://commons.wikimedia.org/wiki/File:'+key,'<span>'+label+' ↗</span><span class="tiny">'+who+' · '+lic+'</span>','photo')).join('')
}



// Airport labels use local civil time, including daylight-saving rules.
const zones = ['Asia/Tokyo', 'Europe/Berlin', 'America/Chicago', 'Asia/Tokyo',
  'Asia/Tokyo', 'Europe/Istanbul', 'Asia/Seoul', 'Asia/Shanghai', 'Asia/Shanghai']
const timeFormat = zone => new Intl.DateTimeFormat('en-GB', {
  timeZone: zone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
})
const utc = timeFormat('UTC')
const clocks = zones.map(timeFormat)
const signs = []
let clockTimer = 0

function showTimes() {
  const now = new Date()
  textAt('utc', utc.format(now))
  textAt('local', clocks[idx].format(now))
  for (const { time, button, index } of signs) {
    const value = clocks[index].format(now)
    time.textContent = value
    button.setAttribute('aria-label', info[index][1] + '机场 ' + info[index][0] +
      '，当地时间 ' + value + '，进入沙盘')
  }
}

function runClocks() {
  window.clearInterval(clockTimer)
  showTimes()
  clockTimer = window.setInterval(() => { if (!document.hidden) showTimes() }, 10000)
}

const layout = [[0], [1], [2], [3, 4], [5], [6], [7, 8]]
const markers = []
const traces = routeTraces(airports)
let cam, bounds, cpu, gpu
let hits = [], frame = 0, stamp = 0, dragging = false
let hovering = false, focusing = false

function setupMap() {
  for (const group of layout) {
    const pin = document.createElement('div')
    pin.className = 'pin'
    for (const index of group) {
      const name = index === 2 ? '奥黑尔' : info[index][1]
      const shortName = [3, 4, 6, 7, 8].includes(index)
        ? '<span class="prefix">' + name.slice(0, 2) + '</span>' + name.slice(2) : name
      const button = document.createElement('button')
      button.type = 'button'
      button.innerHTML = '<b>' + info[index][0] + '</b><span>' +
        shortName + '</span>'
      const time = document.createElement('time')
      button.appendChild(time)
      signs.push({ button, time, index })
      button.addEventListener('click', () => jump(index))
      pin.appendChild(button)
    }
    el('pins').appendChild(pin)
    markers.push({ pin, group })
  }
  showTimes()
  const surface = el('surface')
  try {
    gpu = createEarthSurface(surface, world)
  } catch {
    gpu = null
  }
  surface.hidden = !gpu
  surface.addEventListener('webglcontextlost', () => {
    gpu = null
    surface.hidden = true
    if (mode === 'globe') resizeMap()
  })
}

function resizeMap() {
  if (mode !== 'globe') return
  if (!markers.length) setupMap()
  const width = ball.clientWidth || window.innerWidth
  const height = ball.clientHeight || window.innerHeight
  if (!width || !height) return
  cam = globeCamera(width, height)
  if (!gpu) {
    const scale = Math.min(1.5, Math.sqrt(720000 / (width * height)))
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale))
    if (!cpu || cpu.width !== w || cpu.height !== h) {
      cpu = { width: w, height: h, atlas: makeGlobe(world, w, h) }
    }
  }
  const top = el('mast').offsetHeight, bottom = el('foot').offsetHeight
  bounds = top + bottom + 100 < height ? { top: top + 4, bottom: bottom + 4 } : {}
  // Read button dimensions only on resize or a font swap, never while spinning.
  for (const { pin } of markers) pin.hidden = false
  for (const item of markers) {
    item.bw = item.pin.offsetWidth
    item.bh = item.pin.offsetHeight
  }
  paintEarth()
}

function paintEarth() {
  if (!cam || mode !== 'globe') return
  if (gpu) gpu(cam, lon)
  else put(ball, cpu.width, cpu.height, cpu.atlas.draw(lon))

  const projected = []
  for (const { group, bw, bh } of markers) {
    const k = group[0]
    const [x, y, visible] = cam.point(...airports[k].center, lon)
    if (visible && x > 6 && x < cam.width - 6 && y > 5 && y < cam.height - 5) {
      projected.push({ x, y, bw, bh, k })
    }
  }
  const { marks, lines } = placeLabels(projected, cam.width, cam.height, bounds)
  for (const { pin, group } of markers) {
    const item = marks.find(m => m[0] === group[0])
    if (pin.hidden !== !item) pin.hidden = !item
    if (item) pin.style.transform = 'translate3d(' + item[1].toFixed(2) + 'px,' +
      item[2].toFixed(2) + 'px,0) translateY(-50%)'
  }
  hits = lines
  drawOverlay(el('traces'), cam, lon, traces, lines)
  for (const [key, center] of Object.entries(regions)) {
    const active = Math.abs(wrapped(lon - center)) < 24
    if (el(key).getAttribute('aria-pressed') !== String(active)) pressed(el(key), active)
  }
}

function stopSpinning() {
  if (frame) window.cancelAnimationFrame(frame)
  frame = 0
}

function moving() {
  return mode === 'globe' && spin && !dragging && !hovering && !focusing &&
    !document.hidden && root.isConnected
}

function advance(now) {
  frame = 0
  if (!moving()) return
  const elapsed = now - stamp
  if (elapsed >= (gpu ? 30 : 80)) {
    lon = wrapped(lon + Math.min(160, elapsed) * .00042)
    stamp = now
    paintEarth()
  }
  frame = window.requestAnimationFrame(advance)
}

function motion() {
  stopSpinning()
  el('roll').dataset.spinning = String(spin)
  textAt('roll-text', spin ? '暂停自转' : '开始自转')
  if (moving()) {
    stamp = performance.now()
    frame = window.requestAnimationFrame(advance)
  }
}

function centerMap(q) {
  lon = q
  spin = false
  paintEarth()
  motion()
  save()
}

function home() {
  if (mode === 'globe') lon = regions.asia
  else if (mode !== 'tiles') lon = regions[regionOf(idx)]
  spin = !motionPreference?.matches
  switchTo('globe', 'replace')
  el('index').focus({ preventScroll: true })
}

el('pins').addEventListener('pointerover', e => {
  if (e.pointerType === 'mouse') { hovering = true; motion() }
})
el('pins').addEventListener('pointerout', () => { hovering = false; motion() })
el('pins').addEventListener('focusin', () => { focusing = true; motion() })
el('pins').addEventListener('focusout', () => { focusing = false; motion() })
motionPreference?.addEventListener?.('change', e => {
  if (e.matches) { spin = false; motion() }
})
for (const [id, value] of Object.entries(regions)) bind(id, () => centerMap(value))
bind('roll', () => { spin = !spin; motion(); save() })


// A bare URL always starts at the map. Explicit airport links can resume a
// camera or photo from this tab without hijacking a fresh visit to the museum.
function fromLocation() {
  const hash = window.location.hash.slice(1).toUpperCase()
  const [code, part] = hash.split('/')
  const entry = info.findIndex(row => row[0] === code)
  const stored = loadView()
  idx = Math.max(0, entry)
  const sameAirport = entry >= 0 && stored.airport === airports[idx].id
  equal = stored.equal === true
  night = stored.night === true
  az = sameAirport && Number.isFinite(stored.az) ? wrapped(stored.az) : info[idx][4]
  pitch = sameAirport && Number.isFinite(stored.pitch) ? clamp(stored.pitch, 26, 77) : info[idx][5]
  mode = entry < 0 ? 'globe' : part === 'ALBUM' ? 'album' : 'model'
  const resume = sameAirport && mode === 'album' && stored.mode === 'album'
  spread = resume && Number.isInteger(stored.spread) && stored.spread >= 0 &&
    stored.spread < shots.length ? stored.spread : 0
  full = resume && stored.full === true
  previous = 'globe'
  lon = regions[regionOf(idx)]
  spin = !motionPreference?.matches
  update()
}

function changeAddress(method) {
  const hash = mode === 'globe' ? '#earth' : '#' + info[idx][0] + (mode === 'album' ? '/album' : '')
  if (hash.toUpperCase() === window.location.hash.toUpperCase()) return
  try {
    window.history[method === 'replace' ? 'replaceState' : 'pushState'](null, '', hash)
  } catch {
    // Some file viewers forbid the History API. The page remains navigable.
  }
}

function update() {
  const d = airports[idx], m = info[idx], onMap = mode === 'globe', menu = mode === 'tiles'
  const reading = mode === 'album', modeling = mode === 'model'
  dragging = hovering = focusing = false
  stopSpinning()
  root.dataset.view = mode
  root.classList.toggle('dark', !onMap && !menu && night)
  for (const view of ['model', 'globe', 'album', 'tiles']) el(view).hidden = view !== mode
  el('world').hidden = onMap || menu
  el('clock').hidden = !onMap
  el('browse').hidden = onMap || menu
  el('source').hidden = onMap
  el('journal').hidden = idx !== 0 || (!modeling && !reading)
  el('footer').hidden = el('references').hidden = onMap
  el('equal').checked = equal
  textAt('menu-text', menu ? '关闭目录' : '机场目录')
  el('index').setAttribute('aria-expanded', String(menu))
  textAt('close-text', previous === 'globe' ? '返回地球' : previous === 'album' ? '回到图册' : '回到沙盘')
  textAt('open-text', idx === 0 ? '翻开实景图册' : '打开图册')
  textAt('count', n2(idx + 1) + ' / ' + n2(info.length) + '　' + d.id + '　' + m[2])
  textAt('pos', n2(idx + 1) + ' / ' + n2(info.length))
  textAt('code', m[0])
  textAt('city', m[1] + '机场')
  textAt('sub', m[11])
  textAt('memory', m[8])
  picker.value = String(idx)
  cv.setAttribute('aria-label', m[1] + '机场建筑沙盘。拖动旋转，点击进入图册。')
  pressed(el('day'), !night)
  pressed(el('night'), night)
  showTimes()
  if (onMap) {
    resizeMap()
  } else {
    const osm = ext('https://www.openstreetmap.org/copyright', '© OpenStreetMap 贡献者') +
      ' · ' + ext('https://opendatacommons.org/licenses/odbl/1-0/', 'ODbL 1.0')
    const note = modeling ? '楼高、屋面与飞机为示意。' : reading ? '地图为简化快照。' : ''
    const links = reading ? '　' + ext(sources[0] + d.id + '.json', '建筑数据') + ' · ' +
      ext(sources[1] + d.id + '.json', '场地数据') : ''
    el('source').innerHTML = note + ' ' + osm + links
    if (modeling) draw()
    if (reading) album()
    if (menu) catalogView()
  }
  motion()
}

function scrollTop() {
  root.scrollIntoView?.({ block: 'start', behavior: 'instant' })
}

function switchTo(name, method = 'push') {
  if (name === 'album' && mode !== 'album' && mode !== 'tiles') {
    spread = 0
    full = false
  }
  mode = name
  if (method !== 'keep') changeAddress(method)
  update()
  if (mode !== 'tiles') save()
  scrollTop()
}

function jump(index, keepAlbum = false) {
  spread = 0
  full = false
  const current = mode === 'tiles' ? previous : mode
  idx = (index + info.length) % info.length
  az = info[idx][4]
  pitch = info[idx][5]
  switchTo(keepAlbum && current === 'album' ? 'album' : 'model', current === 'globe' ? 'push' : 'replace')
  el(mode === 'album' ? 'back' : 'city').focus({ preventScroll: true })
}

function openAlbum() {
  switchTo('album')
  el(idx === 0 ? 'later' : 'back').focus({ preventScroll: true })
}

function backToModel() {
  switchTo('model', 'replace')
  el('open').focus({ preventScroll: true })
}

function closeDirectory() {
  switchTo(previous, 'keep')
  el('index').focus({ preventScroll: true })
}

bind('index', () => {
  if (mode === 'tiles') return closeDirectory()
  previous = mode
  switchTo('tiles', 'keep')
  el('dir-title').focus({ preventScroll: true })
})
bind('close', closeDirectory)
bind('brand', home)
bind('world', home)
bind('open', openAlbum)
bind('back', backToModel)
bind('top', e => { e.preventDefault(); scrollTop(); el('brand').focus({ preventScroll: true }) })
window.addEventListener('hashchange', () => { fromLocation(); scrollTop() })


// Tap selects a feature. Only motion past the threshold counts as a drag.
function drag(canvas, start, move, end) {
  let pointer = null
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.isPrimary === false || pointer) return
    canvas.setPointerCapture(e.pointerId)
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false, data: start() }
  })
  canvas.addEventListener('pointermove', e => {
    if (!pointer || e.pointerId !== pointer.id) return
    const x = e.clientX - pointer.x, y = e.clientY - pointer.y
    if (!pointer.moved && Math.abs(x) + Math.abs(y) < 5) return
    pointer.moved = true
    move(pointer.data, x, y)
  })
  function stop(e) {
    if (!pointer || pointer.id !== e.pointerId) return
    const moved = pointer.moved
    pointer = null
    end(moved || e.type !== 'pointerup', e)
  }
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, stop)
}

drag(cv, () => [az, pitch], ([a, p], x, y) => {
  az = wrapped(a - 215 * x / cv.clientWidth)
  pitch = clamp(p + 100 * y / cv.clientWidth, 26, 77)
  draw(true)
}, moved => {
  if (mode !== 'model') return
  if (!moved) return openAlbum()
  draw()
  save()
})

drag(ball, () => {
  dragging = true
  motion()
  return lon
}, (start, x) => {
  if (mode !== 'globe') return
  spin = false
  lon = wrapped(start - 75 * x / cam.radius)
  paintEarth()
}, (moved, e) => {
  dragging = false
  if (mode !== 'globe') return
  if (!moved) {
    const rect = ball.getBoundingClientRect()
    const x = e.clientX - rect.left, y = e.clientY - rect.top
    const hit = hits.find(([px, py]) => Math.hypot(x - px, y - py) <= 17)
    if (hit) return jump(hit[4])
  }
  motion()
  save()
})

for (const [i, m] of info.entries()) {
  const option = document.createElement('option')
  option.value = String(i)
  option.textContent = m[0] + '　' + m[1]
  picker.appendChild(option)
  const tile = document.createElement('button')
  tile.addEventListener('click', () => jump(i))
  el('catalog').appendChild(tile)
}

function catalogView() {
  textAt('units', equal ? '每幅图宽约 6.9 公里' : '各座机场单独缩放')
  Array.from(el('catalog').children).forEach((button, i) => {
    const m = info[i]
    button.innerHTML = diagram(airports[i], m, false, true, equal) +
      '<span class="ticket"><b>' + m[0] + '</b><span>' + m[1] + '</span><i aria-hidden="true">↗</i></span>'
    button.setAttribute('aria-label', m[0] + ' ' + m[1] + '机场，进入沙盘')
  })
}

el('equal').addEventListener('change', () => {
  equal = el('equal').checked
  catalogView()
  try {
    const state = { ...loadView(), equal }
    window.sessionStorage.setItem(storageKey, JSON.stringify(state))
  } catch { /* Optional preference. */ }
})
for (const [key, dir] of [['l', -1], ['r', 1]]) bind(key, () => {
  az = wrapped(az + dir * 30)
  draw()
  save()
})
for (const [key, dark] of [['night', true], ['day', false]]) bind(key, () => {
  night = dark
  update()
  save()
})
bind('prev', () => jump(idx - 1, true))
bind('next', () => jump(idx + 1, true))
picker.addEventListener('change', () => jump(Number(picker.value), true))

function resize() {
  if (mode === 'globe') resizeMap()
  if (mode === 'model') draw()
}
if (window.ResizeObserver) {
  const observer = new window.ResizeObserver(resize)
  observer.observe(ball)
  observer.observe(cv)
} else {
  window.addEventListener('resize', resize)
}
document.fonts?.ready.then(resize)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopSpinning()
  else { showTimes(); motion() }
})
window.addEventListener('pagehide', () => {
  stopSpinning()
  window.clearInterval(clockTimer)
})
window.addEventListener('pageshow', event => {
  if (event.persisted) { runClocks(); resize(); motion() }
})

fromLocation()
runClocks()
})()
