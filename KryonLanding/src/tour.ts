import { useEffect } from 'react'
import { clamp, compact, reduce } from './common'

const demo = new URLSearchParams(location.search).get('demo')
export const traderPreview = demo === 'trader'
export const endingPreview = demo === 'ending'
const traderStart = 17.8
const endingStart = 32.5

// Optional desktop motion study. All destinations are measured from the rendered
// page so the same tour works on different desktop displays and at browser zoom.
function measure() {
  const box = (selector: string) =>
    document.querySelector<HTMLElement>(selector)!.getBoundingClientRect()
  const top = (selector: string) => box(selector).top + window.scrollY
  const travel = (selector: string) => box(selector).height - box(selector + ' > :first-child').height
  const offset = (px: number) => px * parseFloat(getComputedStyle(document.documentElement).fontSize)
  const centered = (selector: string) => top(selector) + (box(selector).height - innerHeight) / 2
  const benefits = top('.benefits')
  const film = top('.film'),
    play = travel('.film')
  const dashboard = top('.dashboard')
  const platforms = centered('.platforms')
  const reviews = top('#reviews')
  const finale = travel('#reviews')
  // [walkthrough seconds, scroll position, interpolate linearly]
  const times: [number, number, boolean?][] = [
    [0, 0],
    [9, 0],
    [13.21, travel('.hero'), true],
    [14.8, benefits],
    [15.05, benefits],
    [16.4, top('.tiles') + offset(505)],
    [16.7, top('.tiles') + offset(505)],
    [traderStart, film],
    [23.22, film + play, true],
    [23.52, dashboard - innerHeight * 0.36],
    [24.45, dashboard - offset(39)],
    [25.65, dashboard - offset(7)],
    [26.6, dashboard + offset(68)],
    [27.9, dashboard + offset(170)],
    [28.15, dashboard + offset(170)],
    [29.7, platforms - offset(56)],
    [31.9, platforms - offset(56)],
    [endingStart, reviews],
    [endingStart + 10, reviews + finale, true],
  ]
  return times
}

export function useTour() {
  useEffect(() => {
    if (demo === null || location.hash) return
    const startAt = endingPreview ? endingStart : traderPreview ? traderStart : 0
    const target = endingPreview ? '#reviews' : traderPreview ? '.film' : '#home'
    document.querySelector(target)!.scrollIntoView({ behavior: 'instant' })
    if (reduce.matches || (compact.matches && !endingPreview)) return
    const control = new AbortController()
    const { signal } = control
    const start = performance.now() - startAt * 1000
    let frame = 0
    let stops = measure()
    function stop() {
      cancelAnimationFrame(frame)
      control.abort()
      document.body.removeAttribute('data-tour')
    }
    function tick(now: number) {
      const seconds = Math.max(0, now - start) / 1000
      const index = stops.findIndex(([until]) => seconds < until)
      if (index < 1) {
        window.scrollTo({ top: stops.at(-1)![1], behavior: 'instant' })
        stop()
        return
      }
      const [end, y, linear] = stops[index]
      const [begin, x] = stops[index - 1]
      const p = clamp((seconds - begin) / (end - begin))
      const target = x + (y - x) * (linear ? p : p * p * (3 - 2 * p))
      if (Math.abs(scrollY - target) > 0.5) window.scrollTo({ top: target, behavior: 'instant' })
      if (seconds >= 14.3 && seconds <= 16.8)
        document.body.dataset.tour = seconds < 15.78 ? 'first' : 'third'
      else if (seconds > 29.4 && seconds < 32.1)
        document.body.dataset.tour = seconds < 30.4 ? 'platform' : 'platform-next'
      else document.body.removeAttribute('data-tour')
      frame = requestAnimationFrame(tick)
    }
    for (const event of ['pointerdown', 'wheel', 'touchstart', 'keydown', 'hashchange'])
      window.addEventListener(event, stop, { signal, passive: true })
    window.addEventListener(
      'resize',
      () => {
        if (compact.matches && !endingPreview) stop()
        else stops = measure()
      },
      { signal },
    )
    reduce.addEventListener('change', stop, { signal })
    document.fonts.ready.then(() => {
      if (!signal.aborted) stops = measure()
    })
    frame = requestAnimationFrame(tick)
    return stop
  }, [])
}
