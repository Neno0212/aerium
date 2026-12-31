'use strict'

// A power-of-two equirectangular texture. The two channels store terrain tone
// and city light intensity. The same texture feeds WebGL and the 2D fallback.
const earthTextures = new WeakMap()

function makeEarthTexture(data) {
  if (earthTextures.has(data)) return earthTextures.get(data)
  const width = 4096
  const height = width / 2
  const q = width / 360
  const pixels = new Uint8Array(width * height * 2)
  let seed = 394
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }

  // Scan each Natural Earth land ring, keeping the antimeridian at the seam.
  for (const ring of data[0]) {
    const pts = ring.map(([x, y]) => [(180 + x / 50) * q, (90 - y / 50) * q])
    const rows = []
    let prev = pts[pts.length - 1]
    for (const next of pts) {
      const [a, b] = prev[1] < next[1] ? [prev, next] : [next, prev]
      for (let y = Math.max(0, Math.ceil(a[1])); y < Math.min(height, b[1]); y++) {
        if (!rows[y]) rows[y] = []
        rows[y].push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]))
      }
      prev = next
    }
    rows.forEach((xs, y) => {
      xs.sort((a, b) => a - b)
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const end = Math.min(width, Math.round(xs[i + 1]))
        for (let x = Math.max(0, Math.round(xs[i])); x < end; x++) {
          pixels[2 * (y * width + x)] = 115
        }
      }
    })
  }

  const stride = 2 * width
  for (let y = 1; y < height - 1; y++) {
    for (let x = 0, k = stride * y; x < width; x++, k += 2) {
      if (!pixels[k]) continue
      const coast = !pixels[k - 2] || !pixels[k + 2] || !pixels[k - stride] || !pixels[k + stride]
      const noise = random() * 10 + 4 * Math.sin(x / 23 + Math.cos(y / 18))
      pixels[k] = (coast ? 193 : 112) + noise
    }
  }

  // Dense cores, smaller satellites and low-intensity spill keep the shorelines
  // legible. These lights are illustrative and do not encode live traffic.
  function light(x, y, intensity, radius) {
    const ix = Math.round(x), iy = Math.round(y)
    if (!pixels[(iy * width + (ix & (width - 1))) * 2]) return
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const at = ((iy + dy) * width + ((ix + dx) & (width - 1))) * 2 + 1
        const gain = intensity / (1 + (dx * dx + dy * dy) * (radius > 3 ? .12 : 2.7))
        pixels[at] = Math.min(255, pixels[at] + (1 - pixels[at] / 255) * gain)
      }
    }
  }
  for (const [lo, la, size] of data[1]) {
    const x = (180 + lo / 10) * q
    const y = (90 - la / 10) * q
    const reach = 3 + size * 2.4
    const stretch = 1 / Math.max(.58, Math.cos(la * Math.PI / 1800))
    light(x, y, size * 10, 9)
    for (let i = 0; i < size * 17; i++) {
      const angle = random() * 2 * Math.PI
      const distance = random() ** 1.65
      const xx = x + Math.cos(angle) * reach * distance * stretch
      const yy = y + Math.sin(angle) * reach * distance
      const intensity = (16 + random() ** 2 * 175) * (1 - distance * .55)
      light(xx, yy, intensity, intensity > 70 ? 2 : 0)
    }
  }
  const texture = { width, height, pixels }
  earthTextures.set(data, texture)
  return texture
}

// One camera for the surface, route traces and the HTML airport signs. The
// radius always extends beyond the four corners, even on portrait screens.
function globeCamera(width, height) {
  const rad = Math.PI / 180
  const tilt = (40 + Math.min(5, Math.max(0, width / height - 1.78) * 4)) * rad
  const sl = Math.sin(tilt), cl = Math.cos(tilt)
  const radius = Math.max(.635 * height, Math.min(.94 * width, 1.57 * height), .54 * Math.hypot(width, height))

  function point(lon, lat, meridian) {
    const a = (lon - meridian) * rad, b = lat * rad
    const east = Math.cos(b) * Math.sin(a)
    const toward = Math.cos(b) * Math.cos(a)
    const north = cl * Math.sin(b) - sl * toward
    return [width / 2 + east * radius, height / 2 - north * radius, sl * Math.sin(b) + cl * toward > 0]
  }
  return { width, height, radius, sl, cl, point }
}


