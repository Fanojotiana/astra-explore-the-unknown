// Deterministic PRNG + 3D value noise used to paint planet & nebula textures procedurally.

export function mulberry32(seed) {
  let a = seed >>> 0
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function createNoise(seed = 1) {
  const rand = mulberry32(seed)
  const p = new Uint8Array(256)
  for (let i = 0; i < 256; i++) p[i] = i
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[p[i], p[j]] = [p[j], p[i]]
  }
  const values = new Float32Array(256)
  for (let i = 0; i < 256; i++) values[i] = rand()

  const h = (x, y, z) => values[p[(p[(p[x & 255] + y) & 255] + z) & 255]]
  const fade = (t) => t * t * (3 - 2 * t)
  const lerp = (a, b, t) => a + (b - a) * t

  function noise3(x, y, z) {
    const xi = Math.floor(x)
    const yi = Math.floor(y)
    const zi = Math.floor(z)
    const xf = fade(x - xi)
    const yf = fade(y - yi)
    const zf = fade(z - zi)
    const x0 = lerp(h(xi, yi, zi), h(xi + 1, yi, zi), xf)
    const x1 = lerp(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf)
    const x2 = lerp(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf)
    const x3 = lerp(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf)
    return lerp(lerp(x0, x1, yf), lerp(x2, x3, yf), zf)
  }

  function fbm(x, y, z, octaves = 5) {
    let v = 0
    let a = 0.5
    let norm = 0
    for (let i = 0; i < octaves; i++) {
      v += a * noise3(x, y, z)
      norm += a
      x *= 2.03
      y *= 2.03
      z *= 2.03
      a *= 0.5
    }
    return v / norm
  }

  return { noise3, fbm }
}

export const hexToRgb = (hex) => {
  const n = parseInt(hex.replace('#', ''), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

/** Sample a list of hex stops at t ∈ [0,1] (looping optional). */
export function gradient(stops, t) {
  const rgb = stops.map(hexToRgb)
  const x = Math.min(0.9999, Math.max(0, t)) * (rgb.length - 1)
  const i = Math.floor(x)
  const f = x - i
  const a = rgb[i]
  const b = rgb[i + 1] ?? a
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]
}

export const GLSL_NOISE = /* glsl */ `
float hash3(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i+vec3(0,0,0)),hash3(i+vec3(1,0,0)),f.x),
                 mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x),
                 mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){ float v=0.0; float a=0.5; for(int i=0;i<5;i++){ v+=a*vnoise(p); p*=2.02; a*=0.5; } return v; }
`
