import { useEffect, useState } from 'react'
import { reduce } from './common'

export type Level = { price: number; size: number }
export type Print = { price: number; size: number; buy: boolean | null; time: number }
export type Candle = { open: number; high: number; low: number; close: number; volume: number }
export type Market = {
  bids: Level[]
  asks: Level[]
  trades: Print[]
  candles: Candle[]
  /** True when the book comes from Kryon's own API rather than the sample below. */
  live: boolean
}

export const ROWS = 10
const TICK = 0.0001
const HOURS = 72
// Only the integrated site shares an origin with the API.
const integrated = import.meta.env.BASE_URL !== '/'

// A small seeded generator keeps the first paint the same on every visit.
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
}
const first = seeded(421)
const sampleSize = (i: number, random: () => number) =>
  Math.round((400 + random() * 4800) * (1 + i / 9))

function sampleCandles(): Candle[] {
  let close = 0.1174
  return Array.from({ length: HOURS }, (_, i) => {
    const open = close
    const drift = Math.sin(i / 8) * 0.0005 - 0.00006
    close = i === HOURS - 1 ? 0.1129 : open + drift + (first() - 0.5) * 0.0011
    const wick = () => first() * 0.0006
    return {
      open,
      close,
      high: Math.max(open, close) + wick(),
      low: Math.min(open, close) - wick(),
      volume: 0.2 + first() * 0.8,
    }
  })
}

/** The fallback book: a tick-based mid price with a size resting at every level. */
const sample = {
  mid: 1129,
  bids: Array.from({ length: ROWS }, (_, i) => sampleSize(i, first)),
  asks: Array.from({ length: ROWS }, (_, i) => sampleSize(i, first)),
  trades: [] as Print[],
}
const sampleBook = () => ({
  bids: sample.bids.map((size, i) => ({ price: (sample.mid - i) * TICK, size })),
  asks: sample.asks.map((size, i) => ({ price: (sample.mid + 1 + i) * TICK, size })),
  trades: sample.trades,
})

function stepSample(reference: number) {
  const target = Math.round(reference / TICK)
  if (sample.mid !== target) sample.mid += Math.sign(target - sample.mid)
  else if (Math.random() < 0.3) sample.mid += Math.random() < 0.5 ? 1 : -1
  for (const side of [sample.bids, sample.asks])
    side.forEach((_, i) => {
      if (Math.random() < 0.16) side[i] = sampleSize(i, Math.random)
    })
  if (Math.random() < 0.75) {
    const buy = Math.random() < 0.5
    const side = buy ? sample.asks : sample.bids
    const size = Math.min(side[0], Math.round(40 + Math.random() * 2400))
    side[0] = side[0] - size < 50 ? sampleSize(0, Math.random) : side[0] - size
    const price = (sample.mid + (buy ? 1 : 0)) * TICK
    sample.trades = [{ price, size, buy, time: Date.now() }, ...sample.trades].slice(0, 30)
  }
}

async function json<T>(url: string): Promise<T | null> {
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(5000) })
    return response.ok ? await response.json() : null
  } catch {
    return null
  }
}

type RawLevel = { price: string; size: string }
const levels = (rows: RawLevel[]) =>
  rows.slice(0, ROWS).map((row) => ({ price: +row.price, size: +row.size }))

async function readBook() {
  if (!integrated) return null
  const [book, trades] = await Promise.all([
    json<{ bids: RawLevel[]; asks: RawLevel[] }>('/api/markets/1/orderbook'),
    json<(RawLevel & { side: 'buy' | 'sell' | null; timestamp: number })[]>(
      '/api/markets/1/trades?limit=30',
    ),
  ])
  // A couple of stray orders would look broken, so wait for a real two-sided book.
  if (!book || book.bids.length < 5 || book.asks.length < 5) return null
  return {
    bids: levels(book.bids),
    asks: levels(book.asks),
    trades: (trades ?? []).map((t) => ({
      price: +t.price,
      size: +t.size,
      buy: t.side && t.side === 'buy',
      time: t.timestamp,
    })),
  }
}

async function readCandles(): Promise<Candle[] | null> {
  const rows = await json<string[][]>(
    `https://api.binance.com/api/v3/klines?symbol=XLMUSDT&interval=1h&limit=${HOURS}`,
  )
  if (!rows || rows.length < HOURS) return null
  return rows.map(([, open, high, low, close, volume]) => ({
    open: +open,
    high: +high,
    low: +low,
    close: +close,
    volume: +volume,
  }))
}

/** Market data for the terminal preview. It only runs while the preview is on screen. */
export function useMarket(active: boolean): Market {
  const [market, setMarket] = useState<Market>(() => ({
    ...sampleBook(),
    candles: sampleCandles(),
    live: false,
  }))
  useEffect(() => {
    if (!active) return
    let stopped = false
    let live = false
    let reference = sample.mid * TICK
    async function pollBook() {
      if (document.hidden) return
      const book = await readBook()
      if (stopped) return
      live = !!book
      if (book) setMarket((m) => ({ ...m, ...book, live: true }))
    }
    async function pollCandles() {
      if (document.hidden) return
      const candles = await readCandles()
      if (stopped || !candles) return
      reference = candles[candles.length - 1].close
      setMarket((m) => ({ ...m, candles }))
    }
    pollBook()
    pollCandles()
    if (reduce.matches)
      return () => {
        stopped = true
      }
    const timers = [
      setInterval(pollBook, 1500),
      setInterval(pollCandles, 10000),
      setInterval(() => {
        if (live || document.hidden) return
        stepSample(reference)
        setMarket((m) => ({ ...m, ...sampleBook(), live: false }))
      }, 900),
    ]
    return () => {
      stopped = true
      timers.forEach(clearInterval)
    }
  }, [active])
  return market
}
