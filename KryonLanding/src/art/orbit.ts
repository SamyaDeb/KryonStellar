import { clamp } from '../common'
import {
  ease,
  ellipse,
  fill,
  glow,
  linear,
  mix,
  radial,
  stroke,
  track,
  trail,
  type Ctx,
  type Point,
} from './brush'
import { addGrain } from './grain'
import { drawHand } from './phone'

// All coordinates are in the designer's 1512 × 850 frame.
export function copyLift(t: number) {
  return track(
    t,
    9,
    0,
    9.2,
    11,
    9.48,
    111,
    9.74,
    265,
    10.09,
    451,
    10.67,
    621,
    11.2,
    689,
    11.8,
    732,
    12.45,
    920,
  )
}
function grid(c: Ctx, t: number, idle: number) {
  c.save()
  c.globalAlpha = ease(3.5, 4.35, t) * 0.9
  const offset = copyLift(t) * 0.25
  const ys = [110 - offset, 427 - offset, 745 - offset]
  const xs = [71, 317, 1194, 1438]
  for (const x of xs) {
    c.fillStyle = linear(c, x, 0, x, 850, '#63638800', '#63638835', '#63638813', '#63638800')
    c.fillRect(x, 0, 0.9, 850)
  }
  for (const y of ys) {
    c.fillStyle = linear(
      c,
      0,
      y,
      1512,
      y,
      '#63638800',
      '#63638830',
      '#63638806',
      '#63638830',
      '#63638800',
    )
    c.fillRect(0, y, 1512, 0.9)
    for (const x of xs) fill(c, ellipse(x, y, 1.7), '#d7d9ff66')
  }
  for (let i = 0; i < 21; i++) {
    const x = 342 + Math.sin(i * 23.73) * 85
    const y = 463 + Math.cos(i * 7.22) * 28 - copyLift(t) * 0.44
    const a = 0.5 + 0.5 * Math.cos(i * 47.13 + (t + idle) * 1.9)
    c.globalAlpha = a * ease(3.7, 4.3, t)
    glow(c, x, y, 6, '#b7ceff41')
    fill(c, ellipse(x, y, 0.9), '#ffffffd0')
  }
  c.restore()
}

function planet(c: Ctx, t: number, idle: number) {
  const y = track(
    t,
    9,
    420,
    9.5,
    377,
    9.8,
    323,
    10.67,
    230,
    11.9,
    199,
    12.24,
    172,
    12.45,
    33,
    12.8,
    -218,
    13.12,
    -457,
  )
  const r = track(t, 3.35, 0.1, 3.58, 46, 3.93, 293, 4.2, 386, 4.5, 391)
  const day = ease(5.27, 9.79, t)
  const touch = ease(8.85, 9.79, t)
  c.save()
  c.translate(756, y)
  c.scale(r / 391, r / 391)
  c.globalAlpha = ease(3.32, 3.56, t)
  const disk = ellipse(0, 0, 391)
  fill(
    c,
    ellipse(0, 0, 552),
    radial(c, 0, 0, 552, '#323beb', '#323beb', '#323beb', '#363cffc0', '#2829a644', '#08083900'),
  )
  fill(c, disk, linear(c, -185, 240, 224, -278, '#19246b', '#2633a1', '#5457d8', '#4747c7'))
  c.clip(disk)
  glow(c, -260, 337, 285, '#5358e545')
  glow(c, -162, -288, 292, '#5e6affb9')
  // The two pools of warm light move independently until the fingertip ignites.
  const ox = mix(-275, 152, day) + 20 * Math.sin(idle)
  const oy = mix(-182, -365, day)
  c.globalAlpha = ease(3.57, 3.99, t)
  fill(c, disk, radial(c, ox, oy, 275, '#e8814d', '#c96a5be0', '#a55c8d88', '#b95c9300'))
  const x = track(t, 5.7, 371, 6.55, 304, 7.9, 138, 8.96, 61, 9.8, 0) + 9 * Math.sin(idle * 0.8)
  const dy = track(t, 5.7, -190, 6.55, -48, 7.9, 66, 8.96, 55, 9.8, 32)
  const warmth = track(t, 4, 306, 6.53, 282, 7.68, 334, 9.5, 267)
  fill(c, disk, radial(c, x, dy, warmth, '#ee8641', '#ea8144', '#df7652ce', '#cd6e6f68', '#bd668d00'))
  c.globalAlpha = ease(5.84, 7.84, t) * (1 - touch)
  glow(c, -69, 53, 217, '#e97954')
  c.globalAlpha = touch
  fill(c, disk, radial(c, -9, 7, 239, '#fffdeb', '#ffe1d4', '#ffccb7c9', '#ffb19659', '#ff987900'))
  c.globalAlpha = 1
  fill(c, disk, radial(c, -4, -14, 428, '#222cff00', '#1a226800', '#414eff06', '#495fff2b'))
  const { e, f } = c.getTransform()
  addGrain(c, 0.18 * ease(3.35, 3.65, t), e, f)
  c.restore()
}
function moon(c: Ctx, x: number, y: number, r: number, kind: 'dusk' | 'dawn' | 'blue') {
  if (r < 0.1) return
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  const orb = ellipse(0, 0, 1)
  if (kind === 'dusk') {
    fill(c, orb, radial(c, -0.18, -0.13, 1.42, '#151949', '#111336', '#08091e', '#452537'))
    fill(c, orb, linear(c, -1, 0, 1, 0, '#01010d52', '#01010d22', '#01010d00'))
  } else if (kind === 'dawn') {
    fill(
      c,
      orb,
      radial(c, 0.1, 0.11, 1.17, '#1c2364', '#232675', '#262972', '#293181', '#b85938', '#f89555'),
    )
    fill(c, orb, radial(c, -0.65, 0.08, 1.55, '#444fda', '#1e257a6b', '#08091de8'))
  } else {
    fill(c, orb, radial(c, 0, 0.01, 1.12, '#4e5df5', '#3948dc', '#2531a4', '#202370', '#372252'))
  }
  c.restore()
}

