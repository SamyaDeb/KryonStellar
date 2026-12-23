import { useState } from 'react'
import { ChartCandlestick, ChevronDown, Maximize, RefreshCw } from 'lucide-react'
import { Wordmark, links } from './common'
import { ROWS, useMarket, type Candle, type Level, type Print } from './market'

const price = (value: number) => value.toFixed(4)
const amount = (value: number) =>
  value >= 1000 ? Math.round(value).toLocaleString('en-US') : value.toFixed(2)

function withTotals(levels: Level[]) {
  let total = 0
  return levels.slice(0, ROWS).map((level) => {
    const value = level.price * level.size
    total += value
    return { price: level.price, value, total }
  })
}

function Side({ levels, side, max }: { levels: Level[]; side: 'ask' | 'bid'; max: number }) {
  const rows = withTotals(levels)
  if (side === 'ask') rows.reverse()
  return (
    <div className={'t-side ' + side}>
      {rows.map((row) => (
        <div className="t-row" key={price(row.price)}>
          <i style={{ width: (row.total / max) * 100 + '%' }} />
          {/* Remounting on a new size restarts the flash. */}
          <u key={row.value} />
          <b>{price(row.price)}</b>
          <span>{amount(row.value)}</span>
          <span>{amount(row.total)}</span>
        </div>
      ))}
    </div>
  )
}

function Book({ bids, asks }: { bids: Level[]; asks: Level[] }) {
  const max = Math.max(1, withTotals(bids).at(-1)?.total ?? 0, withTotals(asks).at(-1)?.total ?? 0)
  const spread = asks[0].price - bids[0].price
  return (
    <>
      <Side levels={asks} side="ask" max={max} />
      <div className="t-spread">
        <span>{price(spread)}</span>
        <span>Spread</span>
        <span>{((spread / ((asks[0].price + bids[0].price) / 2)) * 100).toFixed(3)}%</span>
      </div>
      <Side levels={bids} side="bid" max={max} />
    </>
  )
}

function Tape({ trades }: { trades: Print[] }) {
  return (
    <div className="t-tape">
      {trades.slice(0, 22).map((trade) => (
        <div className="t-row" key={trade.time + ':' + trade.size}>
          <u />
          <b className={trade.buy === null ? '' : trade.buy ? 'up' : 'down'}>{price(trade.price)}</b>
          <span>{amount(trade.price * trade.size)}</span>
          <span>{new Date(trade.time).toLocaleTimeString('en-GB')}</span>
        </div>
      ))}
    </div>
  )
}

const WIDTH = 640
const PLOT = 578
const TOP = 14
const BOTTOM = 338
const FLOOR = 404
function Candles({ candles }: { candles: Candle[] }) {
  const high = Math.max(...candles.map((c) => c.high))
  const low = Math.min(...candles.map((c) => c.low))
  const heaviest = Math.max(...candles.map((c) => c.volume))
  const y = (value: number) => TOP + ((high - value) / (high - low)) * (BOTTOM - TOP)
  const slot = PLOT / candles.length
  const last = candles[candles.length - 1]
  const tone = (c: Candle) => (c.close >= c.open ? '#26b574' : '#ef5658')
  // Gridlines on round prices, like the chart in the terminal.
  const step = high - low > 0.012 ? 0.002 : 0.001
  const lines: number[] = []
  for (let v = Math.ceil(low / step) * step; v <= high; v += step) lines.push(v)
  return (
    <svg className="t-candles" viewBox={`0 0 ${WIDTH} ${FLOOR + 4}`} preserveAspectRatio="none">
      {lines.map((v) => (
        <g key={v.toFixed(4)}>
          <path d={`M0 ${y(v)}H${PLOT}`} stroke="#ffffff0d" />
          {/* Leave room for the current price tag. */}
          {Math.abs(y(v) - y(last.close)) > 15 && (
            <text x={PLOT + 9} y={y(v) + 3.5}>
              {price(v)}
            </text>
          )}
        </g>
      ))}
      {candles.map((c, i) => {
        const x = i * slot + slot / 2
        const top = y(Math.max(c.open, c.close))
        const bar = (c.volume / heaviest) * 62
        return (
          <g key={i} fill={tone(c)}>
            <rect x={x - slot * 0.36} y={FLOOR - bar} width={slot * 0.72} height={bar} opacity=".4" />
            <rect x={x - 0.5} y={y(c.high)} width="1" height={y(c.low) - y(c.high)} />
            <rect
              x={x - slot * 0.36}
              y={top}
              width={slot * 0.72}
              height={Math.max(1, y(Math.min(c.open, c.close)) - top)}
            />
          </g>
        )
      })}
      <path d={`M0 ${y(last.close)}H${PLOT}`} stroke={tone(last)} strokeDasharray="2 3" />
      <rect x={PLOT + 3} y={y(last.close) - 9} width="55" height="18" rx="3" fill={tone(last)} />
      <text className="now" x={PLOT + 9} y={y(last.close) + 3.5}>
        {price(last.close)}
      </text>
    </svg>
  )
}

