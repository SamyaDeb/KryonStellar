import { PlatformMark } from './art/PlatformMark'
import { useArtwork } from './art/useArtwork'
import { traderScene } from './art/trader'
import { useState } from 'react'
import { Terminal } from './Terminal'
import { Wordmark, Stars, clamp, compact, reduce, useScene } from './common'

export function TraderFilm() {
  const artwork = useArtwork(traderScene)
  const ref = useScene((p, el) => {
    artwork.seek(p)
    el.style.opacity = String(reduce.matches ? 1 : 1 - clamp((p - 0.9) / 0.07))
  }, 38)
  return (
    <section className="film" ref={ref} aria-label="Trader surrounded by an orbit of light">
      <div className="pin">
        <canvas aria-hidden="true" ref={artwork.canvas} />
      </div>
    </section>
  )
}

const platforms = [
  ['Stellar', 181, 'stellar.org'],
  ['USDC', 122, 'www.circle.com/usdc'],
  ['Varial', 162, 'varialwallet.com'],
  ['Reflector', 178, 'reflector.network'],
  ['Soroban', 176, 'developers.stellar.org/docs/build/smart-contracts'],
  ['TradingView', 192, 'www.tradingview.com'],
] as const
export function Platforms() {
  return (
    <section id="platforms" className="platforms wrap" data-reveal>
      <div>
        <span className="pill">Ecosystem</span>
        <h2>
          Built on
          <br /> Stellar
        </h2>
        <p>
          Chart XLM with TradingView and sign orders in Varial (formerly Freighter). Kryon
          cross-checks prices with Reflector and settles trades in USDC through Soroban.
        </p>
      </div>
      <div className="logos">
        <svg viewBox="0 0 660 580" fill="none" aria-hidden="true">
          <path
            d="M0 464H220V348H330V232H440V116H550V0"
            stroke="url(#light-route)"
            strokeWidth="1.5"
            strokeDasharray="190 900"
          />
          <defs>
            <linearGradient id="light-route">
              <stop stopColor="#515af1" />
              <stop offset="1" stopColor="#adb2ff" />
            </linearGradient>
          </defs>
        </svg>
        {platforms.map(([name, width, url], i) => (
          <a
            href={'https://' + url}
            key={name}
            target="_blank"
            rel="noreferrer"
            style={{ transitionDelay: i * 0.06 + 's' }}
          >
            <PlatformMark name={name} width={width} />
          </a>
        ))}
      </div>
    </section>
  )
}

export function Dashboard() {
  const [running, setRunning] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const ref = useScene((_, el) => {
    const { top, bottom } = el.getBoundingClientRect()
    // Cross-fade with the end of the film, and finish before the heading is read.
    const start = compact.matches ? 0.62 : 0.5
    const opacity = reduce.matches ? 1 : clamp((start - top / innerHeight) / 0.22)
    el.style.opacity = String(opacity)
    setRunning(opacity > 0.27)
    setOnScreen(opacity > 0.27 && top < innerHeight && bottom > 0)
  })
  return (
    <section className={running ? 'dashboard visible' : 'dashboard'} ref={ref}>
      <h2>
        Track your trades with <Wordmark alt="Kryon" />
      </h2>
      <p>Watch the order book, place orders and follow your positions in one terminal.</p>
      <Stars count={9} />
      <div className="dash-space">
        <Terminal active={onScreen} />
      </div>
    </section>
  )
}
