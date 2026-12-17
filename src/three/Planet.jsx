import { forwardRef, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { planetTexture, ringTexture } from './textures.js'

/** Fresnel atmosphere: an inner rim on the surface + an outer back-face halo. */
export function Atmosphere({ radius, color = '#9B8CFF', intensity = 1, halo = 1.18 }) {
  const uniforms = useMemo(
    () => ({ uColor: { value: new THREE.Color(color) }, uIntensity: { value: intensity } }),
    [color, intensity]
  )
  const vertex = /* glsl */ `
    varying vec3 vN; varying vec3 vV;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      vN = normalize(normalMatrix * normal);
      vV = normalize(-mv.xyz);
      gl_Position = projectionMatrix * mv;
    }`
  return (
    <group>
      <mesh scale={1.006}>
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          vertexShader={vertex}
          fragmentShader={
            /* glsl */ `
            uniform vec3 uColor; uniform float uIntensity;
            varying vec3 vN; varying vec3 vV;
            void main(){
              float f = pow(1.0 - max(dot(vN, vV), 0.0), 3.5);
              gl_FragColor = vec4(uColor, f * uIntensity);
            }`
          }
        />
      </mesh>
      <mesh scale={halo}>
        <sphereGeometry args={[radius, 64, 64]} />
        <shaderMaterial
          uniforms={uniforms}
          transparent
          depthWrite={false}
          side={THREE.BackSide}
          blending={THREE.AdditiveBlending}
          vertexShader={vertex}
          fragmentShader={
            /* glsl */ `
            uniform vec3 uColor; uniform float uIntensity;
            varying vec3 vN; varying vec3 vV;
            void main(){
              float d = clamp(-dot(vN, vV), 0.0, 1.0);
              float g = pow(d, 2.6) * 1.6;
              gl_FragColor = vec4(uColor, g * uIntensity * 0.9);
            }`
          }
        />
      </mesh>
    </group>
  )
}

export function Rings({ inner, outer, palette, tilt = 0.45, opacity = 0.9, id = 'ring' }) {
  const geometry = useMemo(() => {
    const g = new THREE.RingGeometry(inner, outer, 160, 1)
    const pos = g.attributes.position
    const uv = g.attributes.uv
    const v = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      uv.setXY(i, (v.length() - inner) / (outer - inner), 0.5)
    }
    return g
  }, [inner, outer])
  const map = useMemo(() => ringTexture(id, palette), [id, palette])
  return (
    <mesh geometry={geometry} rotation={[Math.PI / 2 - tilt, 0, 0]}>
      <meshStandardMaterial map={map} transparent opacity={opacity} side={THREE.DoubleSide} depthWrite={false} roughness={1} />
    </mesh>
  )
}

/**
 * Generic planet: procedural surface, atmosphere and optional rings.
 * `spin` is radians per second; animation pauses when `animate` is false.
 */
const Planet = forwardRef(function Planet(
  { id, painter, options, radius = 1, textureSize = 512, atmosphere, rings, spin = 0.1, axialTilt = 0, animate = true, segments = 64, children, ...props },
  ref
) {
  const body = useRef()
  const map = useMemo(() => planetTexture(id, painter, options, textureSize), [id, painter, options, textureSize])

  useFrame((_, delta) => {
    if (animate && body.current) body.current.rotation.y += delta * spin
  })

  return (
    <group ref={ref} {...props}>
      <group rotation={[0, 0, axialTilt]}>
        <mesh ref={body}>
          <sphereGeometry args={[radius, segments, segments]} />
          <meshStandardMaterial map={map} roughness={0.92} metalness={0} />
        </mesh>
        {atmosphere && <Atmosphere radius={radius} {...atmosphere} />}
        {rings && <Rings {...rings} />}
      </group>
      {children}
    </group>
  )
})

export default Planet
