// Maps: Eine Zeit wächst aus der anderen heraus. Beide Bilder zeigen denselben Ort vom selben Standpunkt.
// Der Wechsel läuft fleckweise von der Mitte nach außen; wo sich etwas ändert, sinkt das Alte ein und das Neue steigt auf.
const VS = 'attribute vec2 p;varying vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}'
const FS = `precision highp float;varying vec2 u;uniform sampler2D a,b,d;uniform float t;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 m=(u-vec2(.5,.48))*vec2(1.,1.25);
  float s=.62*clamp(length(m)/.72,0.,1.)+.38*(.65*n(u*vec2(26.,30.))+.35*n(u*vec2(70.,80.)+9.));
  float q=clamp((.1+t*1.22-s)/.32,0.,1.);
  float w=texture2D(d,u).r*.055,e=q*q*(3.-2.*q);
  vec3 alt=texture2D(a,u+vec2(0.,w*e)).rgb,neu=texture2D(b,u+vec2(0.,w*(1.-e))).rgb;
  gl_FragColor=vec4(mix(alt,neu,smoothstep(.25,.75,q)),1.);
}`

// Wie stark sich die Bilder wo unterscheiden, grob und weich
function unterschied(a, b) {
  const W = 48, H = 32, lies = (i) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, W, H); return x.getImageData(0, 0, W, H) }
  const x = lies(a), y = lies(b)
  for (let i = 0; i < x.data.length; i += 4) {
    const v = Math.min(255, (Math.abs(x.data[i] - y.data[i]) + Math.abs(x.data[i + 1] - y.data[i + 1]) + Math.abs(x.data[i + 2] - y.data[i + 2])) * 2.2)
    x.data[i] = x.data[i + 1] = x.data[i + 2] = v; x.data[i + 3] = 255
  }
  return x
}

export function morpher() {
  const c = document.createElement('canvas'), g = c.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false })
  if (!g) return null
  c.className = 'blende'; c.setAttribute('aria-hidden', 'true')
  const teil = (art, q) => { const s = g.createShader(art); g.shaderSource(s, q); g.compileShader(s); return s }
  const pr = g.createProgram(); g.attachShader(pr, teil(g.VERTEX_SHADER, VS)); g.attachShader(pr, teil(g.FRAGMENT_SHADER, FS)); g.linkProgram(pr)
  if (!g.getProgramParameter(pr, g.LINK_STATUS)) return null
  g.useProgram(pr); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW)
  const ort = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(ort); g.vertexAttribPointer(ort, 2, g.FLOAT, false, 0, 0)
  g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, true)
  const tex = ['a', 'b', 'd'].map((name, i) => {
    const t = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, t)
    for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v)
    g.uniform1i(g.getUniformLocation(pr, name), i); return t
  })
  const zeit = g.getUniformLocation(pr, 't'), zeichne = (t) => { g.uniform1f(zeit, t); g.drawArrays(g.TRIANGLES, 0, 3) }
  const lade = (i, q) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, tex[i]); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, q) }
  // Zeigt den Wechsel über dem alten Bild; danach steht das neue. false = geht hier nicht
  return async (rahmen, alt, neu, dauer, fertig) => {
    if (g.isContextLost()) return false
    try {
      const v = neu.naturalWidth / neu.naturalHeight, breit = Math.min(1440, Math.max(rahmen.clientWidth, rahmen.clientHeight * v) * Math.min(2, devicePixelRatio || 1))
      c.width = Math.round(breit); c.height = Math.round(breit / v); g.viewport(0, 0, c.width, c.height)
      lade(0, alt); lade(1, neu); lade(2, unterschied(alt, neu))
    } catch { return false }
    zeichne(0); rahmen.append(c)
    const los = performance.now()
    await new Promise((r) => { const bild = (j) => { const t = Math.min(1, Math.max(0, (j - los) / dauer)); zeichne(t); t < 1 && !document.hidden ? requestAnimationFrame(bild) : r() }; requestAnimationFrame(bild) })
    fertig(); await neu.decode().catch(() => {}); c.remove()
    return true
  }
}
