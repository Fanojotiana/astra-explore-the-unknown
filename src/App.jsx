import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import { ExperienceProvider } from './context/Experience.jsx'
import Nav from './components/Nav.jsx'
import Loader from './components/Loader.jsx'
import Settings from './components/Settings.jsx'
import Home from './pages/Home.jsx'

// Every section after the home page is code-split and streamed in on demand.
const SolarSystem = lazy(() => import('./pages/SolarSystem.jsx'))
const DeepSpace = lazy(() => import('./pages/DeepSpace.jsx'))
const CosmicLab = lazy(() => import('./pages/CosmicLab.jsx'))
const CosmicFacts = lazy(() => import('./pages/CosmicFacts.jsx'))
const About = lazy(() => import('./pages/About.jsx'))

export default function App() {
  return (
    <ExperienceProvider>
      <div className="grain">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-star focus:px-4 focus:py-2 focus:text-void"
        >
          Skip to content
        </a>
        <Nav />
        <main id="main" tabIndex={-1} className="outline-none">
          <Suspense fallback={<Loader />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/solar-system" element={<SolarSystem />} />
              <Route path="/deep-space" element={<DeepSpace />} />
              <Route path="/cosmic-lab" element={<CosmicLab />} />
              <Route path="/cosmic-facts" element={<CosmicFacts />} />
              <Route path="/about" element={<About />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </Suspense>
        </main>
        <Settings />
      </div>
    </ExperienceProvider>
  )
}
