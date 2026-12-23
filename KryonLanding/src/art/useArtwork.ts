import { useEffect, useRef } from 'react'
import { reduce, compact } from '../common'
import type { Ctx } from './brush'

export function pixelScale(el: HTMLCanvasElement) {
  const pixels = el.clientWidth * el.clientHeight
  // Stay within the canvas size budget on very large desktop monitors.
  return Math.min(devicePixelRatio || 1, Math.sqrt(12_000_000 / Math.max(1, pixels)))
}

type Scene = {
  paint: (c: Ctx, time: number, idle: number) => void
  start: number
  end: number
  still: number
  intro?: number
  idleFrom?: number
  fitWidth?: boolean
}

// Intro is clock-driven. Once scrolling starts we sample the illustration at the
// exact scroll position, including on fast seeks and when scrolling backwards.
export function useArtwork(scene: Scene, ready = true) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const progress = useRef(0)
  const refresh = useRef(() => {})
  useEffect(() => {
    if (!ready) return
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const { paint, start, end, still, intro, fitWidth } = scene
    let active = false,
      frame = 0,
      lastTime = -1
    let epoch = performance.now()
    let introCatchup = 0
    let catchupFrom = 0
    let idlePhase = 0
    let idleAtScroll = 0
    let lastFrame = 0
    function render() {
      cancelAnimationFrame(frame)
      if (!active || !el.width || !el.height) return
      const now = performance.now()
      const p = fitWidth && compact.matches ? 0 : progress.current
      let t = start + (end - start) * p
      if (reduce.matches) t = still
      else if (intro !== undefined) {
        if (p > 0) {
          if (lastTime >= intro && lastTime < start && !introCatchup && p < 0.2) {
            introCatchup = now
            catchupFrom = lastTime
          }
          if (introCatchup && p < 0.25) {
            const u = Math.min(1, (now - introCatchup) / 365)
            t = catchupFrom + (t - catchupFrom) * (1 - (1 - u) ** 2)
            if (u < 1) frame = requestAnimationFrame(render)
            else introCatchup = 0
          } else introCatchup = 0
          idlePhase = idleAtScroll * Math.max(0, 1 - p * 7)
          epoch = now - (start - intro) * 1000
        } else {
          introCatchup = 0
          const elapsed = intro + (now - epoch) / 1000
          t = Math.min(start, elapsed)
          idlePhase = Math.max(0, elapsed - start)
          idleAtScroll = idlePhase
          frame = requestAnimationFrame(render)
        }
      }
      // Keep the final sparks moving while the visitor rests at the bottom.
      if (scene.idleFrom !== undefined) {
        if (!reduce.matches && t >= scene.idleFrom) {
          if (lastFrame) idlePhase += Math.min(now - lastFrame, 64) / 1000
          lastFrame = now
          frame = requestAnimationFrame(render)
        } else {
          lastFrame = idlePhase = 0
        }
      }
      if (lastTime === t && (!idlePhase || reduce.matches)) return
      lastTime = t
      const w = el.width,
        h = el.height
      const scale = fitWidth && !compact.matches ? w / 1512 : Math.max(w / 1512, h / 850)
      ctx.resetTransform()
      ctx.clearRect(0, 0, w, h)
      ctx.setTransform(scale, 0, 0, scale, w / 2 - 756 * scale, h / 2 - 425 * scale)
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.save()
      paint(ctx, t, reduce.matches ? 0 : idlePhase)
      ctx.restore()
    }
    function resize() {
      const r = pixelScale(el)
      el.width = Math.round(el.clientWidth * r)
      el.height = Math.round(el.clientHeight * r)
      lastTime = -1
      render()
    }
    refresh.current = render
    const size = new ResizeObserver(resize)
    size.observe(el)
    const observer = new IntersectionObserver(
      ([entry]) => {
        active = entry.isIntersecting
        render()
      },
      { rootMargin: '100px 0px' },
    )
    observer.observe(el)
    window.addEventListener('resize', resize)
    reduce.addEventListener('change', render)
    resize()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      window.removeEventListener('resize', resize)
      reduce.removeEventListener('change', render)
      refresh.current = () => {}
    }
  }, [scene, ready])
  return {
    canvas,
    seek(p: number) {
      if (progress.current === p) return
      progress.current = p
      refresh.current()
    },
  }
}