function comets(c: Ctx, t: number, idle: number) {
  const time = t + idle
  // The initial paths pull away from the phone. They re-form at the point of contact.
  const phase = t > 9 ? (t - 9.6) / 2.9 : ((time - 4.17) % 2.77) / 1.78
  if (phase <= 0 || phase >= 1) return
  const u = 1 - (1 - phase) ** (t > 9 ? 5.3 : 2.85)
  const left = (v: number): Point => [756 - 567 * v, 354 - 385 * v + 125 * v * v]
  const right = (v: number): Point => [
    760 + 494 * Math.sin(v * 2.06),
    421 - 187 * v + 12 * Math.sin(v * 5.67),
  ]
  const low = (v: number): Point => [
    337 + 280 * v * v,
    711 + 205 * v - 281 * v * v + 29 * Math.sin(v * 3.14),
  ]
  const east = (v: number): Point => [739 - 550 * v, 422 + 91 * v + 4 * Math.sin(v * 3.14)]
  c.save()
  c.globalAlpha = ease(0, 0.05, phase) * (1 - ease(0.59, 1, phase))
  for (const [curve, speed, len] of [
    [left, 1, 0.54],
    [right, 1.1, 0.5],
    [low, 0.95, 0.34],
    [east, 1.14, 0.45],
  ] as const) {
    const stop = Math.min(1, u * speed),
      start = Math.max(0, stop - len * (1 - ease(0.5, 1, phase)))
    if (stop <= start) continue
    const end = curve(stop)
    const opacity = c.globalAlpha
    if (curve === east) c.globalAlpha *= 0.42
    glow(c, ...end, 62, '#f4f2ff2b')
    trail(c, curve, start, stop, 7)
    c.globalAlpha = opacity
  }
  c.restore()
}

function paint(c: Ctx, t: number, idle: number) {
  const rise = track(t, 12, 0, 12.25, 31, 12.45, 123, 12.75, 395, 13.23, 805)
  grid(c, t, idle)
  const dx = Math.sin(idle * 0.58)
  moon(
    c,
    track(t, 3.45, 410, 4.42, 350, 6.6, 235, 8.25, 186, 9.1, 194, 10.8, 283, 12.45, 298) + dx * 29,
    track(t, 3.45, 236, 4.44, 268, 6.64, 362, 8.25, 488, 9.1, 528, 10.7, 485, 12.1, 464) -
      rise +
      dx * 22,
    91 * ease(3.39, 4.18, t),
    'dusk',
  )
  planet(c, t, idle)
  moon(
    c,
    track(t, 3.5, 1019, 4.37, 1065, 6.53, 1203, 8.23, 1246, 9, 1236, 10, 1154, 11.87, 1092) - dx * 38,
    track(t, 3.4, 584, 4.78, 568, 6.53, 500, 8.23, 381, 9, 317, 10, 78, 11.8, 0) - rise + dx * 40,
    80 * ease(3.38, 4.19, t),
    'dawn',
  )
  comets(c, t, idle)
  moon(
    c,
    track(
      t,
      3.6,
      542,
      4.4,
      424,
      5.56,
      490,
      6.63,
      601,
      7.9,
      742,
      9,
      876,
      9.78,
      996,
      10.42,
      1090,
      11.8,
      1124,
    ) +
      dx * 84,
    track(t, 3.7, 462, 4.44, 408, 5.5, 300, 6.63, 228, 7.55, 199, 9, 225, 10.27, 185, 11.8, 188) -
      rise +
      dx * 15,
    67 * ease(3.71, 4.17, t),
    'blue',
  )
  drawHand(c, t, idle, rise)
  const mask = linear(c, 0, 686, 0, 834, '#01010d00', '#01010d17', '#01010dc7', '#01010d')
  c.fillStyle = mask
  c.fillRect(-100, 686, 1712, 148)
  c.fillStyle = '#01010d'
  c.fillRect(-100, 834, 1712, 300)
}
export const orbit = { paint, intro: 3.12, start: 9, end: 13.21, still: 8.18, fitWidth: true }
export const heroOpacity = (p: number) => 1 - clamp((p - 0.923) / 0.077)
