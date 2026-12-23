import { ease, tau, type Ctx } from './brush'

// Stable launch angles keep the streaks together when scrolling in reverse.
function makeSparks() {
  let seed = 6713
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const count = 390
  return Array.from({ length: count }, (_, i) => {
    const angle = (tau * (i + random())) / count
    return {
      x: Math.cos(angle),
      y: Math.sin(angle),
      offset: random(),
      speed: 0.67 + random() * 0.79,
      length: 0.23 + random() * 0.46,
      size: 0.008 + random() ** 2 * 0.037,
      color: Math.floor(random() * 4),
    }
  })
}

const sparks = makeSparks()

// Cache four strips of light. The solid core has a separate falloff from the
// halo, so a bright trail stays sharp even on a high density display.
function streak(color: string, hot: boolean) {
  const strip = document.createElement('canvas')
  strip.width = 320
  strip.height = 128
  const c = strip.getContext('2d')!
  const line = c.createLinearGradient(32, 0, 288, 0)
  line.addColorStop(0, color)
  line.addColorStop(0.7, hot ? '#fffaff' : color)
  line.addColorStop(1, hot ? '#ffffff' : color)
  c.shadowColor = color
  c.fillStyle = line
  for (const blur of [44, 28, 13, 5]) {
    c.shadowBlur = blur
    c.fillRect(32, 57, 256, 14)
  }
  if (hot) {
    c.shadowBlur = 0
    c.fillStyle = '#fffaff'
    c.fillRect(32, 61, 256, 6)
  }
  return strip
}
let strips: HTMLCanvasElement[] | undefined

function portals(c: Ctx, p: number, w: number, h: number) {
  const zoom = Math.max(0, (p - 0.67) / 0.15)
  const size = zoom ** 2
  c.globalAlpha = ease(0.67, 0.71, p) * (1 - ease(0.79, 0.85, p))
  c.fillStyle = '#fffaff'
  c.shadowColor = '#ff96ff'
  c.shadowBlur = 0.07 * h
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      c.fillRect(
        size * (x * w * 0.59 - h * 0.12),
        size * (y * h * 0.66 - h * 0.15),
        size * h * 0.24,
        size * h * 0.3,
      )
    }
  }
}

function paint(c: Ctx, p: number, idle: number) {
  if (p < 0.65) return
  strips ??= [
    streak('#32eeff', false),
    streak('#52cfff', true),
    streak('#f2a6e8', false),
    streak('#ffa0ed', true),
  ]
  const { width: w, height: h } = c.canvas
  const dpr = w / c.canvas.clientWidth
  const unit = parseFloat(getComputedStyle(c.canvas).fontSize) * dpr
  const radius = 2.5 * unit
  const reach = Math.hypot(w, h) / 2
  const expansion = ease(0.65, 0.764, p)
  const clock = (p - 0.65) * 3.8 + idle * 0.235
  c.globalCompositeOperation = 'lighter'
  for (const spark of sparks) {
    const t = (spark.offset + clock * spark.speed) % 1
    const distance = (radius * 0.93 + (reach - radius * 0.87) * t ** 1.35) * expansion
    const length = spark.length * radius * (0.56 + 0.68 * t) * expansion
    const thickness = spark.size * radius * (0.72 + 0.41 * t)
    if (
      Math.abs(distance * spark.x) > w / 2 + thickness * 4 ||
      Math.abs(distance * spark.y) > h / 2 + thickness * 4
    )
      continue
    c.globalAlpha = ease(0, 0.15, t) * (1 - ease(0.94, 1, t))
    c.setTransform(spark.x, spark.y, -spark.y, spark.x, w / 2, h / 2)
    c.drawImage(
      strips[spark.color],
      distance - length / 8,
      -thickness * 4.5,
      length * 1.25,
      thickness * 9,
    )
  }
  if (p < 0.85) {
    c.setTransform(1, 0, 0, 1, w / 2, h / 2)
    portals(c, p, w, h)
  }
}

export const fireworks = { paint, start: 0, end: 1, still: 1, idleFrom: 0.65 }
