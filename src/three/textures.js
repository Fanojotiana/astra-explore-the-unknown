import * as THREE from 'three'
import { createNoise, gradient, hexToRgb } from './noise.js'

/*
 * Procedural texture factory. Every planet surface, ring and nebula cloud is
 * painted in code — the site ships with zero image assets and textures are
 * generated lazily (and cached) the first time a body appears on screen.
 */

const cache = new Map()

function canvasTexture(width, height, paint, { srgb = true } = {}) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  const img = ctx.createImageData(width, height)
  paint(img.data, width, height)
  ctx.putImageData(img, 0, 0)
  const tex = new THREE.CanvasTexture(canvas)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** Equirectangular painter: calls fn(x,y,z,lat) on the unit sphere for seamless results. */
function sphereTexture(width, fn) {
  const height = width / 2
  return canvasTexture(width, height, (data) => {
    for (let j = 0; j < height; j++) {
      const lat = (0.5 - j / height) * Math.PI
      const cl = Math.cos(lat)
      const y = Math.sin(lat)
      for (let i = 0; i < width; i++) {
        const lon = (i / width) * Math.PI * 2
        const x = cl * Math.cos(lon)
        const z = cl * Math.sin(lon)
        const [r, g, b] = fn(x, y, z, lat / (Math.PI / 2))
        const k = (j * width + i) * 4
        data[k] = r
        data[k + 1] = g
        data[k + 2] = b
        data[k + 3] = 255
      }
    }
  })
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const smooth = (e0, e1, x) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)))
  return t * t * (3 - 2 * t)
}

const PAINTERS = {
  // Banded gas giants: latitude bands warped by turbulence.
  gas: ({ palette, seed = 3, turbulence = 0.55, bands = 5, storm }) => {
    const { fbm } = createNoise(seed)
    const stormRgb = storm ? hexToRgb(storm.color) : null
    return (x, y, z, lat) => {
      const warp = fbm(x * 2.2, y * 2.2, z * 2.2, 4)
      const t = lat * bands + warp * turbulence * 3 + fbm(x * 9, y * 30, z * 9, 3) * 0.25
      const band = (Math.sin(t * Math.PI) * 0.5 + 0.5) * 0.85 + fbm(x * 4, y * 14, z * 4, 3) * 0.15
      let c = gradient(palette, band)
      if (stormRgb) {
        const dx = x - storm.x
        const dy = (y - storm.y) * 1.8
        const dz = z - storm.z
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz)
        const s = 1 - smooth(storm.r * 0.5, storm.r, d + (warp - 0.5) * 0.08)
        c = mix(c, stormRgb, s * 0.85)
      }
      return c
    }
  },
  rocky: ({ palette, seed = 7, scale = 3 }) => {
    const { fbm, noise3 } = createNoise(seed)
    return (x, y, z) => {
      const n = fbm(x * scale, y * scale, z * scale, 6)
      const crater = Math.pow(Math.abs(noise3(x * 14, y * 14, z * 14) - 0.5) * 2, 6)
      return gradient(palette, Math.min(1, n * 1.1 - crater * 0.25 + 0.05))
    }
  },
  venus: ({ seed = 11 }) => {
    const { fbm } = createNoise(seed)
    const palette = ['#7d5a2c', '#b98b4e', '#dcb57a', '#f0d9a6', '#fff1cf']
    return (x, y, z) => {
      const w = fbm(x * 1.5, y * 1.5, z * 1.5, 4)
      const n = fbm(x * 2 + w * 2.5, y * 5 + w, z * 2 + w * 2.5, 5)
      return gradient(palette, n)
    }
  },
  earth: ({ seed = 21 }) => {
    const { fbm } = createNoise(seed)
    const clouds = createNoise(seed + 9)
    const deep = hexToRgb('#0b1f4d')
    const shallow = hexToRgb('#1f5aa6')
    const land = ['#3b5f2b', '#6b7a3a', '#9a8456', '#c9b48a']
    const ice = hexToRgb('#eef4ff')
    return (x, y, z, lat) => {
      const n = fbm(x * 1.8, y * 1.8, z * 1.8, 6)
      let c
      if (n > 0.53) c = gradient(land, smooth(0.53, 0.75, n) + Math.abs(lat) * 0.3)
      else c = mix(deep, shallow, smooth(0.35, 0.53, n))
      c = mix(c, ice, smooth(0.78, 0.86, Math.abs(lat) + (n - 0.5) * 0.2))
      const cl = clouds.fbm(x * 3, y * 6, z * 3, 5)
      return mix(c, [255, 255, 255], smooth(0.52, 0.72, cl) * 0.85)
    }
  },
  mars: ({ seed = 31 }) => {
    const { fbm } = createNoise(seed)
    const palette = ['#3f1a10', '#7a2f18', '#a9472a', '#c76a3f', '#df9a6a']
    const ice = hexToRgb('#f6efe8')
    return (x, y, z, lat) => {
      const n = fbm(x * 2.4, y * 2.4, z * 2.4, 6)
      const c = gradient(palette, n * 1.15 - 0.05)
      return mix(c, ice, smooth(0.86, 0.92, Math.abs(lat) + (n - 0.5) * 0.15))
    }
  },
}

