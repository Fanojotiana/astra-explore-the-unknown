import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei'
import { useExperience } from '../context/Experience.jsx'

/**
 * Shared WebGL stage: adaptive resolution, automatic fallback to the simplified
 * experience when the frame rate collapses, and a static fallback without WebGL.
 */
export default function SpaceCanvas({ children, camera, gl, onCreated, className = '', label, fallback, frameloop }) {
  const { lite, webgl, autoDowngrade, motion } = useExperience()
  const [ready, setReady] = useState(false)

  if (!webgl) {
    return (
      fallback ?? (
        <div className={`css-stars absolute inset-0 ${className}`} role="img" aria-label={label}>
          <p className="data absolute bottom-24 left-6 max-w-xs text-xs text-muted">
            WebGL is unavailable on this device — showing a static view.
          </p>
        </div>
      )
    )
  }

  return (
    <div
      className={`absolute inset-0 transition-opacity duration-[1500ms] ${ready ? 'opacity-100' : 'opacity-0'} ${className}`}
      role="img"
      aria-label={label}
    >
      <Canvas
        dpr={lite ? [1, 1.25] : [1, 2]}
        camera={camera}
        gl={{ antialias: !lite, powerPreference: 'high-performance', alpha: false, ...gl }}
        frameloop={frameloop ?? (motion ? 'always' : 'demand')}
        onCreated={(state) => {
          state.gl.setClearColor('#070916')
          setReady(true)
          onCreated?.(state)
        }}
      >
        <PerformanceMonitor onDecline={autoDowngrade} flipflops={2} />
        <AdaptiveDpr pixelated={false} />
        <Suspense fallback={null}>{children}</Suspense>
      </Canvas>
    </div>
  )
}
