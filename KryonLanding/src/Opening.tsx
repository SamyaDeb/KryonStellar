import { traderPreview, endingPreview } from './tour'
import { useArtwork } from './art/useArtwork'
import { orbit, copyLift, heroOpacity } from './art/orbit'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight, Menu, X } from 'lucide-react'
import { CTA, Glow, Wordmark, clamp, compact, links, reduce, useScene } from './common'

const nav = [
  ['Trade', links.trade],
  ['Markets', links.markets],
  ['Portfolio', links.portfolio],
  ['Activity', links.activity],
]

function Header() {
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLElement>(null)
  useEffect(() => {
    if (open) menu.current?.querySelector('a')?.focus({ preventScroll: true })
  }, [open])
  return (
    <header
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          setOpen(false)
          toggle.current?.focus({ preventScroll: true })
        }
      }}
    >
      <a className="home" href="#home" aria-label="Kryon home">
        <Wordmark />
      </a>
      <nav ref={menu} id="site-nav" className={open ? 'open' : ''} onClick={() => setOpen(false)}>
        {nav.map(([text, href]) => (
          <a key={href} href={href}>
            {text}
          </a>
        ))}
        <CTA href={links.docs} secondary arrow={false}>
          Docs
        </CTA>
      </nav>
      <CTA />
      <button
        ref={toggle}
        type="button"
        className="menu"
        aria-label="Toggle navigation"
        aria-expanded={open}
        aria-controls="site-nav"
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  )
}

function Loader({ onDone }: { onDone: () => void }) {
  const [percent, setPercent] = useState(0)
  useEffect(() => {
    const start = performance.now()
    let frame: number
    const tick = (t: number) => {
      const p = clamp((t - start - 200) / 2520)
      setPercent(Math.round(100 * (1 - (1 - p) ** 2.22)))
      if (t - start < 3110) frame = requestAnimationFrame(tick)
      else onDone()
    }
    frame = requestAnimationFrame(tick)
    for (const name of ['keydown', 'wheel', 'touchstart', 'scroll'])
      window.addEventListener(name, onDone, { once: true })
    return () => {
      cancelAnimationFrame(frame)
      for (const name of ['keydown', 'wheel', 'touchstart', 'scroll'])
        window.removeEventListener(name, onDone)
    }
  }, [onDone])
  return (
    <button type="button" className="loader" onClick={onDone} aria-label="Skip loading animation">
      <span>
        Loading
        <br />
        Kryon Protocol...
      </span>
      <strong>{percent}%</strong>
      <Wordmark />
      <span className="loading-track">
        <span>Built on Stellar</span>
        <span>Kryon Protocol</span>
        <span>XLM perpetual futures</span>
        <i style={{ transform: 'scaleX(' + percent / 100 + ')' }} />
      </span>
    </button>
  )
}

export function Opening() {
  const [ready, setReady] = useState(
    traderPreview || endingPreview || reduce.matches || !!location.hash || window.scrollY > 0,
  )
  const artwork = useArtwork(orbit, ready)
  const scene = useScene((p, el) => {
    const travel = !reduce.matches && !compact.matches ? p : 0
    const y = (copyLift(orbit.start + (orbit.end - orbit.start) * travel) * el.clientWidth) / 1512
    el.style.setProperty('--lift', -y + 'px')
    el.style.setProperty('--fade', String(heroOpacity(travel)))
    artwork.seek(travel)
  }, 42)
  return (
    <>
      {!ready && <Loader onDone={() => setReady(true)} />}
      <section id="home" className={'hero ' + (ready ? 'started' : '')} ref={scene}>
        <div className="hero-pin">
          <div className="hero-art" aria-hidden="true">
            <canvas ref={artwork.canvas} />
          </div>
          <div className="hero-content" inert={!ready}>
            <Header />
            <div className="hero-inner wrap">
              <div className="hero-title">
                <a href="#benefits" className="program">
                  <span>Stellar Testnet</span>
                  <em>How it works</em>
                  <ArrowRight />
                </a>
                <h1>
                  <span>Trade XLM</span> <span>perpetuals</span> <span>on Stellar</span>
                </h1>
              </div>
              <dl className="stats">
                <div>
                  <dt>XLM</dt>
                  <dd>base asset</dd>
                </div>
                <div>
                  <dt>USDC</dt>
                  <dd>settlement</dd>
                </div>
                <div>
                  <dt>10×</dt>
                  <dd>max leverage</dd>
                </div>
              </dl>
              <div className="hero-text">
                <p>
                  Go long or short on XLM with USDC as margin. Sign orders from your wallet,
                  trade on Kryon’s order book and verify every fill on Stellar.
                </p>
                <div className="hero-actions">
                  <div className="highlight">
                    <Glow />
                    <CTA />
                  </div>
                  <CTA secondary href={links.docs} arrow={false}>
                    Read the docs
                  </CTA>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}