export function planetTexture(key, painter, options, width = 512) {
  const id = `${key}:${width}`
  if (!cache.has(id)) cache.set(id, sphereTexture(width, PAINTERS[painter](options)))
  return cache.get(id)
}

/** Radial ring texture (u = radius). */
export function ringTexture(key, palette, seed = 5) {
  const id = `ring:${key}`
  if (cache.has(id)) return cache.get(id)
  const { noise3 } = createNoise(seed)
  const tex = canvasTexture(512, 4, (data, w, h) => {
    for (let i = 0; i < w; i++) {
      const t = i / w
      const fine = noise3(t * 90, 0.5, 0.5) * 0.6 + noise3(t * 300, 1.5, 0.5) * 0.4
      const gap = 1 - smooth(0.6, 0.62, t) * (1 - smooth(0.64, 0.66, t)) // Cassini-like division
      const edge = smooth(0, 0.06, t) * (1 - smooth(0.94, 1, t))
      const a = Math.min(1, (0.35 + fine * 0.75) * gap * edge)
      const [r, g, b] = gradient(palette, t * 0.7 + fine * 0.3)
      for (let j = 0; j < h; j++) {
        const k = (j * w + i) * 4
        data[k] = r
        data[k + 1] = g
        data[k + 2] = b
        data[k + 3] = a * 255
      }
    }
  })
  cache.set(id, tex)
  return tex
}

/** Soft fractal cloud with alpha falloff — the building block of every nebula. */
export function cloudTexture(seed = 1, size = 256) {
  const id = `cloud:${seed}:${size}`
  if (cache.has(id)) return cache.get(id)
  const { fbm } = createNoise(seed)
  const tex = canvasTexture(
    size,
    size,
    (data, w, h) => {
      for (let j = 0; j < h; j++) {
        for (let i = 0; i < w; i++) {
          const u = i / w - 0.5
          const v = j / h - 0.5
          const d = Math.sqrt(u * u + v * v) * 2
          const n = fbm(u * 3.2 + seed, v * 3.2, seed * 0.37, 6)
          const falloff = Math.pow(Math.max(0, 1 - d), 1.6)
          const a = Math.pow(Math.max(0, n - 0.25) * 2.2, 1.3) * falloff
          const k = (j * w + i) * 4
          data[k] = data[k + 1] = data[k + 2] = 255
          data[k + 3] = Math.min(255, a * 255)
        }
      }
    },
    { srgb: false }
  )
  cache.set(id, tex)
  return tex
}

/** Simple radial glow sprite. */
export function glowTexture() {
  if (cache.has('glow')) return cache.get('glow')
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const ctx = canvas.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.15, 'rgba(255,255,255,0.55)')
  g.addColorStop(0.4, 'rgba(255,255,255,0.12)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const tex = new THREE.CanvasTexture(canvas)
  cache.set('glow', tex)
  return tex
}
