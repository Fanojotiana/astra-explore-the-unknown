import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Billboard } from '@react-three/drei'
import * as THREE from 'three'
import { GLSL_NOISE } from './noise.js'

const diskVertex = /* glsl */ `
  varying vec2 vPos;
  void main(){ vPos = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`

const diskFragment = /* glsl */ `
  uniform float uTime; uniform float uIn; uniform float uOut; uniform float uAlpha;
  varying vec2 vPos;
  ${GLSL_NOISE}
  void main(){
    float r = length(vPos);
    float t = clamp((r - uIn) / (uOut - uIn), 0.0, 1.0);
    float a = atan(vPos.y, vPos.x);
    float swirl = a + uTime * (0.9 / (r * r * 0.25 + 0.15));
    vec2 q = vec2(cos(swirl), sin(swirl)) * r;
    float streak = fbm(vec3(q * 1.6, r * 3.0));
    float fine = fbm(vec3(q * 5.0, r * 9.0 + 3.0));
    vec3 col = mix(vec3(1.0, 0.96, 0.88), vec3(1.0, 0.58, 0.24), smoothstep(0.0, 0.3, t));
    col = mix(col, vec3(0.5, 0.33, 0.95), smoothstep(0.3, 0.95, t));
    float alpha = smoothstep(0.0, 0.04, t) * (1.0 - smoothstep(0.55, 1.0, t));
    alpha *= 0.25 + streak * 1.1 + fine * 0.35;
    gl_FragColor = vec4(col * (1.9 - t * 1.2), alpha * uAlpha);
  }`

function Disk({ inner, outer, alpha = 1, time, ...props }) {
  const uniforms = useMemo(() => ({ uTime: time, uIn: { value: inner }, uOut: { value: outer }, uAlpha: { value: alpha } }), [time, inner, outer, alpha])
  return (
    <mesh {...props}>
      <ringGeometry args={[inner, outer, 256, 8]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={diskVertex}
        fragmentShader={diskFragment}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}

/** Stylised black hole: event horizon, accretion disk and its gravitationally lensed image. */
export default function BlackHole({ animate = true }) {
  const time = useMemo(() => ({ value: 0 }), [])
  const group = useRef()
  useFrame((state, delta) => {
    if (!animate) return
    time.value += delta
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.2) * 0.04
  })
  return (
    <group ref={group}>
      <mesh renderOrder={2}>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color="#000000" />
      </mesh>
      <Disk inner={1.25} outer={4.6} time={time} rotation={[Math.PI / 2 - 0.16, 0, 0]} />
      {/* Light from the far side of the disk bent over the top & bottom of the shadow */}
      <Billboard>
        <Disk inner={1.06} outer={2.1} alpha={0.55} time={time} />
        <mesh>
          <ringGeometry args={[1.02, 1.07, 128]} />
          <meshBasicMaterial color="#ffe2c0" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
        </mesh>
      </Billboard>
    </group>
  )
}
