import {
  DollarSign,
  Infinity as InfinityIcon,
  Percent,
  Smile,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react'
import { CTA, Glow, Stars, vars } from './common'

const benefits = [
  [
    'Perpetuals',
    'No expiry date',
    'Trade XLM price movements without holding XLM. Your position stays open as long as you maintain enough margin.',
  ],
  [
    'Order book',
    'Best price first',
    'Kryon matches bids and asks off-chain. When two orders offer the same price, the earlier one fills first.',
  ],
  [
    'Collateral',
    'On-chain custody',
    'A Soroban vault holds your USDC. Kryon’s matching engine can pair orders but can’t withdraw your collateral.',
  ],
  [
    'Margin',
    'Up to 10× leverage',
    'A 100 USDC position requires at least 10 USDC in initial margin. Leverage magnifies gains and losses.',
  ],
  [
    'Settlement',
    'Every fill on Stellar',
    'Soroban checks both signatures and updates your position on-chain.',
  ],
]
const routes = [
  'M-140 0H125Q139 0 139 -12V-106M-140 190H65Q81 190 81 175V138Q81 126 96 126H167M251 230V166Q251 151 267 151H425M305 -21V43Q305 59 289 59H232Q213 59 200 46L161 10',
  'M-100 123H118M254 123H473M109 123a77 77 0 1 1 154 0',
  'M0 115H51C87 115 83 151 121 151H250C292 151 280 115 317 115H374M0 170H51C87 170 83 133 121 133H250C292 133 280 170 317 170H374M0 93H102Q116 93 116 78V0M374 94H272Q258 94 258 80V0',
  'M9 0L82 127Q90 143 107 143H270Q287 143 295 127L367 0M9 278L71 161Q81 143 104 143H270Q291 143 301 161L366 278M124 70A78 78 0 0 1 250 70M137 87A57 57 0 0 1 237 87M153 102A38 38 0 0 1 221 102',
  'M0 0H56V30Q76 39 76 61V174Q76 188 56 196V231M374 0H318V30Q298 39 298 61V174Q298 188 318 196V231M76 126H92C110 126 110 141 126 141H248C264 141 264 126 282 126H298M0 104H53Q58 114 76 114M0 155H53Q58 145 76 145M374 104H321Q316 114 298 114M374 155H321Q316 145 298 145',
]
function Diagram({ index }: { index: number }) {
  return (
    <div className={'diagram d' + index} aria-hidden="true">
      <div className="matrix" />
      <svg className="circuit" viewBox="0 0 374 250" fill="none" stroke="#ffffff40" strokeWidth="1.6">
        <path d={routes[index]} />
        <path className="pulse" d={routes[index]} stroke="white" strokeDasharray="20 320" />
      </svg>
      <span className="core">
        {[<InfinityIcon />, <Trophy />, <DollarSign />, '10%', <Zap />][index]}
      </span>
    </div>
  )
}
export function Benefits() {
  return (
    <section className="benefits wrap" id="benefits">
      <div className="intro" data-reveal>
        <div>
          <span className="pill">The protocol</span>
          <h2>
            From signed order
            <br />
            to settlement
          </h2>
        </div>
        <div>
          <p>
            You sign an order once, even if it fills in parts. For each fill, Kryon’s smart
            contracts check your price limit, remaining size and margin before settling the trade.
          </p>
          <CTA />
        </div>
      </div>
      <div className="tiles">
        <Stars count={16} />
        {benefits.map(([tag, title, desc], i) => (
          <article key={title} data-reveal style={vars({ '--delay': (i < 2 ? i : i - 2) * 0.1 + 's' })}>
            <Glow />
            <span className="tile-number">0.{i + 1}</span>
            <Diagram index={i} />
            <div className="tile-label">
              {[<Sparkles />, <Smile />][i] || <Percent />}
              {tag}
            </div>
            <h3>{title}</h3>
            <p>{desc}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
