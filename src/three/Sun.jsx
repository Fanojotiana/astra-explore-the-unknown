import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { GLSL_NOISE } from './noise.js'
import { glowTexture } from './textures.js'

const SUN_COLORS = ['#ff7a18', '#ffd27a', '#fff6e0']

/** Animated plasma star (sun, red supergiant…) with a layered corona. */
export default function Sun({
  radius = 2,
  colors = SUN_COLORS,
  corona = '#ffb36b',
  coronaScale = 5,
  light = true,
  animate = true,
  ...props
}) {
  const mat = useRef()
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uA: { value: new THREE.Color(colors[0]) },
      uB: { value: new THREE.Color(colors[1]) },
      uC: { value: new THREE.Color(colors[2]) },
    }),
    [colors.join()]
  )
  const glow = useMemo(() => glowTexture(), [])

  useFrame((_, delta) => {
    if (animate) mat.current.uniforms.uTime.value += delta
  })

  return (
    <group {...props}>
      <mesh>
        <sphereGeometry args={[radius, 96, 96]} />
        <shaderMaterial
          ref={mat}
          uniforms={uniforms}
          vertexShader={
            /* glsl */ `
            varying vec3 vP; varying vec3 vN; varying vec3 vV;
            void main(){
              vP = position;
              vec4 mv = modelViewMatrix * vec4(position, 1.0);
              vN = normalize(normalMatrix * normal);
              vV = normalize(-mv.xyz);
              gl_Position = projectionMatrix * mv;
            }`
          }
          fragmentShader={
            /* glsl */ `
            uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC;
            varying vec3 vP; varying vec3 vN; varying vec3 vV;
            ${GLSL_NOISE}
            void main(){
              vec3 p = normalize(vP) * 3.0;
              float n1 = fbm(p + vec3(uTime * 0.05, uTime * 0.03, 0.0));
              float n2 = fbm(p * 2.2 + n1 * 1.8 - vec3(0.0, uTime * 0.06, uTime * 0.04));
              float n = n2;
              vec3 col = mix(uA, uB, smoothstep(0.3, 0.6, n));
              col = mix(col, uC, smoothstep(0.62, 0.8, n));
              float limb = pow(max(dot(vN, vV), 0.0), 0.45);
              col *= 0.55 + limb * 0.75;
              gl_FragColor = vec4(col * 1.25, 1.0);
            }`
          }
        />
      </mesh>
      <sprite scale={radius * coronaScale}>
        <spriteMaterial map={glow} color={corona} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.9} />
      </sprite>
      <sprite scale={radius * coronaScale * 2.6}>
        <spriteMaterial map={glow} color={corona} transparent blending={THREE.AdditiveBlending} depthWrite={false} opacity={0.25} />
      </sprite>
      {light && <pointLight intensity={2.2} distance={0} decay={0} color="#fff3e0" />}
    </group>
  )
}
