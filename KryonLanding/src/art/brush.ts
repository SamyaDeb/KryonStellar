import { clamp } from '../common'

export type Ctx = CanvasRenderingContext2D
export type Paint = string | CanvasGradient
export type Point = [number, number]
export const tau = 2 * Math.PI
export const mix = (x: number, y: number, p: number) => x + (y - x) * p
export function ease(start: number, end: number, t: number) {
  const u = clamp((t - start) / (end - start))
  return u * u * (3 - 2 * u)
}

// Monotonic interpolation through measured keyframes, with zero velocity at a turn.
export function track(t: number, ...keys: number[]) {
  if (t <= keys[0]) return keys[1]
  const slope = (i: number) => (keys[i + 3] - keys[i + 1]) / (keys[i + 2] - keys[i])
  function velocity(i: number) {
    if (!i || i === keys.length - 2) return 0
    const a = slope(i - 2),
      b = slope(i)
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  for (let i = 0; i < keys.length - 2; i += 2) {
    if (t > keys[i + 2]) continue
    const d = keys[i + 2] - keys[i],
      u = (t - keys[i]) / d
    return (
      mix(keys[i + 1], keys[i + 3], u * u * (3 - 2 * u)) +
      u * (1 - u) * d * ((1 - u) * velocity(i) - u * velocity(i + 2))
    )
  }
  return keys[keys.length - 1]
}

function stops(g: CanvasGradient, colors: string[]) {
  colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c))
  return g
}
export function linear(c: Ctx, x: number, y: number, xx: number, yy: number, ...colors: string[]) {
  return stops(c.createLinearGradient(x, y, xx, yy), colors)
}
export function radial(c: Ctx, x: number, y: number, r: number, ...colors: string[]) {
  return stops(c.createRadialGradient(x, y, 0, x, y, r), colors)
}
export function ellipse(x: number, y: number, r: number, h = r) {
  const p = new Path2D()
  p.ellipse(x, y, r, h, 0, 0, tau)
  return p
}
export function fill(c: Ctx, path: Path2D | string, color: Paint) {
  c.fillStyle = color
  c.fill(typeof path === 'string' ? new Path2D(path) : path)
}
export function stroke(c: Ctx, path: Path2D | string, color: Paint, width: number) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(typeof path === 'string' ? new Path2D(path) : path)
}
export function glow(c: Ctx, x: number, y: number, r: number, color: string, h = r) {
  c.save()
  c.translate(x, y)
  c.scale(r, h)
  const value = parseInt(color.slice(7) || 'ff', 16)
  const tint = (a: number) =>
    color.slice(0, 7) +
    Math.round(value * a)
      .toString(16)
      .padStart(2, '0')
  c.fillStyle = radial(c, 0, 0, 1, color, tint(0.68), tint(0.3), tint(0.074), tint(0))
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}

// Use a separate narrow core so highlights stay defined at every zoom level.
export function light(c: Ctx, path: Path2D, width: number, paint: Paint, aura: Paint = paint) {
  const alpha = c.globalAlpha
  for (const [factor, brightness] of [
    [6, 0.045],
    [3, 0.09],
    [1.65, 0.2],
  ]) {
    c.globalAlpha = alpha * brightness
    stroke(c, path, aura, width * factor)
  }
  c.globalAlpha = alpha
  stroke(c, path, paint, width)
}

export function trail(
  c: Ctx,
  point: (t: number) => Point,
  from: number,
  to: number,
  width: number,
  color = '#ffffff',
  steps = 38,
) {
  if (from >= to) return
  const shape = new Path2D()
  const start = point(from),
    end = point(to)
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const p = point(mix(from, to, u)),
      q = point(mix(from, to, u) + 0.0001)
    const a = Math.atan2(q[1] - p[1], q[0] - p[0])
    const r = width * (0.035 + 0.465 * u)
    shape.lineTo(p[0] - Math.sin(a) * r, p[1] + Math.cos(a) * r)
  }

  for (let i = steps; i >= 0; i--) {
    const u = i / steps
    const p = point(mix(from, to, u)),
      q = point(mix(from, to, u) + 0.0001)
    const a = Math.atan2(q[1] - p[1], q[0] - p[0])
    const r = width * (0.035 + 0.465 * u)
    shape.lineTo(p[0] + Math.sin(a) * r, p[1] - Math.cos(a) * r)
  }
  shape.closePath()
  const tint = linear(c, ...start, ...end, color + '00', color + 'b0', color)
  fill(c, shape, tint)
  fill(c, ellipse(...end, width / 2), color)
  glow(c, ...end, width * 5, color + '40')
}