// Cached inverse projection for browsers that do not provide WebGL.
function makeGlobe(data, width, height) {
  const tex = makeEarthTexture(data)
  const cam = globeCamera(width, height)
  const length = width * height
  const row = new Uint32Array(length)
  const col = new Float32Array(length)
  const fog = new Uint8Array(length)
  const result = new Uint8ClampedArray(4 * length)
  for (let y = 0, i = 0; y < height; y++) {
    for (let x = 0; x < width; x++, i++) {
      const u = (x + .5 - width / 2) / cam.radius
      const v = (height / 2 - y - .5) / cam.radius
      const z = Math.sqrt(1 - u * u - v * v)
      const lat = Math.asin(cam.sl * z + cam.cl * v)
      const lon = Math.atan2(u, z * cam.cl - v * cam.sl)
      col[i] = (.5 + lon / (2 * Math.PI)) * tex.width
      row[i] = Math.round((.5 - lat / Math.PI) * tex.height) * tex.width
      const glow = (1 - z) * 44 + 15 * Math.exp(-((u - .32) ** 2 + (v - .42) ** 2) * 6)
      fog[i] = glow + ((Math.imul(i, 2654435761) >>> 29) * .34)
      result[i * 4 + 3] = 255
    }
  }
  function draw(meridian) {
    const offset = ((meridian % 360 + 360) % 360) * tex.width / 360
    const mask = tex.width - 1, texels = tex.pixels
    for (let i = 0, n = 0; i < length; i++, n += 4) {
      const x = col[i] + offset
      const k = x | 0, f = x - k
      const a = (row[i] + (k & mask)) * 2
      const b = (row[i] + ((k + 1) & mask)) * 2
      const land = (texels[a] * (1 - f) + texels[b] * f) / 255
      const light = (texels[a + 1] * (1 - f) + texels[b + 1] * f) / 255
      const rim = fog[i]
      result[n] = 4 + land * 48 + rim * .53 + light * 340
      result[n + 1] = 15 + land * 76 + rim * 1.04 + light * (177 + 74 * light)
      result[n + 2] = 26 + land * 94 + rim * 1.68 + light * (42 + 136 * light)
    }
    return result
  }
  return { draw, point: cam.point }
}


// Use the GPU for continuous motion. The optional surface is independent of
// the input canvas, so a blocked or lost graphics context can fall back safely.
function createEarthSurface(canvas, data) {
  if (!window.WebGLRenderingContext) return null
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false })
  if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096) return null

  function compile(kind, source) {
    const shader = gl.createShader(kind)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader))
    return shader
  }
  const vertex = compile(gl.VERTEX_SHADER, `
    attribute vec2 position;
    varying vec2 uv;
    void main() {
      uv = position;
      gl_Position = vec4(position, 0.0, 1.0);
    }`)
  const fragment = compile(gl.FRAGMENT_SHADER, `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D surface;
    uniform vec4 camera;
    uniform float offset;
    const float PI = 3.141592653589793;
    void main() {
      vec2 p = uv * camera.xy;
      float z = sqrt(max(0.0, 1.0 - dot(p, p)));
      float lat = asin(clamp(camera.z * z + camera.w * p.y, -1.0, 1.0));
      float lon = atan(p.x, z * camera.w - p.y * camera.z);
      vec2 coord = vec2(0.5 + lon / (2.0 * PI) + offset, 0.5 - lat / PI);
      vec2 sampleAt = coord + vec2(0.5 / 4096.0, 0.5 / 2048.0);
      vec2 values = texture2D(surface, sampleAt).ra;
      float land = values.x;
      float light = values.y;
      vec2 dist = p - vec2(0.32, 0.42);
      float rim = (1.0 - z) * 44.0 + 15.0 * exp(-dot(dist, dist) * 6.0);
      float grain = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711, 0.00584))));
      vec3 color = vec3(4.0, 15.0, 26.0) + vec3(48.0, 76.0, 94.0) * land;
      color += (rim + grain * 2.4) * vec3(0.53, 1.04, 1.68);
      color += light * (vec3(340.0, 177.0, 42.0) + light * vec3(0.0, 74.0, 136.0));
      gl_FragColor = vec4(color / 255.0, 1.0);
    }`)
  const program = gl.createProgram()
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  gl.deleteShader(vertex)
  gl.deleteShader(fragment)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, 'position')
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  gl.enableVertexAttribArray(pos)
  const tex = makeEarthTexture(data)
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE_ALPHA, tex.width, tex.height, 0,
    gl.LUMINANCE_ALPHA, gl.UNSIGNED_BYTE, tex.pixels)
  if (gl.getError() !== gl.NO_ERROR) return null
  gl.uniform1i(gl.getUniformLocation(program, 'surface'), 0)
  const offset = gl.getUniformLocation(program, 'offset')
  const camera = gl.getUniformLocation(program, 'camera')

  return (cam, meridian) => {
    const { width, height, radius, sl, cl } = cam
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3200000 / (width * height)))
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
      gl.viewport(0, 0, w, h)
    }
    gl.uniform4f(camera, width / (2 * radius), height / (2 * radius), sl, cl)
    gl.uniform1f(offset, meridian / 360)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}


