import { PlatformMark } from './art/PlatformMark'
import { useArtwork } from './art/useArtwork'
import { traderScene } from './art/trader'
import { useEffect, useState } from 'react'
import {
  Activity,
  Bell,
  BookMarked,
  Calendar,
  ChartNoAxesColumn,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Download,
  History,
  House,
  KeyRound,
  Layers,
  Network,
  Wallet,
} from 'lucide-react'
import { Wordmark, Stars, clamp, compact, links, reduce, useScene } from './common'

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

const menu = [
  [ChartNoAxesColumn, 'Overview'],
  [Wallet, 'Balances'],
  [Activity, 'Markets'],
  [Layers, 'Positions'],
  [BookMarked, 'Open orders'],
  [History, 'Trade history'],
  [ClipboardList, 'Order history'],
  [Download, 'Deposits'],
  [KeyRound, 'Withdrawals'],
  [BookMarked, 'Documentation'],
  [Network, 'Network status'],
] as const
const chartLines = [
  [
    '#5151dd',
    'Available margin',
    'M0 241H42 Q53 241 59 243T79 240L105 235H137Q148 235 151 230L158 225L175 223Q180 223 188 228T211 226L225 215L242 214L250 208Q255 204 266 208L278 211L290 202Q294 198 307 201L325 197Q331 196 344 200L364 205Q382 208 395 200L422 199L436 193L452 199L463 216L476 216L485 205L511 207L544 207',
  ],
  [
    '#b16afb',
    'Balance',
    'M0 216H48L62 220L71 217Q76 217 82 220L107 208H144L155 193L176 187L190 197L211 191L226 170L241 171L251 161H262L278 168L292 150L308 154L325 146H338L367 160Q385 165 395 151L422 147L435 138L451 148L462 175H474L478 163Q484 154 507 162H544',
  ],
  [
    '#46f8b5',
    'Equity',
    'M0 174H39Q44 174 47 180L57 195Q60 199 64 189L69 178Q71 174 78 174T88 169L106 141Q108 137 114 137H162Q167 137 172 128Q177 119 182 128L189 136Q194 138 211 137L221 87Q224 101 230 101H275Q280 101 282 92L292 66Q294 64 300 68L327 80L339 80L353 120L383 122L390 129L401 130L406 145L430 111H480L492 83H507L544 68',
  ],
]
function GrowthChart() {
  return (
    <div className="chart">
      <div className="chart-title">
        Portfolio value in USDC{' '}
        <span>
          Last 7 days <Calendar />
        </span>
      </div>
      <svg viewBox="0 0 600 300" aria-label="Sample equity, balance and available margin over seven days">
        {Array.from({ length: 11 }, (_, i) => (
          <text key={i} x="0" y={15 + i * 25}>
            {110 - i * 2}
          </text>
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i}>
            <path stroke="#ffffff1a" strokeDasharray="3 3" d={'M' + (56 + i * 86) + ' 4v260'} />
            <text x={56 + i * 86} y="289" textAnchor="middle">
              Day {i + 1}
            </text>
          </g>
        ))}
        <path d="M40 268H593" stroke="#ffffff26" />
        <g transform="translate(39 7)" fill="none" strokeWidth="1.6" strokeLinejoin="round">
          {chartLines.map(([color, , d]) => (
            <path
              className="growth"
              key={color}
              stroke={color}
              style={{ color }}
              pathLength="1"
              d={d}
            />
          ))}
        </g>
      </svg>
      <div className="legend">
        {[0, 2, 1].map((i) => (
          <span key={i}>
            <i style={{ backgroundColor: chartLines[i][0] }} />
            {chartLines[i][1]}
          </span>
        ))}
      </div>
    </div>
  )
}
function SessionClock({ running }: { running: boolean }) {
  const [seconds, tick] = useState(0)
  useEffect(() => {
    if (!running || reduce.matches) return
    const timer = setInterval(() => tick((v) => v + 1), 1000)
    return () => clearInterval(timer)
  }, [running])
  return (
    <div className="clock">
      <div>
        <small>Session</small>
        <div>
          {Math.floor(seconds / 3600)} &nbsp;: &nbsp;
          {String(Math.floor(seconds / 60) % 60).padStart(2, '0')} &nbsp;: &nbsp;
          {String(seconds % 60).padStart(2, '0')}
        </div>
        <small>hours　　　 min　　　 sec</small>
      </div>
    </div>
  )
}
export function Dashboard() {
  const [running, setRunning] = useState(false)
  const ref = useScene((_, el) => {
    const y = el.getBoundingClientRect().top / innerHeight
    // Cross-fade with the end of the film, and finish before the heading is read.
    const start = compact.matches ? 0.62 : 0.5
    const opacity = reduce.matches ? 1 : clamp((start - y) / 0.22)
    el.style.opacity = String(opacity)
    setRunning(opacity > 0.27)
  })
  return (
    <section className={running ? 'dashboard visible' : 'dashboard'} ref={ref}>
      <h2>
        Track your trades with <Wordmark alt="Kryon" />
      </h2>
      <p>Monitor open positions, available margin and unrealized PnL in one place.</p>
      <Stars count={9} />
      <div className="dash-space">
        <figure className="dash" aria-label="Kryon portfolio with sample data">
          <div className="sidebar">
            <Wordmark />
            <a className="btn primary" href={links.trade}>
              <Activity />
              Trade XLM-PERP
            </a>
            <span>MENU</span>
            {menu.map(([Icon, name]) => (
              <div key={name}>
                <Icon />
                {name}
              </div>
            ))}
          </div>
          <div className="panel">
            <div className="dash-bar">
              <House />
              <ChevronRight /> Portfolio <ChevronRight />
              <b>Overview</b>
              <span className="primary">
                <Activity />
              </span>
              <Bell />
              <div>
                <img src={import.meta.env.BASE_URL + 'media/avatar.png'} alt="" />
                <div>
                  Trading account<small>Stellar wallet</small>
                </div>
                <ChevronDown />
              </div>
            </div>
            <div className="analysis">
              <span>
                <ChartNoAxesColumn />
              </span>
              <div>
                <small>Sample data</small>
                <div>
                  Portfolio <span>for</span> <em>XLM-PERP</em> <ChevronDown />
                </div>
              </div>
              <a href={links.portfolio} className="btn primary">
                <Wallet /> Open portfolio
              </a>
            </div>
            <div className="metrics">
              <div className="totals">
                Account value
                <hr />
                {[
                  ['Equity', '105.20'],
                  ['Balance', '97.60'],
                  ['Available margin', '94.00'],
                ].map(([label, amount]) => (
                  <div key={label}>
                    {amount} <small>USDC</small>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
              <SessionClock running={running} />
              <GrowthChart />
            </div>
            <div className="goals">
              <span>Open position</span>
              <span>Settlement</span>
              <div>
                XLM-PERP <small>Long</small>
              </div>
              <div>
                Unrealized PnL <small>+7.60 USDC</small>
              </div>
              <div>
                Currency <span>USDC</span>
              </div>
            </div>
          </div>
        </figure>
      </div>
    </section>
  )
}
