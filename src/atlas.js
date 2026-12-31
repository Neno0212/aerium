'use strict';

(() => {
const airports = AeriumAirfields
const world = AeriumEarth
const { info, photos, sources, shots, imagePaths } = AeriumCatalog
const storageKey = 'aerium.atlas.v1'
function loadView() {
  try {
    return JSON.parse(window.sessionStorage.getItem(storageKey))
  } catch {
    return null
  }
}

const root=document.getElementById('airbook'),el=id=>root.querySelector('#ae-'+id)
const cv=el('c'),ball=el('earth'),picker=el('select')
let equal=false,idx=0,mode='model',az=0,pitch=33,night=false,spin=false,lon=133,atlas=null,markers=[],last=0,stamp=0,queued=false,interval=0
const n2=i=>String(i).padStart(2,'0')
const bind=(id,fn)=>el(id).addEventListener('click',fn)
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
const wrapped=v=>((v+180)%360+360)%360-180
const textAt=(id,v)=>el(id).textContent=v
const pressed=(node,flag)=>node.setAttribute('aria-pressed',String(flag))
const prefers=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
const ext=(url,txt,cls='')=>'<a target="_blank" rel="noreferrer noopener" href="'+url+'" class="'+cls+'">'+txt+'</a>'
let spread = 0, full = false, swipe = null, wide = false
const photo = el('wing')
const folio = el('folio')
const reference = el('reference')
let failed = false

// Only the arrival photo is distributed. The other four spreads open their source
// pages on request and never make an image request, even when paging by touch.
function showPhoto() {
  const [key, chapter, title, line, author, name, url, lic, path, note] = shots[spread]
  const linked = !Object.hasOwn(imagePaths, key)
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
document.addEventListener('keydown',e=>{
 if (e.key === 'Escape' && mode === 'globe' && wide) {
   expand(false)
   el('wide').focus()
   return
 }
 if(e.target!==document.body&&!el('album').contains(e.target))return
 if(e.ctrlKey||e.metaKey||e.altKey||idx!==0||mode!=='album')return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();turn(e.key==='ArrowRight'?1:-1)
 }else if(e.key==='Escape'&&full){full=false;showPhoto();save()}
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

function restore(v){
 const a=v||{}
 idx=Math.max(0,airports.findIndex(t=>t.id===a.airport))
 mode=['album','model','globe','tiles'].includes(a.mode)?a.mode:'model'
 spread=Number.isInteger(a.spread)&&a.spread>=0&&a.spread<shots.length?a.spread:0;full=a.full===true
 night=a.night===true
 az=Number.isFinite(a.az)?wrapped(a.az):info[idx][4]
 pitch=Number.isFinite(a.pitch)?clamp(a.pitch,26,77):info[idx][5]
 lon=Number.isFinite(a.lon)?wrapped(a.lon):133
 equal=a.equal===true;el('equal').checked=equal
 spin=a.spin===true&&!prefers
 update()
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
 requestAnimationFrame(()=>{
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

function makeMarkers(){
 atlas=makeGlobe(world,960,540)
 const groups=[[0],[1],[2],[3,4],[5],[6],[7,8]]
 for(let pack of groups){
   let pin=document.createElement('div')
   pin.className='pin'+([6,7].includes(pack[0])?' west':'')
   for(let j of pack){
     let b=document.createElement('button')
     b.setAttribute('aria-label',info[j][1]+' '+info[j][0])
     b.innerHTML='<b>'+info[j][0]+'</b><span>'+(['新千岁','汉堡','奥黑尔','羽田','成田','伊斯坦布尔','仁川','浦东','虹桥'][j])+'</span>'
     b.addEventListener('click',()=>jump(j))
     pin.appendChild(b)
   }
   el('pins').appendChild(pin);markers.push([pin,pack[0]])
 }
}

function earth(){
 if(mode!=='globe')return
 if(!atlas)makeMarkers()
 put(ball,960,540,atlas.draw(lon))
 let w=ball.clientWidth||720,h=w*9/16
 let candidates=[]
 for(let [pin,k] of markers){
    let [x,y,shown]=atlas.point(...airports[k].center,lon)
    pin.hidden=!shown||x<5||x>955||y<0||y>540
    if(pin.hidden)continue
    candidates.push({x:x*w/960,y:y*h/540,bw:pin.offsetWidth,bh:pin.offsetHeight||38,k})
 }
 // In the expanded view, leave room for the bottom controls.
 let limit = wide && root.clientWidth >= 640 ? h - 68 : h
 let {marks,lines}=placeLabels(candidates,w,limit)
 for(let [pin,k] of markers){
    let item=marks.find(a=>a[0]===k)
    if(!item){pin.hidden=true;continue}
    pin.style.left=item[1]+'px';pin.style.top=item[2]+'px'
 }
 el('leaders').innerHTML=lines.map(([x,y,a,b])=>'<path d="M'+x+' '+y+'L'+a+' '+b+'" stroke="#f5d0a1" stroke-width="1.2"/><circle cx="'+x+'" cy="'+y+'" r="8.5" fill="#ffb657" opacity=".28"/><circle cx="'+x+'" cy="'+y+'" r="4.15" fill="#ffc269" stroke="#563119" stroke-width=".7"/>').join('')
 for(let [key,q] of [['asia',133],['eu',20],['us',-88]])el(key).classList.toggle('active',Math.abs(wrapped(lon-q))<24)
 textAt('roll',spin?'暂停自转':'开始自转')
}

function motion(){
 clearInterval(interval)
 interval=0
 if(mode==='globe'&&spin){
   last=Math.round(lon*12)
   stamp=performance.now()
   interval=setInterval(()=>{
     let t=performance.now(),dt=Math.min(180,t-stamp);stamp=t
     if(document.hidden||mode!=='globe'||!root.isConnected)return
     lon=wrapped(lon+dt*.00072)
     if(Math.round(lon*12)!==last){earth();last=Math.round(lon*12)}
   },96)
 }
}

function update(){
 let d=airports[idx],m=info[idx]
 root.classList.toggle('dark',mode==='globe'||night)
 for(let key of ['model','globe','album','tiles'])el(key).hidden=mode!==key
 textAt('open',idx===0?'翻开实景图册　↗':'打开图册　↗')
 textAt('world',mode==='globe'?'沙盘':'地球')
 textAt('index',mode==='tiles'?'关闭目录':'机场目录')
 textAt('count',n2(idx+1)+' / '+n2(info.length)+'　'+m[2])
 textAt('pos',n2(idx+1)+' / '+n2(info.length))
 textAt('code',m[0]);textAt('city',m[1]+'机场');textAt('sub',m[3]+'　/　'+d.id)
 textAt('memory',m[8]);picker.value=String(idx)
 cv.setAttribute('aria-label',m[1]+'机场建筑沙盘。可拖动旋转，点击打开图册。')
 pressed(el('day'),!night);pressed(el('night'),night)
 el('world').setAttribute('aria-pressed', String(mode==='globe'))
 el('index').setAttribute('aria-expanded', String(mode==='tiles'))
 const source=el('source')
 let osm=ext('https://www.openstreetmap.org/copyright','© OpenStreetMap 贡献者')+' · '+ext('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')
 if(mode==='globe'){
   source.innerHTML='海岸线与城市点 · '+ext('https://www.naturalearthdata.com/about/terms-of-use/','Natural Earth')+'　灯光为示意，同城机场合并标点。'
   earth()
 }else{
   source.innerHTML=(mode==='model'?'按主要客运楼轮廓绘制，楼高、屋面与飞机为示意。 ':mode==='album'?'地图为简化快照，仅供欣赏。 ':equal?'楼群按同一比例绘制。 ':'各楼群独立缩放。 ')+osm+(mode==='album'?'　'+ext(sources[0]+d.id+'.json','建筑数据')+' · '+ext(sources[1]+d.id+'.json','场地数据'):'')
   if(mode==='model')draw()
   if(mode==='album')album()
   if(mode==='tiles')catalogView()
 }
 motion()
}

// Keep the 16:9 projection intact when the map expands to the viewport.
function expand(value) {
  wide = value
  root.classList.toggle('wide', wide)
  pressed(el('wide'), wide)
  textAt('wide', wide ? '收起' : '铺满窗口')
  if (mode === 'globe') earth()
  root.scrollIntoView?.({ block: 'start', behavior: 'instant' })
}
bind('wide', () => expand(!wide))
bind('exit-map', () => { switchTo('model'); el('world').focus() })

function switchTo(name){
 if(wide && name!=='globe') expand(false)
 if(name==='album'&&mode!=='album'){spread=0;full=false}
 mode=name;update();save()
}

function jump(n,keep=false){
 spread=0;full=false
 idx=(n+info.length)%info.length;az=info[idx][4];pitch=info[idx][5]
 switchTo(keep&&mode==='album'?'album':'model')
}

function center(q){
 lon=q;spin=false;motion();earth();save()
}

function drag(canvas,init,onmove,end){
 let ref=null
 canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||ref)return
    canvas.setPointerCapture(e.pointerId)
    ref={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,data:init()}
 })
 canvas.addEventListener('pointermove',e=>{
   if(!ref||ref.id!==e.pointerId)return
   let x=e.clientX-ref.x,y=e.clientY-ref.y
   if(!ref.moved&&Math.abs(x)+Math.abs(y)<5)return
   ref.moved=true
   onmove(ref.data,x/canvas.clientWidth,y/canvas.clientWidth)
 })
 function stop(e){
   if(!ref||e.pointerId!==ref.id)return
   let moved=ref.moved;ref=null
   end(moved||e.type!=='pointerup')
 }
 canvas.addEventListener('pointerup',stop)
 canvas.addEventListener('pointercancel',stop)
 canvas.addEventListener('lostpointercapture',stop)
}
drag(cv,()=>[az,pitch],([a,p],x,y)=>{az=wrapped(a-215*x);pitch=clamp(p+100*y,26,77);draw(true)},moved=>{
 if(!moved){switchTo('album');el(idx===0?'later':'back').focus();return}
 draw();save()
})
drag(ball,()=>lon,(a,x,y)=>{if(spin){spin=false;motion()}lon=wrapped(a-88*x);earth()},()=>save())
for(let [j,m] of info.entries()){
 let option=document.createElement('option');option.value=String(j);option.textContent=m[0]+'　'+m[1];picker.appendChild(option)
 let tile=document.createElement('button')
 tile.addEventListener('click',()=>jump(j));el('catalog').appendChild(tile)
}

function catalogView(){
  textAt('units',equal?'每幅图宽约 6.9 公里':'每座机场单独放大')
  Array.from(el('catalog').children).forEach((b,j)=>{
    let m=info[j]
    b.innerHTML=diagram(airports[j],m,false,true,equal)+'<b>'+m[0]+'</b>'+m[1]
    pressed(b,j===idx)
  })
}
el('equal').addEventListener('change',()=>{equal=el('equal').checked;update();save()})
let lastW=0
if(typeof ResizeObserver!=='undefined'){
  new ResizeObserver(()=>{
     let w=root.clientWidth
     if(w===lastW||!w)return
     lastW=w
     if(mode==='globe')earth()
     if(mode==='model')draw()
  }).observe(root)
}
for(let [key,dir] of [['l',-1],['r',1]])bind(key,()=>{az=wrapped(az+dir*30);draw();save()})
for(let [key,dark] of [['night',true],['day',false]])bind(key,()=>{night=dark;update();save()})
bind('open',()=>{switchTo('album');el(idx===0?'later':'back').focus()})
bind('back',()=>{switchTo('model');el('open').focus()})
bind('close',()=>{switchTo('model');el('index').focus()})
bind('index',()=>switchTo(mode==='tiles'?'model':'tiles'))
bind('world',()=>{
 if(mode==='globe'){switchTo('model');return}
 lon=idx===2?-88:[1,5].includes(idx)?20:133
 spin=!prefers;switchTo('globe')
})
bind('prev',()=>jump(idx-1,true));bind('next',()=>jump(idx+1,true))
bind('asia',()=>center(133));bind('eu',()=>center(20));bind('us',()=>center(-88))
bind('roll',()=>{spin=!spin;earth();motion();save()})
picker.addEventListener('change',()=>jump(Number(picker.value),true))

window.addEventListener('pagehide', () => clearInterval(interval))
window.addEventListener('pageshow', event => { if (event.persisted) motion() })
if (window.location.hash === '#earth') {
  restore({ mode: 'globe', spin: true })
  expand(true)
} else {
  restore(loadView())
}
})()
