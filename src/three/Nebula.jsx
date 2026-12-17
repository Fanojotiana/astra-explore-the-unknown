import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mulberry32, GLSL_NOISE } from './noise.js'
import { cloudTexture } from './textures.js'

/** Volumetric-looking nebula built from layered, slowly rotating additive cloud sprites. */
export function NebulaClouds({ count = 24, spread = [6, 2, 6], scale = [3, 7], colors = ['#9B8CFF', '#5545A9', '#ff7ab6'], opacity = 0.35, seed = 1, animate = true, ...props }) {
  const group = useRef()
  const textures = useMemo(() => [cloudTexture(1), cloudTexture(2), cloudTexture(3)], [])
  const sprites = useMemo(() => {
    const rand = mulberry32(seed)
    return Array.from({ length: count }, () => ({
      position: [(rand() - 0.5) * spread[0], (rand() - 0.5) * spread[1], (rand() - 0.5) * spread[2]],
      scale: scale[0] + rand() * (scale[1] - scale[0]),
      color: colors[Math.floor(rand() * colors.length)],
      tex: Math.floor(rand() * 3),
      rot: rand() * Math.PI * 2,
      speed: (rand() - 0.5) * 0.06,
      alpha: 0.5 + rand() * 0.5,
    }))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify([count, spread, scale, colors, seed])])

  useFrame((_, delta) => {
    if (!animate || !group.current) return
    group.current.children.forEach((s, i) => {
      s.material.rotation += delta * sprites[i].speed
    })
  })

  return (
    <group ref={group} {...props}>
      {sprites.map((s, i) => (
        <sprite key={i} position={s.position} scale={s.scale}>
          <spriteMaterial
            map={textures[s.tex]}
            color={s.color}
            rotation={s.rot}
            transparent
            opacity={opacity * s.alpha}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
      ))}
    </group>
  )
}

/** Full-screen painterly nebula behind everything (cheap: one quad, fbm in the shader). */
export function NebulaBackdrop({ colorA = '#171B40', colorB = '#5545A9', colorC = '#9B8CFF', intensity = 1, animate = true }) {
  const mat = useRef()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uA: { value: new THREE.Color(colorA) },
      uB: { value: new THREE.Color(colorB) },
      uC: { value: new THREE.Color(colorC) },
      uI: { value: intensity },
      uMouse: { value: new THREE.Vector2() },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  uniforms.uI.value = intensity
  useFrame((state, delta) => {
    if (animate) mat.current.uniforms.uTime.value += delta
    mat.current.uniforms.uMouse.value.lerp(state.pointer, 0.03)
  })
  return (
    <mesh renderOrder={-10} frustumCulled={false}>
      <planeGeometry args={[2, 2]} />
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        depthWrite={false}
        depthTest={false}
        vertexShader={`varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`}
        fragmentShader={
          /* glsl */ `
          uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uI; uniform vec2 uMouse;
          varying vec2 vUv;
          ${GLSL_NOISE}
          void main(){
            vec2 uv = vUv + uMouse * 0.015;
            vec3 p = vec3(uv * vec2(2.4, 1.4), uTime * 0.015);
            float w = fbm(p * 1.3);
            float n = fbm(p * 2.0 + w * 1.6 + vec3(uTime * 0.01, 0.0, 0.0));
            float band = smoothstep(0.35, 0.0, abs(uv.y - 0.45 - (uv.x - 0.5) * 0.55 + (w - 0.5) * 0.4));
            vec3 col = vec3(0.027, 0.035, 0.086);
            col = mix(col, uA, smoothstep(0.35, 0.65, n) * 0.9);
            col = mix(col, uB, smoothstep(0.5, 0.78, n) * band * 0.75);
            col += uC * pow(smoothstep(0.62, 0.9, n), 2.0) * band * 0.35;
            float vig = smoothstep(1.15, 0.25, length(vUv - 0.5) * 1.6);
            gl_FragColor = vec4(mix(vec3(0.027, 0.035, 0.086), col, uI * vig), 1.0);
          }`
        }
      />
    </mesh>
  )
}
