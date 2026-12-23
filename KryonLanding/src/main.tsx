import { useTour } from './tour'
import { useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { useReveals } from './common'
import { Opening } from './Opening'
import { Benefits } from './Program'
import { TraderFilm, Dashboard, Platforms } from './Platform'
import { Footer } from './Footer'
import './base.css'
import './opening.css'
import './footer.css'
import './program.css'
import './platform.css'
import './terminal.css'
import './responsive.css'

function App() {
  // React can mount the sections after the browser has resolved the initial fragment.
  useLayoutEffect(() => {
    if (location.hash && !window.scrollY) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' })
    }
  }, [])
  useReveals()
  useTour()
  return (
    <>
      <main>
        <Opening />
        <Benefits />
        <TraderFilm />
        <Dashboard />
        <Platforms />
      </main>
      <Footer />
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
