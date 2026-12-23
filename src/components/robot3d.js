/* ছোট WebGL রেন্ডারার ও পড়ুয়া রোবটের 3D মডেল। বাইরের কোনো লাইব্রেরি নেই।
   সব ক্যানভাস একটাই WebGL কনটেক্সট ভাগ করে: আঁকা হয় লুকানো ক্যানভাসে, তারপর কপি। */
const { sin, cos, PI, abs, sign, pow, tan } = Math

const mul = (a, b) => {
  const o = new Float32Array(16)
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]
  return o
}
const chain = (...m) => m.reduce(mul)
const T = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1])
const S = (x, y, z) => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1])
const RX = (a) => new Float32Array([1, 0, 0, 0, 0, cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1])
const RY = (a) => new Float32Array([cos(a), 0, -sin(a), 0, 0, 1, 0, 0, sin(a), 0, cos(a), 0, 0, 0, 0, 1])
const RZ = (a) => new Float32Array([cos(a), sin(a), 0, 0, -sin(a), cos(a), 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])

// (u,v) গ্রিড থেকে ত্রিভুজ
function grid(nu, nv, at) {
  const pos = [], nor = [], idx = []
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const [p, n] = at(i / nu, j / nv)
    pos.push(...p); nor.push(...n)
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1
    idx.push(a, b, a + 1, a + 1, b, b + 1)
  }
  return { pos, nor, idx }
}
// e=1 হলে গোল, ছোট হলে গোল কোণের বাক্স
const blob = (rx, ry, rz, e1 = 1, e2 = e1) => grid(40, 26, (u, v) => {
  const a = (u * 2 - 1) * PI, b = (v - 0.5) * PI
  const f = (x, e) => sign(x) * pow(abs(x), e)
  const at = (k1, k2, x, y, z) => [x * f(cos(b), k1) * f(cos(a), k2), y * f(sin(b), k1), z * f(cos(b), k1) * f(sin(a), k2)]
  return [at(e1, e2, rx, ry, rz), at(2 - e1, 2 - e2, 1 / rx, 1 / ry, 1 / rz)]
})
const ring = (R, r, from = 0, to = 2 * PI) => grid(40, 10, (u, v) => {
  const a = from + u * (to - from), b = v * 2 * PI
  return [[(R + r * cos(b)) * cos(a), (R + r * cos(b)) * sin(a), r * sin(b)], [cos(b) * cos(a), cos(b) * sin(a), sin(b)]]
})

const WHITE = [0.93, 0.96, 0.96], TEAL = [0.07, 0.33, 0.29], DARK = [0.05, 0.16, 0.15], GOLD = [0.95, 0.66, 0.13], MINT = [0.5, 0.95, 0.83], RED = [0.78, 0.27, 0.22]

let kit
function setup() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, preserveDrawingBuffer: true })
  if (!gl) return null
  const program = gl.createProgram()
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec3 p,n;uniform mat4 P,M;varying vec3 N,W;void main(){vec4 w=M*vec4(p,1.);W=w.xyz;N=mat3(M)*n;gl_Position=P*w;}'],
    [gl.FRAGMENT_SHADER, 'precision mediump float;uniform vec3 c;uniform float glow;varying vec3 N,W;void main(){vec3 n=normalize(N),v=normalize(vec3(0.,0.,8.)-W),l=normalize(vec3(-.5,.7,.8));float d=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+v)),0.),40.),r=pow(1.-max(dot(n,v),0.),3.);vec3 col=c*(.42+.16*n.y+.62*d)+s*.45+r*vec3(.25,.45,.42);gl_FragColor=vec4(mix(col,c,glow),1.);}']]) {
    const sh = gl.createShader(type)
    gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(program, sh)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.enable(gl.DEPTH_TEST)
  const loc = { p: gl.getAttribLocation(program, 'p'), n: gl.getAttribLocation(program, 'n') }
  for (const k of ['P', 'M', 'c', 'glow']) loc[k] = gl.getUniformLocation(program, k)
  const buffer = (target, data) => { const b = gl.createBuffer(); gl.bindBuffer(target, b); gl.bufferData(target, data, gl.STATIC_DRAW); return b }
  const mesh = ({ pos, nor, idx }) => ({ p: buffer(gl.ARRAY_BUFFER, new Float32Array(pos)), n: buffer(gl.ARRAY_BUFFER, new Float32Array(nor)), i: buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx)), count: idx.length })
  const shapes = {
    body: blob(0.62, 0.62, 0.48, 0.75), badge: blob(0.13, 0.13, 0.07), head: blob(0.95, 0.76, 0.74, 0.62), face: blob(0.72, 0.48, 0.2, 0.55),
    eye: blob(0.09, 0.11, 0.05), rim: ring(0.2, 0.03), bridge: blob(0.09, 0.025, 0.025), mouth: ring(0.16, 0.028, PI * 1.2, PI * 1.8), ear: blob(0.14, 0.25, 0.25, 0.6),
    capBase: blob(0.56, 0.22, 0.52, 0.3, 1), board: blob(0.86, 0.06, 0.86, 0.15), knob: blob(0.09, 0.07, 0.09), cord: blob(0.48, 0.022, 0.022, 0.3), drop: blob(0.022, 0.24, 0.022, 0.3), tuft: blob(0.09, 0.17, 0.09, 0.6, 1),
    arm: blob(0.13, 0.36, 0.13, 0.7, 1), joint: blob(0.17, 0.17, 0.17), hand: blob(0.18, 0.19, 0.16), foot: blob(0.23, 0.15, 0.3, 0.7),
    cover: blob(0.38, 0.31, 0.045, 0.15), page: blob(0.165, 0.27, 0.04, 0.15), spine: blob(0.018, 0.29, 0.03, 0.3), line: blob(0.11, 0.014, 0.014, 0.3),
  }
  return { canvas, gl, loc, mesh: Object.fromEntries(Object.entries(shapes).map(([k, v]) => [k, mesh(v)])) }
}