/** A preview of the trading terminal. The controls are drawn; the links open the real one. */
export function Terminal({ active }: { active: boolean }) {
  const { bids, asks, trades, candles, live } = useMarket(active)
  const [tab, setTab] = useState<'book' | 'trades'>('book')
  const last = candles[candles.length - 1].close
  const day = candles.slice(-24)
  const change = (last / day[0].open - 1) * 100
  return (
    <figure className="dash terminal" aria-label="Kryon trading terminal preview">
      <div className="t-screen">
        <div className="t-nav">
          <Wordmark alt="Kryon" />
          <a className="on" href={links.trade}>
            Trade
          </a>
          <a href={links.markets}>Markets</a>
          <a href={links.portfolio}>Portfolio</a>
          <span className={live ? 't-feed live' : 't-feed'}>
            {live ? 'Live order book' : 'Sample order book'}
          </span>
          <a className="btn primary" href={links.trade}>
            Open terminal
          </a>
        </div>
        <div className="t-market">
          <strong>
            XLM<span>/</span>USDC
          </strong>
          <em>10X</em>
          <b>${price(last)}</b>
          <dl>
            <div>
              <dt>24h High</dt>
              <dd>${price(Math.max(...day.map((c) => c.high)))}</dd>
            </div>
            <div>
              <dt>24h Low</dt>
              <dd>${price(Math.min(...day.map((c) => c.low)))}</dd>
            </div>
            <div>
              <dt>24h Change</dt>
              <dd className={change < 0 ? 'down' : 'up'}>
                {(change < 0 ? '' : '+') + change.toFixed(2)}%
              </dd>
            </div>
          </dl>
        </div>
        <div className="t-tools" aria-hidden="true">
          <span>5m</span>
          <span>15m</span>
          <span className="on">1h</span>
          <ChartCandlestick />
          <span>Indicators</span>
          <RefreshCw />
          <Maximize />
        </div>
        <div className="t-chart" aria-hidden="true">
          <Candles candles={candles} />
        </div>
        <div className="t-book">
          <div className="t-tabs">
            <button type="button" aria-pressed={tab === 'book'} onClick={() => setTab('book')}>
              Order Book
            </button>
            <button type="button" aria-pressed={tab === 'trades'} onClick={() => setTab('trades')}>
              Trades
            </button>
          </div>
          {/* The figures change every second, so keep them out of the accessibility tree. */}
          <div className="t-levels" aria-hidden="true">
            <div className="t-head">
              <span>Price</span>
              <span>Size (USDC)</span>
              <span>{tab === 'book' ? 'Total' : 'Time'}</span>
            </div>
            {tab === 'book' ? <Book bids={bids} asks={asks} /> : <Tape trades={trades} />}
          </div>
        </div>
        <div className="t-entry" aria-hidden="true">
          <div className="t-sides">
            <span>Long/Buy</span>
            <span>Short/Sell</span>
          </div>
          <div className="t-types">
            <span className="on">Market</span>
            <span>Limit</span>
          </div>
          <p>
            Available to Trade <b>–</b>
          </p>
          <p>
            Position <b>–</b>
          </p>
          <div className="t-size">
            Order Size
            <b>0</b>
            <span>XLM</span>
            <small>$0.00</small>
          </div>
          <p>
            Order Leverage <b>10x</b>
          </p>
          <div className="t-slider" />
          <div className="t-marks">
            <span>1x</span>
            <span>2x</span>
            <span>5x</span>
            <span>10x</span>
          </div>
          <a className="btn primary" href={links.trade} tabIndex={-1}>
            Trade XLM-PERP
          </a>
          <div className="t-summary">
            <p>
              Expected Price <b>${price(last)}</b>
            </p>
            <p>
              Est. Liquidation Price <b>–</b>
            </p>
            <p>
              Order Value <b>$0.00</b>
            </p>
            <p>
              Margin Required <b>$0.00</b>
            </p>
            <p>
              Fees <b>0.035%</b>
            </p>
          </div>
        </div>
        <div className="t-positions" aria-hidden="true">
          <div>
            <span className="on">Positions (0)</span>
            <span>Open Orders (0)</span>
            <span>Trade History</span>
            <span>Order History</span>
            <span>Funding History</span>
            <em>
              Market <b>XLM-PERP</b> <ChevronDown />
            </em>
          </div>
          <p>Connect a wallet to view open positions</p>
        </div>
      </div>
    </figure>
  )
}
