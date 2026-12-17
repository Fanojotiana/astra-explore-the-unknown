import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32 } from './noise.js'

/**
 * Builds a spiral galaxy point cloud. Kept pure so the Cosmic Lab can rebuild it
 * whenever a parameter changes.
 */
export function generateGalaxy({
  count = 50000,
  radius = 5,
  arms = 4,
  spin = 1,
  randomness = 0.35,
  power = 3,
  thickness = 0.35,
  colors = ['#ffd9a8', '#9B8CFF', '#171B40'],
  seed = 1,
}) {
  const rand = mulberry32(seed)
  const pos = new Float32Array(count * 3)
  const col = new Float32Array(count * 3)
  const scale = new Float32Array(count)
  const inside = new THREE.Color(colors[0])
  const mid = new THREE.Color(colors[1])
  const outside = new THREE.Color(colors[2])
  const c = new THREE.Color()
  const sign = () => (rand() < 0.5 ? 1 : -1)

  for (let i = 0; i < count; i++) {
    const r = Math.pow(rand(), 1.5) * radius
    const branch = ((i % arms) / arms) * Math.PI * 2
    const angle = branch + r * spin
    const spread = randomness * (0.25 + r * 0.6)
    const rx = Math.pow(rand(), power) * sign() * spread
    const ry = Math.pow(rand(), power) * sign() * spread * thickness * (1.4 - r / radius)
    const rz = Math.pow(rand(), power) * sign() * spread
    pos[i * 3] = Math.cos(angle) * r + rx
    pos[i * 3 + 1] = ry
    pos[i * 3 + 2] = Math.sin(angle) * r + rz

    const t = r / radius
    if (t < 0.5) c.copy(inside).lerp(mid, t * 2)
    else c.copy(mid).lerp(outside, (t - 0.5) * 2)
    // sprinkle of hot blue-white stars
    if (rand() < 0.03) c.set('#dfe8ff')
    col.set([c.r, c.g, c.b], i * 3)
    scale[i] = rand() < 0.015 ? 2.5 + rand() * 2 : 0.4 + rand() * 0.9
  }
  return { pos, col, scale }
}

export function GalaxyPoints({ data, size = 1, speed = 0.15, brightness = 1, animate = true, ...props }) {
  const mat = useRef()
  const t = useRef(0)
  const dpr = useThree((s) => s.viewport.dpr)

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(data.pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(data.col, 3))
    g.setAttribute('aScale', new THREE.BufferAttribute(data.scale, 1))
    return g
  }, [data])

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uSize: { value: size }, uPR: { value: 1 }, uBright: { value: brightness } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  uniforms.uSize.value = size
  uniforms.uBright.value = brightness

  useFrame((_, delta) => {
    if (animate) t.current += delta * speed
    mat.current.uniforms.uTime.value = t.current
    mat.current.uniforms.uPR.value = dpr
  })

  return (
    <points geometry={geometry} frustumCulled={false} {...props}>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        vertexShader={
          /* glsl */ `
          uniform float uTime; uniform float uSize; uniform float uPR;
          attribute vec3 aColor; attribute float aScale;
          varying vec3 vColor;
          void main(){
            vec3 p = position;
            float d = length(p.xz);
            float ang = atan(p.x, p.z) + uTime / (d * 0.35 + 0.4);
            p.x = sin(ang) * d; p.z = cos(ang) * d;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = uSize * aScale * uPR * (28.0 / -mv.z);
            vColor = aColor;
          }`
        }
        fragmentShader={
          /* glsl */ `
          uniform float uBright;
          varying vec3 vColor;
          void main(){
            float d = length(gl_PointCoord - 0.5);
            float a = pow(1.0 - clamp(d * 2.0, 0.0, 1.0), 2.4);
            if (a < 0.01) discard;
            gl_FragColor = vec4(vColor * uBright, a);
          }`
        }
      />
    </points>
  )
}

/** Gaussian ball of stars (globular / open clusters). */
export function StarCluster({ count = 8000, radius = 3, concentration = 2.2, colors = ['#fff3d6', '#ffd59a', '#cfe0ff'], size = 1, seed = 4, ...props }) {
  const data = useMemo(() => {
    const rand = mulberry32(seed)
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const scale = new Float32Array(count)
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      const u = rand() * 2 - 1
      const th = rand() * Math.PI * 2
      const r = Math.pow(rand(), concentration) * radius
      const s = Math.sqrt(1 - u * u)
      pos.set([s * Math.cos(th) * r, u * r, s * Math.sin(th) * r], i * 3)
      c.set(colors[Math.floor(rand() * colors.length)])
      col.set([c.r, c.g, c.b], i * 3)
      scale[i] = 0.5 + Math.pow(rand(), 6) * 4
    }
    return { pos, col, scale }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, radius, concentration, colors.join(), seed])
  return <GalaxyPoints data={data} size={size} speed={0.02} {...props} />
}
