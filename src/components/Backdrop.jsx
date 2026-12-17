import SpaceCanvas from './SpaceCanvas.jsx'
import Starfield from '../three/Starfield.jsx'
import { NebulaBackdrop } from '../three/Nebula.jsx'
import { useExperience } from '../context/Experience.jsx'

/** Fixed ambient sky for editorial pages. Lite mode swaps it for pure CSS. */
export default function Backdrop({ colorB = '#5545A9' }) {
  const { lite, motion } = useExperience()
  return (
    <div className="pointer-events-none fixed inset-0 -z-0" aria-hidden="true">
      {lite ? (
        <div className="css-stars absolute inset-0" />
      ) : (
        <SpaceCanvas camera={{ position: [0, 0, 5], fov: 60 }} label="">
          <NebulaBackdrop intensity={0.55} colorB={colorB} animate={motion} />
          <Starfield count={3500} flow speedRef={{ current: { speed: motion ? 0.4 : 0 } }} size={0.9} />
        </SpaceCanvas>
      )}
      <div className="absolute inset-0 bg-void/40" />
    </div>
  )
}