// Position whole city groups. A pair of airports shares one leader, but each
// airport keeps its own button. Always prefer clear space over a short line.
function placeLabels(points, width, height, insets = {}) {
  const margin = Math.min(40, Math.max(8, width * .024))
  const gap = width < 600 ? 5 : 9
  const used = [], marks = [], lines = []
  const minY = insets.top || 0, maxY = height - (insets.bottom || 0)
  const clip = (v, a, b) => Math.max(a, Math.min(v, b))
  for (const item of points) {
    const { x, y, bw, bh, k } = item
    const west = [1, 6, 7].includes(k)
    const top = minY + bh / 2, bottom = maxY - bh / 2
    const yOptions = [clip(y, top, bottom), top, bottom]
    for (const other of used) {
      const d = (bh + other.bh) / 2 + gap
      yOptions.push(other.cy - d, other.cy + d)
    }
    for (const p of points) {
      yOptions.push(p.y - bh / 2 - 15, p.y + bh / 2 + 15)
    }
    let best = null
    for (const side of [west, !west]) {
      const reach = Math.min(100, Math.max(28, width * .055))
      for (const dx of [reach, 15, reach + bw * .6, reach + bw]) {
        const raw = side ? x - dx - bw : x + dx
        const left = clip(raw, margin, width - margin - bw)
        const tip = left + (side ? bw : 0)
        for (const cy of yOptions) {
          if (cy < top - .1 || cy > bottom + .1) continue
          let cost = Math.abs(y - cy) + Math.abs(dx - reach) * .6 + Math.abs(raw - left) * .28
          if (side !== west) cost += 44
          for (const other of used) {
            if (left < other.left + other.bw + gap - .1 && left + bw + gap - .1 > other.left &&
                Math.abs(cy - other.cy) < (other.bh + bh) / 2 + gap - .1) cost += 10000
          }
          for (const p of points) {
            if (p.x > left - 10 && p.x < left + bw + 10 && Math.abs(cy - p.y) < bh / 2 + 10) cost += 550
          }
          if (side ? tip > x - 8 : tip < x + 8) cost += 80
          if (!best || cost < best.cost) best = { k, left, cy, cost, bw, bh, tip }
        }
      }
    }
    if (!best || best.cost >= 10000) continue
    used.push(best)
    marks.push([k, best.left, best.cy])
    lines.push([x, y, best.tip, best.cy, k])
  }
  return { marks, lines }
}

// Great-circle curves between selected landmarks. They describe the geography
// of the collection and are independent of airline timetables.
function routeTraces(airports) {
  const rad = Math.PI / 180
  function xyz([lon, lat]) {
    return [Math.cos(lat * rad) * Math.cos(lon * rad),
      Math.cos(lat * rad) * Math.sin(lon * rad), Math.sin(lat * rad)]
  }
  return [[0, 3], [0, 1], [3, 6], [6, 5], [3, 7], [4, 2], [2, 1], [1, 5], [5, 7]].map(([a, b]) => {
    const start = xyz(airports[a].center), end = xyz(airports[b].center)
    const angle = Math.acos(start.reduce((sum, v, i) => sum + v * end[i], 0))
    const steps = Math.max(18, Math.ceil(angle * 48))
    const arc = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const [x, y, z] = start.map((v, j) =>
        (v * Math.sin((1 - t) * angle) + end[j] * Math.sin(t * angle)) / Math.sin(angle))
      arc.push([Math.atan2(y, x) / rad, Math.asin(z) / rad])
    }
    return arc
  })
}

function drawOverlay(canvas, cam, lon, traces, lines) {
  const ctx = canvas.getContext('2d')
  const { width, height } = cam
  const dpr = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(4800000 / (width * height)))
  const w = Math.round(width * dpr), h = Math.round(height * dpr)
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)
  let open = false
  function vertex(lng, lat) {
    const [x, y, front] = cam.point(lng, lat, lon)
    if (front) {
      if (open) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    }
    open = front
  }
  ctx.lineWidth = .7
  ctx.strokeStyle = 'rgba(202, 227, 242, .115)'
  ctx.beginPath()
  for (let lat = -30; lat < 90; lat += 15) {
    open = false
    for (let lng = -180; lng <= 180; lng += 2) vertex(lng, lat)
  }
  for (let lng = -180; lng < 180; lng += 15) {
    open = false
    for (let lat = -30; lat <= 90; lat += 2) vertex(lng, lat)
  }
  ctx.stroke()
  ctx.lineWidth = 1
  ctx.strokeStyle = 'rgba(183, 218, 241, .44)'
  ctx.beginPath()
  for (const arc of traces) {
    open = false
    for (const [lng, lat] of arc) vertex(lng, lat)
  }
  ctx.stroke()
  for (const [x, y, tip, center] of lines) {
    const dx = tip - x
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(tip - Math.sign(dx) * Math.min(19, Math.abs(dx) * .33), center)
    ctx.lineTo(tip, center)
    ctx.lineWidth = 1.2
    ctx.strokeStyle = 'rgba(255, 222, 133, .85)'
    ctx.stroke()
    ctx.fillStyle = 'rgba(255, 207, 48, .19)'
    ctx.beginPath()
    ctx.arc(x, y, 11, 0, 2 * Math.PI)
    ctx.fill()
    ctx.fillStyle = '#ffda38'
    ctx.strokeStyle = '#151d21'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.arc(x, y, 5.5, 0, 2 * Math.PI)
    ctx.fill()
    ctx.stroke()
  }
}
