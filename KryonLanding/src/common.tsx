import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { ArrowRight } from 'lucide-react'

// The standalone Vite preview uses the local terminal. The integrated build
// always navigates on the current origin, including on staging deployments.
const app =
  import.meta.env.BASE_URL === '/' ? import.meta.env.VITE_APP_ORIGIN || 'http://127.0.0.1:3000' : ''
export const links = {
  trade: app + '/trade/XLM-PERP',
  markets: app + '/markets',
  portfolio: app + '/portfolio',
  activity: app + '/dashboard',
  docs: app + '/docs',
}
export const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
export const compact = window.matchMedia('(max-width: 850px)')
export const clamp = (v: number) => Math.max(0, Math.min(1, v))
export const vars = (values: Record<string, string | number>) => values as CSSProperties

// A sticky scene's travel distance is its outer height less the pinned viewport.
export function useScene(update: (progress: number, scene: HTMLElement) => void, smoothingMs = 0) {
  const ref = useRef<HTMLElement>(null)
  const latest = useRef(update)
  latest.current = update
  useEffect(() => {
    const section = ref.current!
    let frame = 0
    let position: number | undefined
    let last = 0
    const draw = () => {
      frame = 0
      const { top, height } = section.getBoundingClientRect()
      const travel = Math.max(1, height - section.firstElementChild!.clientHeight)
      const target = clamp(-top / travel)
      const now = performance.now()
      // Ease short wheel steps without intercepting input or delaying link jumps.
      if (
        smoothingMs &&
        !reduce.matches &&
        position !== undefined &&
        Math.abs(target - position) < 0.28 &&
        Math.abs(target - position) > 0.00025
      ) {
        const dt = Math.min(32, Math.max(1, now - last))
        position += (target - position) * (1 - Math.exp(-dt / smoothingMs))
        schedule()
      } else position = target
      last = now
      latest.current(position, section)
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(draw)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(section)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    reduce.addEventListener('change', schedule)
    draw()
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      reduce.removeEventListener('change', schedule)
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [])
  return ref
}

export function useReveals() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries)
          if (isIntersecting) {
            target.classList.add('visible')
            observer.unobserve(target)
          }
      },
      { rootMargin: '0px 0px -6% 0px' },
    )
    document.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [])
}

export function Wordmark({ alt = '' }: { alt?: string }) {
  return <img className="brand" src={import.meta.env.BASE_URL + 'wordmark.svg'} alt={alt} />
}

export function CTA({
  href = links.trade,
  children = 'Launch App',
  secondary = false,
  arrow = true,
}: {
  href?: string
  children?: ReactNode
  secondary?: boolean
  arrow?: boolean
}) {
  return (
    <a href={href} className={'btn ' + (secondary ? 'glass' : 'primary')}>
      {children}
      {arrow && <ArrowRight />}
    </a>
  )
}
export function Glow() {
  return <span className="edge-glow" aria-hidden="true" />
}
export function Stars({ count = 20 }: { count?: number }) {
  return (
    <div className="stars" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 51.75 + Math.sin(7 * i) * 20 + 20) % 100) + '%',
            top: ((i * 23.8 + Math.cos(i * 87) * 10 + 15) % 100) + '%',
            animationDelay: -i * 1.89 + 's',
          }}
        />
      ))}
    </div>
  )
}
