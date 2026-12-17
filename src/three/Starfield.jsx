import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32 } from './noise.js'

const STAR_COLORS = ['#D9E4FF', '#FFFFFF', '#9B8CFF', '#BFD0FF', '#FFE6C7']

/**
 * GPU star field.
 *  - flow mode: stars stream towards the camera (speed driven by speedRef → warp jumps)
 *  - shell mode: static twinkling sky sphere around a scene
 */
export default function Starfield({ count = 6000, flow = false, speedRef, radius = 400, size = 1, position, seed = 2 }) {
  const material = useRef()
  const travel = useRef(0)
  const dpr = useThree((s) => s.viewport.dpr)

  const geometry = useMemo(() => {
    const rand = mulberry32(seed)
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const sizes = new Float32Array(count)
    const phase = new Float32Array(count)
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      if (flow) {
        pos[i * 3] = (rand() - 0.5) * 300
        pos[i * 3 + 1] = (rand() - 0.5) * 200
        pos[i * 3 + 2] = rand() * -400 + 50
      } else {
        const u = rand() * 2 - 1
        const th = rand() * Math.PI * 2
        const r = radius * (0.6 + rand() * 0.4)
        const s = Math.sqrt(1 - u * u)
        pos[i * 3] = s * Math.cos(th) * r
        pos[i * 3 + 1] = u * r
        pos[i * 3 + 2] = s * Math.sin(th) * r
      }
      c.set(STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)])
      col.set([c.r, c.g, c.b], i * 3)
      sizes[i] = Math.pow(rand(), 4) * 3.2 + 0.5
      phase[i] = rand() * Math.PI * 2
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aColor', new THREE.BufferAttribute(col, 3))
    g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1))
    g.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    return g
  }, [count, flow, radius, seed])

  const uniforms = useMemo(
    () => ({ uTime: { value: 0 }, uTravel: { value: 0 }, uPR: { value: 1 }, uSize: { value: size }, uStretch: { value: 0 } }),
    [size]
  )

  useFrame((state, delta) => {
    const u = material.current.uniforms
    u.uTime.value = state.clock.elapsedTime
    u.uPR.value = dpr
    if (flow) {
      const speed = speedRef?.current?.speed ?? 1
      travel.current += delta * speed * 4
      u.uTravel.value = travel.current
      u.uStretch.value = Math.min(1, Math.max(0, (speed - 4) / 40))
    }
  })

  return (
    <points geometry={geometry} position={position} frustumCulled={false}>
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        defines={flow ? { FLOW: '' } : {}}
        vertexShader={
          /* glsl */ `
          uniform float uTime; uniform float uTravel; uniform float uPR; uniform float uSize; uniform float uStretch;
          attribute vec3 aColor; attribute float aSize; attribute float aPhase;
          varying vec3 vColor; varying float vAlpha;
          void main(){
            vec3 p = position;
            #ifdef FLOW
              p.z = mod(p.z + uTravel + 350.0, 400.0) - 350.0;
            #endif
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float tw = 0.6 + 0.4 * sin(uTime * (0.6 + aSize * 0.4) + aPhase);
            float dist = -mv.z;
            gl_PointSize = uSize * aSize * uPR * (1.0 + uStretch * 3.0) * clamp(260.0 / dist, 0.6, 6.0);
            vColor = aColor;
            vAlpha = tw;
            #ifdef FLOW
              vAlpha *= smoothstep(-350.0, -250.0, p.z) * smoothstep(0.5, 12.0, dist);
            #endif
          }`
        }
        fragmentShader={
          /* glsl */ `
          varying vec3 vColor; varying float vAlpha;
          void main(){
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            float core = smoothstep(0.5, 0.0, d);
            float a = pow(core, 2.2) * vAlpha;
            if (a < 0.01) discard;
            gl_FragColor = vec4(vColor * (0.8 + core), a);
          }`
        }
      />
    </points>
  )
}