// t সেকেন্ডে রোবটের সব অংশ: [আকৃতি, রং, অবস্থান, জ্বলে কিনা]
function pose(t, thinking) {
  const bob = sin(t * 2) * 0.035
  const root = chain(T(0, bob, 0), RY(sin(t * 0.8) * 0.28))
  const head = chain(root, T(0, 0.34, 0), RZ(thinking ? sin(t * 5) * 0.12 : sin(t * 1.1) * 0.05), RY(sin(t * 1.3) * 0.12))
  const blink = t % 3.6 > 3.45 ? 0.12 : 1
  const wave = thinking ? 1.5 + sin(t * 9) * 0.3 : 2.35 + sin(t * 7) * 0.38
  const right = chain(root, T(0.66, -0.55, 0), RZ(wave))
  const left = chain(root, T(-0.66, -0.55, 0), RZ(-0.55 - sin(t * (thinking ? 8 : 2)) * 0.14), RX(-0.35 + sin(t * 2) * 0.1))
  const book = chain(left, T(0.08, -0.72, 0.2), RZ(0.55))
  const parts = [
    ['body', WHITE, chain(root, T(0, -0.93, 0))], ['badge', GOLD, chain(root, T(0, -0.82, 0.48))],
    ['head', WHITE, head], ['face', DARK, chain(head, T(0, -0.04, 0.6))],
    ['bridge', GOLD, chain(head, T(0, 0.04, 0.87))], ['mouth', MINT, chain(head, T(0, thinking ? -0.08 : -0.09, 0.82)), 1],
    ['capBase', TEAL, chain(head, T(0, 0.66, 0))], ['board', TEAL, chain(head, T(0, 0.94, 0), RX(0.44), RY(PI / 4))], ['knob', GOLD, chain(head, T(0, 1.04, 0))],
    ['cord', GOLD, chain(head, T(0.48, 1.01, 0.03), RZ(-0.02))],
    ['drop', GOLD, chain(head, T(0.95, 1.0, 0.03), RZ(sin(t * 3) * 0.18), T(0, -0.24, 0))], ['tuft', GOLD, chain(head, T(0.95, 1.0, 0.03), RZ(sin(t * 3) * 0.18), T(0, -0.55, 0))],
  ]
  for (const x of [-1, 1]) {
    parts.push(['eye', MINT, chain(head, T(0.3 * x, 0.04, 0.81), S(1, blink, 1)), 1], ['rim', GOLD, chain(head, T(0.3 * x, 0.04, 0.87))],
      ['ear', GOLD, chain(head, T(0.97 * x, 0, 0))], ['foot', TEAL, chain(root, T(0.3 * x, -1.6, 0.08))])
  }
  for (const arm of [right, left]) parts.push(['joint', TEAL, arm], ['arm', TEAL, chain(arm, T(0, -0.34, 0))], ['hand', WHITE, chain(arm, T(0, -0.72, 0))])
  parts.push(['cover', RED, book], ['spine', RED, chain(book, T(0, 0, 0.07))])
  for (const x of [-1, 1]) {
    parts.push(['page', WHITE, chain(book, T(0.18 * x, 0, 0.035))])
    for (const y of [-0.12, 0, 0.12]) parts.push(['line', TEAL, chain(book, T(0.18 * x, y, 0.08))])
  }
  return parts
}

/* target ক্যানভাসে রোবট আঁকে; WebGL না থাকলে false */
export function drawRobot(target, t, thinking) {
  if (kit === undefined) kit = setup()
  if (!kit || kit.gl.isContextLost()) return false
  const { canvas, gl, loc, mesh } = kit
  const { width: w, height: h } = target
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
  gl.viewport(0, 0, w, h)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  const f = 1 / tan(0.237), near = 1, far = 20
  const persp = new Float32Array([f, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0])
  gl.uniformMatrix4fv(loc.P, false, chain(persp, T(0, 0.02, -8)))
  for (const [name, color, model, glow] of pose(t, thinking)) {
    const m = mesh[name]
    for (const k of ['p', 'n']) { gl.bindBuffer(gl.ARRAY_BUFFER, m[k]); gl.enableVertexAttribArray(loc[k]); gl.vertexAttribPointer(loc[k], 3, gl.FLOAT, false, 0, 0) }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i)
    gl.uniformMatrix4fv(loc.M, false, model)
    gl.uniform3fv(loc.c, color)
    gl.uniform1f(loc.glow, glow ? 1 : 0)
    gl.drawElements(gl.TRIANGLES, m.count, gl.UNSIGNED_SHORT, 0)
  }
  const ctx = target.getContext('2d')
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(canvas, 0, 0)
  return true
}
